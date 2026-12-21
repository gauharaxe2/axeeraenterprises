import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
  doc,
  getDocFromServer,
  setDoc,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  writeBatch,
  type Unsubscribe
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  CLOUD_BATCH_MAX_BYTES,
  buildFirestoreSectionWritePlan,
  findStaleShardDocIds,
  groupDocsForBatches
} from './firestoreSharding';
import { isFirestoreUnreachableError } from './firestoreSyncGuard';
import type {
  ReviewSubmissionInput,
  ReviewSubmissionRecord,
  ReviewSubmissionStatus
} from '../types';
import {
  normalizeReviewCategory,
  normalizeReviewRating,
  sortReviewSubmissions,
  validateReviewSubmission
} from './reviewUtils';

// Initialize Firebase App
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Initialize Firestore with custom database ID from config.
// Note: Firebase 9.22+ defaults experimentalAutoDetectLongPolling to true, which
// still tries streaming WebChannel first and stalls behind buffering proxies,
// VPNs, mobile ISPs, or sandboxed iframes until the 10s online-state timer fires.
// Forcing HTTP long-polling with a 25s hanging-GET timeout prevents those stalls.
function createFirestoreDb(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: {
          timeoutSeconds: 25
        },
        ignoreUndefinedProperties: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreDb();

// Initialize Firebase Auth
export const auth = getAuth(app);

// Error Handling per firebase-integration-rpc specifications
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Initial connection test as mandated by the Firebase skill
export async function testConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (isFirestoreUnreachableError(error)) {
      console.warn('Firebase backend is temporarily unreachable; using local cache until connected.');
    }
    return false;
  }
}

const observedShardDocIdsBySection = new Map<string, Set<string>>();

export function registerObservedSiteContentDocs(shardMap: Record<string, string[]>): void {
  for (const [sectionId, docIds] of Object.entries(shardMap)) {
    observedShardDocIdsBySection.set(sectionId, new Set(docIds));
  }
}

function createSiteSectionPayload(
  id: string,
  serialized: string,
  updatedAt: string,
  updatedBy?: string | null
): { id: string; data: string; updatedAt: string; updatedBy?: string } {
  const payload: {
    id: string;
    data: string;
    updatedAt: string;
    updatedBy?: string;
  } = {
    id,
    data: serialized,
    updatedAt
  };
  if (updatedBy) {
    payload.updatedBy = updatedBy;
  }
  return payload;
}

// Sync section to Firestore (admin-only per firestore.rules), auto-sharding large arrays up to 10 MB
export async function saveSectionToFirestore(sectionId: string, data: unknown): Promise<void> {
  const docPath = `site_content/${sectionId}`;
  try {
    const plan = buildFirestoreSectionWritePlan(sectionId, data);
    const knownExistingShards = observedShardDocIdsBySection.get(sectionId) ?? [];
    const staleIds = findStaleShardDocIds(sectionId, knownExistingShards, plan.activeShardIds);
    const updatedAt = new Date().toISOString();
    const updatedBy = auth.currentUser?.email || null;

    if (!plan.sharded && staleIds.length === 0) {
      const docRef = doc(db, 'site_content', sectionId);
      await setDoc(
        docRef,
        createSiteSectionPayload(plan.manifestDoc.id, plan.manifestDoc.data, updatedAt, updatedBy)
      );
      observedShardDocIdsBySection.set(sectionId, new Set());
      return;
    }

    const totalBatchBytes = plan.payloadDocs.reduce((sum, entry) => sum + entry.bytes, 0) + plan.manifestDoc.bytes;
    const totalOps = plan.payloadDocs.length + 1 + staleIds.length;

    if (totalBatchBytes <= CLOUD_BATCH_MAX_BYTES && totalOps <= 400) {
      const batch = writeBatch(db);
      for (const shard of plan.payloadDocs) {
        batch.set(
          doc(db, 'site_content', shard.id),
          createSiteSectionPayload(shard.id, shard.data, updatedAt, updatedBy)
        );
      }
      batch.set(
        doc(db, 'site_content', plan.manifestDoc.id),
        createSiteSectionPayload(plan.manifestDoc.id, plan.manifestDoc.data, updatedAt, updatedBy)
      );
      for (const staleId of staleIds) {
        batch.delete(doc(db, 'site_content', staleId));
      }
      await batch.commit();
    } else {
      const payloadBatches = groupDocsForBatches(plan.payloadDocs);
      for (const group of payloadBatches) {
        const batch = writeBatch(db);
        for (const shard of group) {
          batch.set(
            doc(db, 'site_content', shard.id),
            createSiteSectionPayload(shard.id, shard.data, updatedAt, updatedBy)
          );
        }
        await batch.commit();
      }

      const finalBatch = writeBatch(db);
      finalBatch.set(
        doc(db, 'site_content', plan.manifestDoc.id),
        createSiteSectionPayload(plan.manifestDoc.id, plan.manifestDoc.data, updatedAt, updatedBy)
      );
      for (const staleId of staleIds.slice(0, 390)) {
        finalBatch.delete(doc(db, 'site_content', staleId));
      }
      await finalBatch.commit();

      for (let i = 390; i < staleIds.length; i += 400) {
        const cleanupBatch = writeBatch(db);
        for (const staleId of staleIds.slice(i, i + 400)) {
          cleanupBatch.delete(doc(db, 'site_content', staleId));
        }
        await cleanupBatch.commit();
      }
    }

    observedShardDocIdsBySection.set(sectionId, new Set(plan.activeShardIds));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// Fetch all site content documents from Firestore
export async function getAllSiteContentDocs(): Promise<Record<string, { id: string; updatedAt?: string; data?: string }>> {
  const querySnap = await getDocs(collection(db, 'site_content'));
  const result: Record<string, { id: string; updatedAt?: string; data?: string }> = {};
  querySnap.forEach((d) => {
    result[d.id] = d.data() as { id: string; updatedAt?: string; data?: string };
  });
  return result;
}

export interface ContactSubmissionInput {
  fullName: string;
  email: string;
  message: string;
  service?: string;
  company?: string;
  phone?: string;
  budget?: string;
}

export interface EnquiryRecord {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  company: string;
  service: string;
  message: string;
  budget: string;
  read: boolean;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function createdAtIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      // fall through
    }
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
    return value.trim();
  }
  return new Date().toISOString();
}

