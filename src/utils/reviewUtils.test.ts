import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublishedTestimonialFromReview,
  buildReviewEngagementOptions,
  filterReviewSubmissions,
  inferReviewCategoryFromService,
  mergeApprovedTestimonial,
  normalizeReviewCategory,
  sortReviewSubmissions,
  validateReviewSubmission
} from './reviewUtils.ts';
import type { ReviewSubmissionRecord, ServiceItem, Testimonial } from '../types.ts';

const SAMPLE_SERVICES: Pick<ServiceItem, 'id' | 'title'>[] = [
  { id: 'web-development', title: 'Web Development' },
  { id: 'brand-design', title: 'Brand Design' },
  { id: 'digital-marketing', title: 'Digital Marketing' },
  { id: 'mobile-apps', title: 'Mobile Apps' },
  { id: 'seo-optimization', title: 'SEO Optimization' },
  { id: 'social-media', title: 'Social Media' },
  { id: 'digital-products', title: 'Digital Products' }
];

test('validateReviewSubmission accepts valid input and normalizes whitespace, category & service', () => {
  const result = validateReviewSubmission({
    name: '  Amina Tariq  ',
    role: '  Founder, Noor Commerce  ',
    quote: '  Reliable engineering team that shipped our store ahead of schedule.  ',
    rating: 5,
    category: 'saas',
    service: '  Mobile Apps  ',
    email: '  AMINA@Example.com '
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.value, {
      name: 'Amina Tariq',
      role: 'Founder, Noor Commerce',
      quote: 'Reliable engineering team that shipped our store ahead of schedule.',
      rating: 5,
      category: 'saas',
      service: 'Mobile Apps',
      email: 'amina@example.com'
    });
  }
});

test('validateReviewSubmission rejects missing fields, short quotes, bad ratings, and invalid email', () => {
  assert.equal(
    validateReviewSubmission({ name: '', role: 'CEO', quote: 'Great team indeed!', rating: 5 }).ok,
    false
  );
  assert.equal(
    validateReviewSubmission({ name: 'Ali', role: '', quote: 'Great team indeed!', rating: 5 }).ok,
    false
  );
  assert.equal(
    validateReviewSubmission({ name: 'Ali', role: 'CEO', quote: 'Short', rating: 5 }).ok,
    false
  );
  assert.equal(
    validateReviewSubmission({ name: 'Ali', role: 'CEO', quote: 'Great team indeed!', rating: 6 }).ok,
    false
  );
  assert.equal(
    validateReviewSubmission({ name: 'Ali', role: 'CEO', quote: 'Great team indeed!', rating: 0 }).ok,
    false
  );
  assert.equal(
    validateReviewSubmission({
      name: 'Ali',
      role: 'CEO',
      quote: 'Great team indeed!',
      rating: 4,
      email: 'not-an-email'
    }).ok,
    false
  );
});

