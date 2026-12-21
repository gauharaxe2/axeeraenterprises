import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_POPUP_DELAY_MS,
  DEFAULT_POPUP_FREQUENCY,
  DEFAULT_POPUP_LAYOUT,
  DEFAULT_POPUP_TYPE,
  POPUP_ANNOUNCEMENT_PRESETS,
  POPUP_DAY_MS,
  getDefaultPopupFieldsForType,
  getPopupPresetMeta,
  normalizePopupDelayMs,
  normalizePopupFrequency,
  normalizePopupLayout,
  normalizePopupType,
  resolvePopupAnnouncementConfig,
  shouldShowPopupForVisit
} from './popupAnnouncementUtils.ts';

test('POPUP_ANNOUNCEMENT_PRESETS covers event, website, milestone, and partnership options', () => {
  const types = POPUP_ANNOUNCEMENT_PRESETS.map((p) => p.type);
  assert.deepEqual(types, ['event', 'website', 'milestone', 'partnership']);
  for (const preset of POPUP_ANNOUNCEMENT_PRESETS) {
    assert.ok(preset.defaultTitle.length > 0);
    assert.ok(preset.defaultMessage.length > 0);
    assert.ok(preset.defaultCtaUrl.startsWith('/'));
  }
});

test('normalizers reject invalid inputs safely and clamp delayMs', () => {
  assert.equal(normalizePopupType('event'), 'event');
  assert.equal(normalizePopupType('unknown'), DEFAULT_POPUP_TYPE);
  assert.equal(normalizePopupFrequency('once_per_day'), 'once_per_day');
  assert.equal(normalizePopupFrequency('bad'), DEFAULT_POPUP_FREQUENCY);
  assert.equal(normalizePopupLayout('corner'), 'corner');
  assert.equal(normalizePopupLayout('fullscreen'), DEFAULT_POPUP_LAYOUT);
  assert.equal(normalizePopupDelayMs(1500), 1500);
  assert.equal(normalizePopupDelayMs(-100), 0);
  assert.equal(normalizePopupDelayMs(99999), 8000);
  assert.equal(normalizePopupDelayMs(NaN), DEFAULT_POPUP_DELAY_MS);
});

test('resolvePopupAnnouncementConfig applies defaults, respects explicit disables, and sanitizes URLs', () => {
  const defaulted = resolvePopupAnnouncementConfig({});
  assert.equal(defaulted.enabled, true);
  assert.equal(defaulted.type, 'website');
  assert.equal(defaulted.frequency, 'every_page');
  assert.equal(defaulted.layout, 'modal');
  assert.equal(defaulted.hasContent, true);
  assert.equal(defaulted.ctaUrl, '/websites');

  const customized = resolvePopupAnnouncementConfig({
    popupEnabled: false,
    popupType: 'partnership',
    popupTitle: 'Strategic Alliance Announced',
    popupMessage: 'We have partnered with Acme Cloud.',
    popupCtaUrl: 'javascript:alert(1)',
    popupImageUrl: 'javascript:evil()',
    popupFrequency: 'once_per_session',
    popupLayout: 'corner'
  });
  assert.equal(customized.enabled, false);
  assert.equal(customized.type, 'partnership');
  assert.equal(customized.ctaUrl, null);
  assert.equal(customized.imageUrl, '');
  assert.equal(customized.frequency, 'once_per_session');
  assert.equal(customized.layout, 'corner');
});

test('shouldShowPopupForVisit honors every_page, once_per_session, once_per_day, and admin gate', () => {
  assert.equal(
    shouldShowPopupForVisit({
      enabled: true,
      hasContent: true,
      frequency: 'every_page',
      isAdminOpen: false,
      adminGate: 'off',
      sessionSeen: true,
      lastSeenDayMs: Date.now()
    }),
    true
  );

  assert.equal(
    shouldShowPopupForVisit({
      enabled: true,
      hasContent: true,
      frequency: 'every_page',
      isAdminOpen: true,
      adminGate: 'off'
    }),
    false
  );

  assert.equal(
    shouldShowPopupForVisit({
      enabled: true,
      hasContent: true,
      frequency: 'every_page',
      isAdminOpen: false,
      adminGate: 'login'
    }),
    false
  );

  assert.equal(
    shouldShowPopupForVisit({
      enabled: true,
      hasContent: true,
      frequency: 'once_per_session',
      isAdminOpen: false,
      adminGate: 'off',
      sessionSeen: true
    }),
    false
  );

  const now = 1_700_000_000_000;
  assert.equal(
    shouldShowPopupForVisit({
      enabled: true,
      hasContent: true,
      frequency: 'once_per_day',
      isAdminOpen: false,
      adminGate: 'off',
      lastSeenDayMs: now - 1000,
      nowMs: now
    }),
    false
  );
  assert.equal(
    shouldShowPopupForVisit({
      enabled: true,
      hasContent: true,
      frequency: 'once_per_day',
      isAdminOpen: false,
      adminGate: 'off',
      lastSeenDayMs: now - POPUP_DAY_MS - 1000,
      nowMs: now
    }),
    true
  );
});

test('getDefaultPopupFieldsForType returns matching template copy', () => {
  const fields = getDefaultPopupFieldsForType('milestone');
  assert.equal(fields.popupType, 'milestone');
  assert.equal(fields.popupBadge, getPopupPresetMeta('milestone').defaultBadge);
  assert.equal(fields.popupCtaUrl, '/about');
});
