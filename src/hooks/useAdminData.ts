import { useState, useEffect, useRef } from 'react';
import {
  AgencyGeneralInfo,
  ServiceItem,
  Project,
  BlogPost,
  TeamMemberData,
  Testimonial,
  PartnershipItem,
  PartnerLogo,
  FaqItem
} from '../types';
import { initialGeneralInfo } from '../data/generalInfo';
import { servicesData } from '../data/services';
import { projectsData } from '../data/projects';
import { blogsData } from '../data/blogs';
import { initialTeamMembers } from '../data/team';
import { testimonialsData } from '../data/testimonials';
import { initialPartnerships, initialPartnerLogos } from '../data/partnerships';
import { faqsData } from '../data/faqs';
import { db, testConnection, saveSectionToFirestore, registerObservedSiteContentDocs } from '../utils/firebase';
import { mergeProjectsWithDefaults } from '../utils/mergeProjects';
import { isValidMapPin, WAHDAT_COLONY_PIN } from '../utils/maps';
import { shouldAcceptSnapshotData, formatSyncErrorMessage, isFirestoreUnreachableError } from '../utils/firestoreSyncGuard';
import { parseSiteContentSnapshotDocs, stripEmbeddedImagesForLocalBackup } from '../utils/firestoreSharding';
import { mergeMissingBuiltinBlogs } from '../utils/blogUtils';
import { mergeGeneralInfoDefaults } from '../utils/announcementUtils';
import { isAdminSessionActive } from '../utils/adminAuth';
import { collection, onSnapshot } from 'firebase/firestore';

const KNOWN_SECTION_IDS = [
  'generalInfo',
  'services',
  'projects',
  'blogs',
  'team',
  'testimonials',
  'partnerships',
  'partnerLogos',
  'faqs'
] as const;

const STORAGE_KEY = 'axes_era_admin_data_v3';

const PREVIOUS_OFFICE_ADDRESS = 'D-26, Wahdat Colony, Multan, 66000';
const OFFICE_ADDRESS = 'D-26, Wahdat Colony, Multan, Punjab, 66000, Pakistan';

function withOfficePin(info: Partial<AgencyGeneralInfo> | undefined | null): AgencyGeneralInfo {
  const normalized = mergeGeneralInfoDefaults(info, initialGeneralInfo);
  const contactAddress =
    normalized.contactAddress.trim() === PREVIOUS_OFFICE_ADDRESS
      ? OFFICE_ADDRESS
      : normalized.contactAddress;
  if (isValidMapPin(normalized.mapLatitude, normalized.mapLongitude) && contactAddress === normalized.contactAddress) {
    return normalized;
  }
  return {
    ...normalized,
    contactAddress,
    mapLatitude: isValidMapPin(normalized.mapLatitude, normalized.mapLongitude)
      ? normalized.mapLatitude
      : WAHDAT_COLONY_PIN.lat,
    mapLongitude: isValidMapPin(normalized.mapLatitude, normalized.mapLongitude)
      ? normalized.mapLongitude
      : WAHDAT_COLONY_PIN.lng
  };
}

export interface AdminStoreData {
  generalInfo: AgencyGeneralInfo;
  services: ServiceItem[];
  projects: Project[];
  blogs: BlogPost[];
  team: TeamMemberData[];
  testimonials: Testimonial[];
  partnerships: PartnershipItem[];
  partnerLogos: PartnerLogo[];
  faqs: FaqItem[];
}

export type FirebaseSyncStatus = 'connected' | 'syncing' | 'offline';