function mapSubmissionDoc(entry: { id: string; data: () => Record<string, unknown> }): EnquiryRecord {
  const data = entry.data();
  const storedCompany = asText(data.company);
  const storedBudget = asText(data.budget);
  const legacyCompany = !storedCompany && /^Company:\s*/i.test(storedBudget)
    ? storedBudget.replace(/^Company:\s*/i, '').trim()
    : '';
  return {
    id: entry.id,
    createdAt: createdAtIso(data.createdAt),
    name: asText(data.fullName) || asText(data.name),
    email: asText(data.email),
    company: storedCompany || legacyCompany,
    service: asText(data.service),
    message: asText(data.message),
    budget: legacyCompany ? '' : storedBudget,
    read: data.read === true
  };
}

function sortEnquiries(rows: EnquiryRecord[]): EnquiryRecord[] {
  return [...rows].sort((left, right) => {
    const rightMs = Date.parse(right.createdAt);
    const leftMs = Date.parse(left.createdAt);
    return (Number.isFinite(rightMs) ? rightMs : 0) - (Number.isFinite(leftMs) ? leftMs : 0);
  });
}

// Save inquiry submission to Firestore
export async function saveSubmissionToFirestore(submission: ContactSubmissionInput): Promise<string | null> {
  const collectionPath = 'submissions';
  try {
    const docRef = await addDoc(collection(db, collectionPath), {
      fullName: submission.fullName,
      email: submission.email,
      message: submission.message,
      service: submission.service || '',
      company: submission.company || '',
      phone: submission.phone || '',
      budget: submission.budget || '',
      read: false,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Failed to log submission to Firestore:', error);
    return null;
  }
}

export async function listSubmissionsFromFirestore(): Promise<EnquiryRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'submissions'));
    const rows: EnquiryRecord[] = [];
    snap.forEach((entry) => {
      rows.push(mapSubmissionDoc({ id: entry.id, data: () => entry.data() as Record<string, unknown> }));
    });
    return sortEnquiries(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'submissions');
  }
}

/** Live inbox updates for the admin Queries tab. */
export function subscribeToSubmissions(
  onChange: (rows: EnquiryRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'submissions'),
    (snap) => {
      const rows: EnquiryRecord[] = [];
      snap.forEach((entry) => {
        rows.push(mapSubmissionDoc({ id: entry.id, data: () => entry.data() as Record<string, unknown> }));
      });
      onChange(sortEnquiries(rows));
    },
    (error) => {
      console.warn('Firestore submissions listener warning:', error);
      onError?.(error.message || 'Could not load enquiries.');
    }
  );
}

export async function setSubmissionReadInFirestore(id: string, read: boolean): Promise<void> {
  await updateDoc(doc(db, 'submissions', id), { read });
}

export async function deleteSubmissionFromFirestore(id: string): Promise<void> {
  await deleteDoc(doc(db, 'submissions', id));
}

