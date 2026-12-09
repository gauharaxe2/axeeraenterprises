import type {
  ReviewCategory,
  ReviewSubmissionInput,
  ReviewSubmissionRecord,
  ReviewSubmissionStatus,
  ServiceItem,
  Testimonial
} from '../types.ts';
import { deriveInitials } from './imageUpload.ts';

export const ALLOWED_REVIEW_CATEGORIES: readonly ReviewCategory[] = [
  'ecommerce',
  'saas',
  'marketing'
];

export const REVIEW_CATEGORY_LABELS: Record<ReviewCategory, string> = {
  ecommerce: 'E-Commerce Brands',
  saas: 'SaaS Platforms',
  marketing: 'Digital Growth'
};

export interface ReviewEngagementOption {
  value: string;
  label: string;
  category: ReviewCategory;
  group: 'service' | 'focus';
}

export interface NormalizedReviewSubmission {
  name: string;
  role: string;
  quote: string;
  rating: number;
  category: ReviewCategory;
  service?: string;
  email?: string;
}

export type ReviewValidationResult =
  | { ok: true; value: NormalizedReviewSubmission }
  | { ok: false; error: string };

const SIMPLE_EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function normalizeReviewCategory(value: unknown): ReviewCategory {
  if (typeof value === 'string') {
    const clean = value.trim().toLowerCase();
    if (clean === 'ecommerce' || clean === 'saas' || clean === 'marketing') {
      return clean;
    }
  }
  return 'ecommerce';
}

export function inferReviewCategoryFromService(serviceName: string | undefined | null): ReviewCategory {
  const lower = (serviceName || '').trim().toLowerCase();
  if (!lower) return 'ecommerce';
  if (
    lower.includes('saas') ||
    lower.includes('mobile') ||
    lower.includes('digital product') ||
    lower.includes('app')
  ) {
    return 'saas';
  }
  if (
    lower.includes('marketing') ||
    lower.includes('seo') ||
    lower.includes('social') ||
    lower.includes('brand') ||
    lower.includes('growth')
  ) {
    return 'marketing';
  }
  return 'ecommerce';
}

/**
 * Builds deduplicated engagement options combining all live agency services with core engagement tracks.
 */
export function buildReviewEngagementOptions(
  servicesList: readonly Pick<ServiceItem, 'id' | 'title'>[]
): ReviewEngagementOption[] {
  const options: ReviewEngagementOption[] = [];
  const seen = new Set<string>();

  for (const service of servicesList) {
    const title = (service.title || '').trim();
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({
      value: title,
      label: title,
      category: inferReviewCategoryFromService(title),
      group: 'service'
    });
  }

  for (const cat of ALLOWED_REVIEW_CATEGORIES) {
    const label = REVIEW_CATEGORY_LABELS[cat];
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({
      value: label,
      label,
      category: cat,
      group: 'focus'
    });
  }

  return options;
}

export function normalizeReviewRating(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 5;
  return Math.min(5, Math.max(1, Math.round(num)));
}

export function validateReviewSubmission(input: ReviewSubmissionInput): ReviewValidationResult {
  const name = (input.name || '').trim();
  const role = (input.role || '').trim();
  const quote = (input.quote || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const service = (input.service || '').trim();
  const rawRating = Number(input.rating);

  if (!name) {
    return { ok: false, error: 'Please enter your name.' };
  }
  if (name.length > 100) {
    return { ok: false, error: 'Name must be 100 characters or less.' };
  }

  if (!role) {
    return { ok: false, error: 'Please enter your role or company name.' };
  }
  if (role.length > 120) {
    return { ok: false, error: 'Role or company must be 120 characters or less.' };
  }

  if (service.length > 100) {
    return { ok: false, error: 'Selected service name must be 100 characters or less.' };
  }

  if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
    return { ok: false, error: 'Please select a star rating between 1 and 5.' };
  }

  if (!quote || quote.length < 10) {
    return { ok: false, error: 'Please write at least 10 characters for your review.' };
  }
  if (quote.length > 1500) {
    return { ok: false, error: 'Review must be 1500 characters or less.' };
  }

  if (email) {
    if (email.length > 150 || !SIMPLE_EMAIL_REGEX.test(email)) {
      return { ok: false, error: 'Please enter a valid email address or leave email blank.' };
    }
  }

  const resolvedCategory = input.category
    ? normalizeReviewCategory(input.category)
    : inferReviewCategoryFromService(service);

  return {
    ok: true,
    value: {
      name,
      role,
      quote,
      rating: rawRating,
      category: resolvedCategory,
      ...(service ? { service } : {}),
      ...(email ? { email } : {})
    }
  };
}

/**
 * Converts an admin-approved visitor review submission into a clean public Testimonial.
 * Intentionally excludes private fields (such as reviewer email and internal timestamps).
 */
export function buildPublishedTestimonialFromReview(review: ReviewSubmissionRecord): Testimonial {
  const cleanName = (review.name || '').trim() || 'Verified Client';
  const cleanRole = (review.role || '').trim() || 'Client Partner';
  const cleanQuote = (review.quote || '').trim();
  const cleanService = (review.service || '').trim();
  const id = (review.publishedTestimonialId || '').trim() || `testimonial-review-${review.id}`;

  return {
    id,
    name: cleanName,
    role: cleanRole,
    initials: deriveInitials(cleanName),
    quote: cleanQuote,
    rating: normalizeReviewRating(review.rating),
    category: normalizeReviewCategory(review.category),
    ...(cleanService ? { service: cleanService } : {})
  };
}

export function mergeApprovedTestimonial(
  existing: readonly Testimonial[],
  approved: Testimonial
): Testimonial[] {
  return [approved, ...existing.filter((item) => item.id !== approved.id)];
}

export function sortReviewSubmissions(
  rows: readonly ReviewSubmissionRecord[]
): ReviewSubmissionRecord[] {
  const statusWeight: Record<ReviewSubmissionStatus, number> = {
    pending: 0,
    approved: 1,
    rejected: 2
  };
  return [...rows].sort((a, b) => {
    const weightDiff = statusWeight[a.status] - statusWeight[b.status];
    if (weightDiff !== 0) return weightDiff;
    const rightMs = Date.parse(b.createdAt);
    const leftMs = Date.parse(a.createdAt);
    return (Number.isFinite(rightMs) ? rightMs : 0) - (Number.isFinite(leftMs) ? leftMs : 0);
  });
}

export function filterReviewSubmissions(
  rows: readonly ReviewSubmissionRecord[],
  statusFilter: 'all' | ReviewSubmissionStatus
): ReviewSubmissionRecord[] {
  const sorted = sortReviewSubmissions(rows);
  if (statusFilter === 'all') return sorted;
  return sorted.filter((row) => row.status === statusFilter);
}