export const useAdminData = (onSyncError?: (message: string) => void) => {
  const [syncStatus, setSyncStatus] = useState<FirebaseSyncStatus>('syncing');
  const onSyncErrorRef = useRef(onSyncError);
  onSyncErrorRef.current = onSyncError;

  const syncSection = async (sectionId: string, value: unknown): Promise<boolean> => {
    try {
      await saveSectionToFirestore(sectionId, value);
      setSyncStatus('connected');
      return true;
    } catch (err) {
      console.warn(`Firestore sync failed for ${sectionId}:`, err);
      if (isFirestoreUnreachableError(err)) {
        setSyncStatus('offline');
      }
      onSyncErrorRef.current?.(formatSyncErrorMessage(sectionId, err));
      return false;
    }
  };
  const [data, setData] = useState<AdminStoreData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('axes_era_admin_data_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        let teamMembers: TeamMemberData[] = initialTeamMembers;
        if (Array.isArray(parsed.team)) {
          teamMembers = parsed.team;
        } else if (parsed.team && typeof parsed.team === 'object') {
          teamMembers = [{ ...parsed.team, id: parsed.team.id || 'gauhar-nadeem' }];
        }

        const rawBlogs = parsed.blogs || blogsData;
        const loadedBlogs: BlogPost[] = rawBlogs.map((b: BlogPost) => {
          if (!b.sections || b.sections.length === 0) {
            const defaultBlog = blogsData.find((db) => db.id === b.id);
            if (defaultBlog?.sections && defaultBlog.sections.length > 0) {
              return { ...b, sections: defaultBlog.sections };
            }
            const paras = b.paragraphs && b.paragraphs.length > 0 ? b.paragraphs : ['Article content and industry insights.'];
            const sections = paras.map((p, idx) => ({
              id: `sec-${idx + 1}`,
              heading: idx === 0 ? '1. Strategic Industry Overview' : `${idx + 1}. Key Technical Architecture`,
              paragraphs: [p],
              imageUrl: b.images && b.images[idx + 1] ? b.images[idx + 1] : undefined,
              imageCaption: `Visual architecture ${idx + 1}`
            }));
            return { ...b, sections };
          }
          return b;
        });

        return {
          generalInfo: withOfficePin(parsed.generalInfo || initialGeneralInfo),
          services: parsed.services || servicesData,
          projects: mergeProjectsWithDefaults(parsed.projects),
          blogs: loadedBlogs,
          team: teamMembers,
          testimonials: parsed.testimonials || testimonialsData,
          partnerships: parsed.partnerships || initialPartnerships,
          partnerLogos: parsed.partnerLogos || initialPartnerLogos,
          faqs: parsed.faqs || faqsData
        };
      }
    } catch (e) {
      console.error('Failed to load admin data from localStorage:', e);
    }
    return {
      generalInfo: initialGeneralInfo,
      services: servicesData,
      projects: projectsData,
      blogs: blogsData,
      team: initialTeamMembers,
      testimonials: testimonialsData,
      partnerships: initialPartnerships,
      partnerLogos: initialPartnerLogos,
      faqs: faqsData
    };
  });

  const dataRef = useRef(data);
  dataRef.current = data;

  // Local storage backup persistence (gracefully compacts embedded media if browser ~5 MB cap is hit)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stripEmbeddedImagesForLocalBackup(data)));
      } catch (fallbackErr) {
        console.warn('Skipped localStorage backup due to browser storage limit:', fallbackErr);
      }
    }
  }, [data]);

  // Firestore real-time synchronization between Admin and Front UI
  useEffect(() => {
    let isMounted = true;
    let receivedServerSnapshot = false;
    let unsubscribeSnapshot: (() => void) | null = null;

    const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;
    const isVisible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';

    const stopListener = () => {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
      }
    };

    const startListener = () => {
      if (!isMounted || unsubscribeSnapshot || !isOnline() || !isVisible()) return;

      // Real-time listener for all site content sections (paused while hidden/offline
      // so idle background tabs don't repeatedly hit Firestore's 10s reconnect timeout).
      unsubscribeSnapshot = onSnapshot(
        collection(db, 'site_content'),
        (snapshot) => {
          if (!isMounted) return;

          if (!snapshot.metadata.fromCache) {
            receivedServerSnapshot = true;
          }

          const gate = shouldAcceptSnapshotData({
            empty: snapshot.empty,
            fromCache: snapshot.metadata.fromCache,
            docCount: snapshot.docs.length
          });

          setSyncStatus(gate.status);
          if (!gate.apply) {
            // NEVER auto-seed or overwrite live Firestore when a snapshot arrives empty or offline.
            return;
          }

          const docsMap: Record<string, string> = {};
          snapshot.docs.forEach((docSnap) => {
            const docData = docSnap.data();
            if (docData && typeof docData.data === 'string') {
              docsMap[docSnap.id] = docData.data;
            }
          });

          const parsedResult = parseSiteContentSnapshotDocs(docsMap, KNOWN_SECTION_IDS);
          registerObservedSiteContentDocs(parsedResult.observedShardDocIdsBySection);

          const incomingUpdates: Partial<AdminStoreData> = {};
          const { sections } = parsedResult;

          if (sections.generalInfo && typeof sections.generalInfo === 'object') {
            incomingUpdates.generalInfo = withOfficePin(sections.generalInfo as AgencyGeneralInfo);
          }
          if (Array.isArray(sections.services)) {
            incomingUpdates.services = sections.services as ServiceItem[];
          }
          if (Array.isArray(sections.projects)) {
            incomingUpdates.projects = mergeProjectsWithDefaults(sections.projects as Project[]);
          }
          if (Array.isArray(sections.blogs)) {
            incomingUpdates.blogs = sections.blogs as BlogPost[];
          }
          if (Array.isArray(sections.team)) {
            incomingUpdates.team = sections.team as TeamMemberData[];
          }
          if (Array.isArray(sections.testimonials)) {
            incomingUpdates.testimonials = sections.testimonials as Testimonial[];
          }
          if (Array.isArray(sections.partnerships)) {
            incomingUpdates.partnerships = sections.partnerships as PartnershipItem[];
          }
          if (Array.isArray(sections.partnerLogos)) {
            incomingUpdates.partnerLogos = sections.partnerLogos as PartnerLogo[];
          }
          if (Array.isArray(sections.faqs)) {
            incomingUpdates.faqs = sections.faqs as FaqItem[];
          }

          if (Object.keys(incomingUpdates).length > 0) {
            setData((prev) => ({ ...prev, ...incomingUpdates }));
          }
        },
        (error) => {
          console.warn('Firestore live listener warning:', error);
          if (isMounted) setSyncStatus('offline');
        }
      );
    };

    const handleVisibilityOrConnectivity = () => {
      if (!isMounted) return;
      if (!isOnline()) {
        stopListener();
        setSyncStatus('offline');
        return;
      }
      if (isVisible()) {
        startListener();
      } else {
        stopListener();
      }
    };

    // Test connection on boot only when online, without overriding a live server snapshot that arrives first
    if (isOnline()) {
      testConnection().then((ok) => {
        if (isMounted && !receivedServerSnapshot) {
          setSyncStatus(ok ? 'connected' : 'offline');
        }
      });
    } else {
      setSyncStatus('offline');
    }

    startListener();

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityOrConnectivity);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleVisibilityOrConnectivity);
      window.addEventListener('offline', handleVisibilityOrConnectivity);
    }

    return () => {
      isMounted = false;
      stopListener();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityOrConnectivity);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleVisibilityOrConnectivity);
        window.removeEventListener('offline', handleVisibilityOrConnectivity);
      }
    };
  }, []);

  // General Info
  const updateGeneralInfo = (info: AgencyGeneralInfo) => {
    setData((prev) => ({ ...prev, generalInfo: info }));
    syncSection('generalInfo', info);
  };

  // Services
  const addService = (item: ServiceItem) => {
    const currentServices = dataRef.current.services;
    const nextServices = [item, ...currentServices.filter((s) => s.id !== item.id)];
    setData((prev) => ({ ...prev, services: nextServices }));
    syncSection('services', nextServices);
  };

  const updateService = (item: ServiceItem) => {
    const currentServices = dataRef.current.services;
    const nextServices = currentServices.map((s) => (s.id === item.id ? item : s));
    setData((prev) => ({ ...prev, services: nextServices }));
    syncSection('services', nextServices);
  };

  const deleteService = (id: string) => {
    const currentServices = dataRef.current.services;
    const nextServices = currentServices.filter((s) => s.id !== id);
    setData((prev) => ({ ...prev, services: nextServices }));
    syncSection('services', nextServices);
  };

  // Projects / Case Studies
  const addProject = (project: Project) => {
    const currentProjects = dataRef.current.projects;
    const nextProjects = [project, ...currentProjects.filter((p) => p.id !== project.id)];
    setData((prev) => ({ ...prev, projects: nextProjects }));
    syncSection('projects', nextProjects);
  };

  const updateProject = (project: Project) => {
    const currentProjects = dataRef.current.projects;
    const nextProjects = currentProjects.map((p) => (p.id === project.id ? project : p));
    setData((prev) => ({ ...prev, projects: nextProjects }));
    syncSection('projects', nextProjects);
  };

  const deleteProject = (id: string) => {
    const currentProjects = dataRef.current.projects;
    const nextProjects = currentProjects.filter((p) => p.id !== id);
    setData((prev) => ({ ...prev, projects: nextProjects }));
    syncSection('projects', nextProjects);
  };

  const reorderProjects = (nextProjects: Project[]) => {
    setData((prev) => ({ ...prev, projects: nextProjects }));
    syncSection('projects', nextProjects);
  };

  // Blogs
  const addBlog = async (blog: BlogPost): Promise<boolean> => {
    const previousBlogs = dataRef.current.blogs;
    const nextBlogs = [blog, ...previousBlogs.filter((b) => b.id !== blog.id)];
    dataRef.current = { ...dataRef.current, blogs: nextBlogs };
    setData((prev) => ({ ...prev, blogs: nextBlogs }));
    const ok = await syncSection('blogs', nextBlogs);
    if (!ok) {
      dataRef.current = { ...dataRef.current, blogs: previousBlogs };
      setData((prev) => ({ ...prev, blogs: previousBlogs }));
      return false;
    }
    return true;
  };

  const updateBlog = async (blog: BlogPost): Promise<boolean> => {
    const previousBlogs = dataRef.current.blogs;
    const nextBlogs = previousBlogs.map((b) => (b.id === blog.id ? blog : b));
    dataRef.current = { ...dataRef.current, blogs: nextBlogs };
    setData((prev) => ({ ...prev, blogs: nextBlogs }));
    const ok = await syncSection('blogs', nextBlogs);
    if (!ok) {
      dataRef.current = { ...dataRef.current, blogs: previousBlogs };
      setData((prev) => ({ ...prev, blogs: previousBlogs }));
      return false;
    }
    return true;
  };

  const deleteBlog = async (id: string): Promise<boolean> => {
    const previousBlogs = dataRef.current.blogs;
    const nextBlogs = previousBlogs.filter((b) => b.id !== id);
    dataRef.current = { ...dataRef.current, blogs: nextBlogs };
    setData((prev) => ({ ...prev, blogs: nextBlogs }));
    const ok = await syncSection('blogs', nextBlogs);
    if (!ok) {
      dataRef.current = { ...dataRef.current, blogs: previousBlogs };
      setData((prev) => ({ ...prev, blogs: previousBlogs }));
      return false;
    }
    return true;
  };

  const importBuiltinBlogs = async (
    blogIds?: string[]
  ): Promise<{ ok: boolean; addedCount: number }> => {
    const previousBlogs = dataRef.current.blogs;
    const { nextBlogs, addedCount } = mergeMissingBuiltinBlogs(previousBlogs, blogsData, blogIds);
    if (addedCount === 0) {
      return { ok: true, addedCount: 0 };
    }
    dataRef.current = { ...dataRef.current, blogs: nextBlogs };
    setData((prev) => ({ ...prev, blogs: nextBlogs }));
    const ok = await syncSection('blogs', nextBlogs);
    if (!ok) {
      dataRef.current = { ...dataRef.current, blogs: previousBlogs };
      setData((prev) => ({ ...prev, blogs: previousBlogs }));
      return { ok: false, addedCount: 0 };
    }
    return { ok: true, addedCount };
  };

  // Team Members
  const addTeamMember = (member: TeamMemberData) => {
    const currentTeam = dataRef.current.team;
    const nextTeam = [...currentTeam.filter((m) => m.id !== member.id), member];
    setData((prev) => ({ ...prev, team: nextTeam }));
    syncSection('team', nextTeam);
  };

  const updateTeamMember = (member: TeamMemberData) => {
    const currentTeam = dataRef.current.team;
    const nextTeam = currentTeam.map((m) => (m.id === member.id ? member : m));
    setData((prev) => ({ ...prev, team: nextTeam }));
    syncSection('team', nextTeam);
  };

  const deleteTeamMember = (id: string) => {
    const currentTeam = dataRef.current.team;
    const nextTeam = currentTeam.filter((m) => m.id !== id);
    setData((prev) => ({ ...prev, team: nextTeam }));
    syncSection('team', nextTeam);
  };

  // Testimonials
  const addTestimonial = async (testimonial: Testimonial): Promise<boolean> => {
    const previousTestimonials = dataRef.current.testimonials;
    const nextTestimonials = [testimonial, ...previousTestimonials.filter((t) => t.id !== testimonial.id)];
    dataRef.current = { ...dataRef.current, testimonials: nextTestimonials };
    setData((prev) => ({ ...prev, testimonials: nextTestimonials }));
    const ok = await syncSection('testimonials', nextTestimonials);
    if (!ok) {
      dataRef.current = { ...dataRef.current, testimonials: previousTestimonials };
      setData((prev) => ({ ...prev, testimonials: previousTestimonials }));
      return false;
    }
    return true;
  };

  const updateTestimonial = (testimonial: Testimonial) => {
    const currentTestimonials = dataRef.current.testimonials;
    const nextTestimonials = currentTestimonials.map((t) =>
      t.id === testimonial.id ? testimonial : t
    );
    dataRef.current = { ...dataRef.current, testimonials: nextTestimonials };
    setData((prev) => ({ ...prev, testimonials: nextTestimonials }));
    syncSection('testimonials', nextTestimonials);
  };

  const deleteTestimonial = (id: string) => {
    const currentTestimonials = dataRef.current.testimonials;
    const nextTestimonials = currentTestimonials.filter((t) => t.id !== id);
    dataRef.current = { ...dataRef.current, testimonials: nextTestimonials };
    setData((prev) => ({ ...prev, testimonials: nextTestimonials }));
    syncSection('testimonials', nextTestimonials);
  };

  // Partnerships Cards
  const updatePartnership = (item: PartnershipItem) => {
    const currentPartnerships = dataRef.current.partnerships;
    const nextPartnerships = currentPartnerships.map((p) => (p.id === item.id ? item : p));
    setData((prev) => ({ ...prev, partnerships: nextPartnerships }));
    syncSection('partnerships', nextPartnerships);
  };

  const addPartnership = (item: PartnershipItem) => {
    const currentPartnerships = dataRef.current.partnerships;
    const nextPartnerships = [...currentPartnerships.filter((p) => p.id !== item.id), item];
    setData((prev) => ({ ...prev, partnerships: nextPartnerships }));
    syncSection('partnerships', nextPartnerships);
  };

  const deletePartnership = (id: string) => {
    const currentPartnerships = dataRef.current.partnerships;
    const nextPartnerships = currentPartnerships.filter((p) => p.id !== id);
    setData((prev) => ({ ...prev, partnerships: nextPartnerships }));
    syncSection('partnerships', nextPartnerships);
  };

  // Partner Logos
  const addPartnerLogo = (logo: PartnerLogo) => {
    const currentLogos = dataRef.current.partnerLogos;
    const nextLogos = [...currentLogos.filter((l) => l.id !== logo.id), logo];
    setData((prev) => ({ ...prev, partnerLogos: nextLogos }));
    syncSection('partnerLogos', nextLogos);
  };

  const updatePartnerLogo = (logo: PartnerLogo) => {
    const currentLogos = dataRef.current.partnerLogos;
    const nextLogos = currentLogos.map((l) => (l.id === logo.id ? logo : l));
    setData((prev) => ({ ...prev, partnerLogos: nextLogos }));
    syncSection('partnerLogos', nextLogos);
  };

  const deletePartnerLogo = (id: string) => {
    const currentLogos = dataRef.current.partnerLogos;
    const nextLogos = currentLogos.filter((l) => l.id !== id);
    setData((prev) => ({ ...prev, partnerLogos: nextLogos }));
    syncSection('partnerLogos', nextLogos);
  };

  // FAQs
  const addFaq = (faq: FaqItem) => {
    const newItem = {
      ...faq,
      id: faq.id || `faq-${Date.now()}`
    };
    const currentFaqs = dataRef.current.faqs;
    const nextFaqs = [...currentFaqs.filter((f) => f.id !== newItem.id), newItem];
    setData((prev) => ({ ...prev, faqs: nextFaqs }));
    syncSection('faqs', nextFaqs);
  };

  const updateFaq = (faq: FaqItem) => {
    const currentFaqs = dataRef.current.faqs;
    const nextFaqs = currentFaqs.map((f) => (f.id === faq.id ? faq : f));
    setData((prev) => ({ ...prev, faqs: nextFaqs }));
    syncSection('faqs', nextFaqs);
  };

  const deleteFaq = (id: string) => {
    const currentFaqs = dataRef.current.faqs;
    const nextFaqs = currentFaqs.filter((f) => f.id !== id);
    setData((prev) => ({ ...prev, faqs: nextFaqs }));
    syncSection('faqs', nextFaqs);
  };

  // Full Cloud Publish (guarantees all 9 collections are synced to Firestore)
  const publishAllToCloud = async (): Promise<boolean> => {
    try {
      setSyncStatus('syncing');
      const current = dataRef.current;
      await Promise.all([
        saveSectionToFirestore('generalInfo', current.generalInfo),
        saveSectionToFirestore('services', current.services),
        saveSectionToFirestore('projects', current.projects),
        saveSectionToFirestore('blogs', current.blogs),
        saveSectionToFirestore('team', current.team),
        saveSectionToFirestore('testimonials', current.testimonials),
        saveSectionToFirestore('partnerships', current.partnerships),
        saveSectionToFirestore('partnerLogos', current.partnerLogos),
        saveSectionToFirestore('faqs', current.faqs)
      ]);
      setSyncStatus('connected');
      return true;
    } catch (err) {
      console.error('Failed to publish all data to cloud:', err);
      setSyncStatus(isFirestoreUnreachableError(err) ? 'offline' : 'connected');
      return false;
    }
  };

  // Reset to Defaults
  const resetToDefaults = () => {
    const defaultData: AdminStoreData = {
      generalInfo: initialGeneralInfo,
      services: servicesData,
      projects: projectsData,
      blogs: blogsData,
      team: initialTeamMembers,
      testimonials: testimonialsData,
      partnerships: initialPartnerships,
      partnerLogos: initialPartnerLogos,
      faqs: faqsData
    };
    setData(defaultData);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('axes_era_admin_data_v1');

    // Sync reset defaults to Firestore only when an authenticated admin session is active
    if (isAdminSessionActive()) {
      Object.entries(defaultData).forEach(([sec, val]) => {
        syncSection(sec, val);
      });
    }
  };

  // Export & Import
  const exportDataJson = () => {
    return JSON.stringify(data, null, 2);
  };

  const importDataJson = (jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed && typeof parsed === 'object') {
        let teamMembers: TeamMemberData[] = initialTeamMembers;
        if (Array.isArray(parsed.team)) {
          teamMembers = parsed.team;
        } else if (parsed.team && typeof parsed.team === 'object') {
          teamMembers = [{ ...parsed.team, id: parsed.team.id || 'gauhar-nadeem' }];
        }

        const importedData: AdminStoreData = {
          generalInfo: withOfficePin(parsed.generalInfo || initialGeneralInfo),
          services: parsed.services || servicesData,
          projects: parsed.projects || projectsData,
          blogs: parsed.blogs || blogsData,
          team: teamMembers,
          testimonials: parsed.testimonials || testimonialsData,
          partnerships: parsed.partnerships || initialPartnerships,
          partnerLogos: parsed.partnerLogos || initialPartnerLogos,
          faqs: parsed.faqs || faqsData
        };
        setData(importedData);
        if (isAdminSessionActive()) {
          Object.entries(importedData).forEach(([sec, val]) => {
            syncSection(sec, val);
          });
        }
        return true;
      }
    } catch (e) {
      console.error('Invalid JSON provided to importDataJson:', e);
    }
    return false;
  };

  return {
    data,
    syncStatus,
    publishAllToCloud,
    updateGeneralInfo,
    addService,
    updateService,
    deleteService,
    addProject,
    updateProject,
    deleteProject,
    reorderProjects,
    addBlog,
    updateBlog,
    deleteBlog,
    importBuiltinBlogs,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    addTestimonial,
    updateTestimonial,
    deleteTestimonial,
    updatePartnership,
    addPartnership,
    deletePartnership,
    addPartnerLogo,
    updatePartnerLogo,
    deletePartnerLogo,
    addFaq,
    updateFaq,
    deleteFaq,
    resetToDefaults,
    exportDataJson,
    importDataJson
  };
};
