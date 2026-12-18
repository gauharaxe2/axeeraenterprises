import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ANNOUNCEMENT_LINK_TEXT,
  DEFAULT_ANNOUNCEMENT_LINK_URL,
  DEFAULT_ANNOUNCEMENT_TEXT,
  getAnnouncementDurationSeconds,
  mergeGeneralInfoDefaults,
  normalizeAnnouncementSpeed,
  parseAnnouncementItems,
  sanitizeAnnouncementLink
} from './announcementUtils.ts';
import type { AgencyGeneralInfo } from '../types.ts';

const SAMPLE_DEFAULTS: AgencyGeneralInfo = {
  heroTitle: 'Hero',
  heroSubtitle: 'Sub',
  aboutTitle: 'About',
  aboutParagraph1: 'P1',
  aboutParagraph2: 'P2',
  aboutImageUrl: '/img.jpg',
  stats: { years: 3, experts: 1, projects: 10, retention: 99 },
  contactAddress: 'Multan',
  contactPhone: '+92-315-7338694',
  contactEmail: 'gauharaxe@outlook.com',
  whatsappNumber: '923157338694',
  urgentNotice: 'Urgent',
  partnershipNotice: 'Partner',
  announcementEnabled: true,
  announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
  announcementSpeed: 'normal',
  announcementLinkText: DEFAULT_ANNOUNCEMENT_LINK_TEXT,
  announcementLinkUrl: DEFAULT_ANNOUNCEMENT_LINK_URL
};

test('parseAnnouncementItems splits newlines and pipes, trims spacing, and skips empty lines', () => {
  const items = parseAnnouncementItems('  First launch update \n\n  Second SaaS offer | Third update  ');
  assert.deepEqual(items, ['First launch update', 'Second SaaS offer', 'Third update']);
  assert.deepEqual(parseAnnouncementItems('   \n   '), []);
  assert.deepEqual(parseAnnouncementItems(undefined), []);
});

test('normalizeAnnouncementSpeed and getAnnouncementDurationSeconds compute predictable timings', () => {
  assert.equal(normalizeAnnouncementSpeed('slow'), 'slow');
  assert.equal(normalizeAnnouncementSpeed('fast'), 'fast');
  assert.equal(normalizeAnnouncementSpeed('invalid'), 'normal');

  assert.equal(getAnnouncementDurationSeconds('slow', 3) > getAnnouncementDurationSeconds('normal', 3), true);
  assert.equal(getAnnouncementDurationSeconds('normal', 3) > getAnnouncementDurationSeconds('fast', 3), true);
  assert.equal(getAnnouncementDurationSeconds('fast', 1) >= 12, true);
});

test('sanitizeAnnouncementLink permits safe relative/https/tel/mailto links and blocks script URLs', () => {
  assert.equal(sanitizeAnnouncementLink('/contact'), '/contact');
  assert.equal(sanitizeAnnouncementLink('#add-review'), '#add-review');
  assert.equal(sanitizeAnnouncementLink('https://wa.me/923157338694'), 'https://wa.me/923157338694');
  assert.equal(sanitizeAnnouncementLink('tel:03157338694'), 'tel:03157338694');
  assert.equal(sanitizeAnnouncementLink('javascript:alert(1)'), null);
  assert.equal(sanitizeAnnouncementLink('//evil.example.com'), null);
  assert.equal(sanitizeAnnouncementLink('data:text/html,<script>'), null);
});

test('mergeGeneralInfoDefaults populates announcement defaults for legacy docs while respecting explicit admin toggles', () => {
  const legacyLoaded = mergeGeneralInfoDefaults(
    { heroTitle: 'Custom Hero Title' },
    SAMPLE_DEFAULTS
  );
  assert.equal(legacyLoaded.heroTitle, 'Custom Hero Title');
  assert.equal(legacyLoaded.announcementEnabled, true);
  assert.equal(legacyLoaded.announcementText, DEFAULT_ANNOUNCEMENT_TEXT);
  assert.equal(legacyLoaded.announcementSpeed, 'normal');

  const explicitDisabled = mergeGeneralInfoDefaults(
    {
      announcementEnabled: false,
      announcementText: '',
      announcementSpeed: 'fast'
    },
    SAMPLE_DEFAULTS
  );
  assert.equal(explicitDisabled.announcementEnabled, false);
  assert.equal(explicitDisabled.announcementText, '');
  assert.equal(explicitDisabled.announcementSpeed, 'fast');
});