test('validateReviewSubmission infers category from service when category is omitted', () => {
  const result = validateReviewSubmission({
    name: 'Bilal Khan',
    role: 'CTO',
    quote: 'Seamless communication and measurable organic ranking gains after launch.',
    rating: 5,
    service: 'SEO Optimization',
    email: '   '
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal('email' in result.value, false);
    assert.equal(result.value.service, 'SEO Optimization');
    assert.equal(result.value.category, 'marketing');
  }
  assert.equal(normalizeReviewCategory('unknown'), 'ecommerce');
  assert.equal(inferReviewCategoryFromService('Digital Products'), 'saas');
  assert.equal(inferReviewCategoryFromService('Web Development'), 'ecommerce');
  assert.equal(inferReviewCategoryFromService('Brand Design'), 'marketing');
});

test('buildReviewEngagementOptions includes all provided services plus engagement tracks without duplicates', () => {
  const options = buildReviewEngagementOptions([
    ...SAMPLE_SERVICES,
    { id: 'duplicate-web', title: 'web development' },
    { id: 'custom-ai', title: 'AI Automation App' }
  ]);
  const labels = options.map((o) => o.label);

  for (const svc of SAMPLE_SERVICES) {
    assert.equal(labels.includes(svc.title), true, `Missing service option: ${svc.title}`);
  }
  assert.equal(labels.includes('AI Automation App'), true);
  assert.equal(labels.includes('E-Commerce Brands'), true);
  assert.equal(labels.includes('SaaS Platforms'), true);
  assert.equal(labels.includes('Digital Growth'), true);
  assert.equal(new Set(labels.map((l) => l.toLowerCase())).size, labels.length);
  assert.equal(options.find((o) => o.value === 'AI Automation App')?.category, 'saas');
});

test('buildPublishedTestimonialFromReview strips PII email, preserves service, and derives initials cleanly', () => {
  const review: ReviewSubmissionRecord = {
    id: 'rev-101',
    name: 'Zara Siddiqui',
    role: 'VP Growth, CrescentPay',
    quote: 'Transformed our checkout speed and organic traffic within six weeks.',
    rating: 5,
    category: 'marketing',
    service: 'Digital Marketing',
    email: 'zara.private@crescentpay.io',
    status: 'pending',
    createdAt: '2026-12-01T10:00:00.000Z'
  };

  const published = buildPublishedTestimonialFromReview(review);

  assert.deepEqual(published, {
    id: 'testimonial-review-rev-101',
    name: 'Zara Siddiqui',
    role: 'VP Growth, CrescentPay',
    initials: 'ZS',
    quote: 'Transformed our checkout speed and organic traffic within six weeks.',
    rating: 5,
    category: 'marketing',
    service: 'Digital Marketing'
  });
  assert.equal('email' in published, false);
  assert.equal('status' in published, false);
});

test('mergeApprovedTestimonial prepends new item idempotently without duplicating', () => {
  const existing: Testimonial[] = [
    {
      id: 't1',
      name: 'Existing Client',
      role: 'Founder',
      initials: 'EC',
      quote: 'Solid work.',
      rating: 5
    }
  ];
  const approved: Testimonial = {
    id: 'testimonial-review-rev-101',
    name: 'Zara Siddiqui',
    role: 'VP Growth',
    initials: 'ZS',
    quote: 'Transformed our checkout speed.',
    rating: 5,
    category: 'marketing'
  };

  const once = mergeApprovedTestimonial(existing, approved);
  assert.equal(once.length, 2);
  assert.equal(once[0].id, approved.id);

  const twice = mergeApprovedTestimonial(once, approved);
  assert.equal(twice.length, 2);
});

test('sortReviewSubmissions and filterReviewSubmissions prioritize pending reviews first', () => {
  const rows: ReviewSubmissionRecord[] = [
    {
      id: '1',
      name: 'Approved Old',
      role: 'Founder',
      quote: 'Great platform rebuild.',
      rating: 5,
      category: 'saas',
      status: 'approved',
      createdAt: '2026-12-02T10:00:00.000Z'
    },
    {
      id: '2',
      name: 'Pending New',
      role: 'COO',
      quote: 'Delivered under tight SLA.',
      rating: 5,
      category: 'ecommerce',
      status: 'pending',
      createdAt: '2026-12-03T10:00:00.000Z'
    },
    {
      id: '3',
      name: 'Rejected Item',
      role: 'Lead',
      quote: 'Duplicate review test.',
      rating: 4,
      category: 'marketing',
      status: 'rejected',
      createdAt: '2026-12-04T10:00:00.000Z'
    }
  ];

  const sorted = sortReviewSubmissions(rows);
  assert.deepEqual(
    sorted.map((r) => r.id),
    ['2', '1', '3']
  );

  assert.deepEqual(
    filterReviewSubmissions(rows, 'pending').map((r) => r.id),
    ['2']
  );
  assert.deepEqual(
    filterReviewSubmissions(rows, 'approved').map((r) => r.id),
    ['1']
  );
  assert.equal(filterReviewSubmissions(rows, 'all').length, 3);
});