export interface NewsletterSubscriptionInput {
  email: string;
  source?: string;
}

export interface NewsletterSubscriptionResult {
  success: boolean;
  id?: string;
  error?: string;
}

/**
 * Subscribe an email address to the newsletter_subscribers collection in Firestore.
 */
export async function subscribeToNewsletter(
  input: NewsletterSubscriptionInput
): Promise<NewsletterSubscriptionResult> {
  const email = (input.email || '').trim().toLowerCase();
  const emailRegex = /^[^@]+@[^@]+\.[^@]+$/;
  if (!email || !emailRegex.test(email)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (email.length > 150) {
    return { success: false, error: 'Email address must be 150 characters or less.' };
  }

  const collectionPath = 'newsletter_subscribers';
  try {
    const docRef = await addDoc(collection(db, collectionPath), {
      email,
      source: input.source || 'footer',
      status: 'active',
      createdAt: serverTimestamp()
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Failed to save newsletter subscription to Firestore:', error);
    try {
      handleFirestoreError(error, OperationType.CREATE, collectionPath);
    } catch {
      // Retain graceful return for caller UI
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Subscription failed. Please try again later.'
    };
  }
}

export interface ReviewSubmissionCreateResult {
  success: boolean;
  id?: string;
  error?: string;
}

function normalizeReviewStatus(value: unknown): ReviewSubmissionStatus {
  if (value === 'approved' || value === 'rejected') return value;
  return 'pending';
}

function mapReviewSubmissionDoc(entry: {
  id: string;
  data: () => Record<string, unknown>;
}): ReviewSubmissionRecord {
  const data = entry.data();
  const email = asText(data.email);
  const service = asText(data.service);
  const publishedTestimonialId = asText(data.publishedTestimonialId);
  return {
    id: entry.id,
    name: asText(data.name),
    role: asText(data.role),
    quote: asText(data.quote),
    rating: normalizeReviewRating(data.rating),
    category: normalizeReviewCategory(data.category),
    ...(service ? { service } : {}),
    ...(email ? { email } : {}),
    status: normalizeReviewStatus(data.status),
    ...(publishedTestimonialId ? { publishedTestimonialId } : {}),
    createdAt: createdAtIso(data.createdAt),
    ...(data.reviewedAt ? { reviewedAt: createdAtIso(data.reviewedAt) } : {})
  };
}

/**
 * Submit a public client review to /review_submissions as strictly 'pending' for admin moderation.
 */
export async function saveReviewSubmissionToFirestore(
  input: ReviewSubmissionInput
): Promise<ReviewSubmissionCreateResult> {
  const validation = validateReviewSubmission(input);
  if (!validation.ok) {
    return { success: false, error: validation.error };
  }

  const collectionPath = 'review_submissions';
  try {
    const docRef = await addDoc(collection(db, collectionPath), {
      name: validation.value.name,
      role: validation.value.role,
      quote: validation.value.quote,
      rating: validation.value.rating,
      category: validation.value.category,
      ...(validation.value.service ? { service: validation.value.service } : {}),
      ...(validation.value.email ? { email: validation.value.email } : {}),
      status: 'pending',
      createdAt: serverTimestamp()
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Failed to save review submission to Firestore:', error);
    try {
      handleFirestoreError(error, OperationType.CREATE, collectionPath);
    } catch {
      // Retain graceful return for caller UI
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unable to submit review right now. Please try again.'
    };
  }
}

/** Live queue of visitor review submissions for the admin moderation panel. */
export function subscribeToReviewSubmissions(
  onChange: (rows: ReviewSubmissionRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'review_submissions'),
    (snap) => {
      const rows: ReviewSubmissionRecord[] = [];
      snap.forEach((entry) => {
        rows.push(
          mapReviewSubmissionDoc({
            id: entry.id,
            data: () => entry.data() as Record<string, unknown>
          })
        );
      });
      onChange(sortReviewSubmissions(rows));
    },
    (error) => {
      console.warn('Firestore review submissions listener warning:', error);
      onError?.(error.message || 'Could not load submitted reviews.');
    }
  );
}

export async function updateReviewSubmissionStatusInFirestore(
  id: string,
  status: ReviewSubmissionStatus,
  publishedTestimonialId?: string
): Promise<void> {
  const path = `review_submissions/${id}`;
  try {
    await updateDoc(doc(db, 'review_submissions', id), {
      status,
      ...(publishedTestimonialId ? { publishedTestimonialId } : {}),
      reviewedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReviewSubmissionFromFirestore(id: string): Promise<void> {
  const path = `review_submissions/${id}`;
  try {
    await deleteDoc(doc(db, 'review_submissions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
