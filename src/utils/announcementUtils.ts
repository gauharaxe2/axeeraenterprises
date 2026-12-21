import type { AgencyGeneralInfo, AnnouncementSpeed } from '../types.ts';
import {
  normalizePopupDelayMs,
  normalizePopupFrequency,
  normalizePopupLayout,
  normalizePopupType
} from './popupAnnouncementUtils.ts';

export const DEFAULT_ANNOUNCEMENT_ITEMS: readonly string[] = [
  'Now booking 2026 Custom Web Platforms, SaaS & Mobile App builds — Direct consultation via WhatsApp (+92-315-7338694)',
  "Featured Live Products: Explore Axe Search Engine, Influence Streaming & Axe's Era Trade Hub",
  'Full-Stack Web Engineering, Brand Design, SEO & Digital Growth led by Gauhar Nadeem'
];

export const DEFAULT_ANNOUNCEMENT_TEXT = DEFAULT_ANNOUNCEMENT_ITEMS.join('\n');
export const DEFAULT_ANNOUNCEMENT_LINK_TEXT = 'Start a Project';
export const DEFAULT_ANNOUNCEMENT_LINK_URL = '/contact';
export const DEFAULT_ANNOUNCEMENT_SPEED: AnnouncementSpeed = 'normal';

const MAX_ITEMS = 10;
const MAX_ITEM_LENGTH = 240;

export function normalizeAnnouncementSpeed(value: unknown): AnnouncementSpeed {
  if (value === 'slow' || value === 'normal' || value === 'fast') {
    return value;
  }
  return DEFAULT_ANNOUNCEMENT_SPEED;
}

/**
 * Splits multi-line or pipe-delimited announcement input into clean, bounded ticker items.
 */
export function parseAnnouncementItems(rawText: string | undefined | null): string[] {
  if (typeof rawText !== 'string') return [];
  const parts = rawText
    .split(/[\n|]+/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 0)
    .map((part) => (part.length > MAX_ITEM_LENGTH ? `${part.slice(0, MAX_ITEM_LENGTH - 1)}…` : part));

  return parts.slice(0, MAX_ITEMS);
}

/**
 * Calculates total marquee loop duration (seconds) for one half-track cycle
 * so right-to-left scrolling speed stays comfortable regardless of item count.
 */
export function getAnnouncementDurationSeconds(
  speed: AnnouncementSpeed,
  itemCount: number
): number {
  const safeCount = Math.max(1, Math.min(MAX_ITEMS, Math.round(itemCount) || 1));
  const perItemSeconds = speed === 'slow' ? 14 : speed === 'fast' ? 6 : 9.5;
  return Math.max(12, Math.round(safeCount * perItemSeconds));
}

/**
 * Sanitizes optional announcement CTA URLs, allowing relative routes, anchors,
 * and safe https/http/tel/mailto protocols while blocking script/data injection.
 */
export function sanitizeAnnouncementLink(url: string | undefined | null): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 300) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  if (trimmed.startsWith('#')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'tel:' ||
      parsed.protocol === 'mailto:'
    ) {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Ensures older generalInfo documents loaded from Firestore or localStorage
 * receive announcement defaults without overwriting explicit admin choices.
 */
export function mergeGeneralInfoDefaults(
  incoming: Partial<AgencyGeneralInfo> | undefined | null,
  defaults: AgencyGeneralInfo
): AgencyGeneralInfo {
  const source = incoming && typeof incoming === 'object' ? incoming : {};
  return {
    ...defaults,
    ...source,
    stats: {
      ...defaults.stats,
      ...(source.stats && typeof source.stats === 'object' ? source.stats : {})
    },
    announcementEnabled:
      typeof source.announcementEnabled === 'boolean'
        ? source.announcementEnabled
        : defaults.announcementEnabled,
    announcementText:
      typeof source.announcementText === 'string'
        ? source.announcementText
        : defaults.announcementText,
    announcementSpeed: normalizeAnnouncementSpeed(
      source.announcementSpeed ?? defaults.announcementSpeed
    ),
    announcementLinkText:
      typeof source.announcementLinkText === 'string'
        ? source.announcementLinkText
        : defaults.announcementLinkText,
    announcementLinkUrl:
      typeof source.announcementLinkUrl === 'string'
        ? source.announcementLinkUrl
        : defaults.announcementLinkUrl,
    teamVideoEnabled:
      typeof source.teamVideoEnabled === 'boolean'
        ? source.teamVideoEnabled
        : defaults.teamVideoEnabled,
    teamVideoUrl:
      typeof source.teamVideoUrl === 'string'
        ? source.teamVideoUrl
        : defaults.teamVideoUrl,
    teamVideoEyebrow:
      typeof source.teamVideoEyebrow === 'string'
        ? source.teamVideoEyebrow
        : defaults.teamVideoEyebrow,
    teamVideoTitle:
      typeof source.teamVideoTitle === 'string'
        ? source.teamVideoTitle
        : defaults.teamVideoTitle,
    teamVideoDescription:
      typeof source.teamVideoDescription === 'string'
        ? source.teamVideoDescription
        : defaults.teamVideoDescription,
    popupEnabled:
      typeof source.popupEnabled === 'boolean'
        ? source.popupEnabled
        : defaults.popupEnabled,
    popupType: normalizePopupType(source.popupType ?? defaults.popupType),
    popupBadge:
      typeof source.popupBadge === 'string'
        ? source.popupBadge
        : defaults.popupBadge,
    popupTitle:
      typeof source.popupTitle === 'string'
        ? source.popupTitle
        : defaults.popupTitle,
    popupMessage:
      typeof source.popupMessage === 'string'
        ? source.popupMessage
        : defaults.popupMessage,
    popupHighlight:
      typeof source.popupHighlight === 'string'
        ? source.popupHighlight
        : defaults.popupHighlight,
    popupImageUrl:
      typeof source.popupImageUrl === 'string'
        ? source.popupImageUrl
        : defaults.popupImageUrl,
    popupCtaText:
      typeof source.popupCtaText === 'string'
        ? source.popupCtaText
        : defaults.popupCtaText,
    popupCtaUrl:
      typeof source.popupCtaUrl === 'string'
        ? source.popupCtaUrl
        : defaults.popupCtaUrl,
    popupDismissText:
      typeof source.popupDismissText === 'string'
        ? source.popupDismissText
        : defaults.popupDismissText,
    popupFrequency: normalizePopupFrequency(
      source.popupFrequency ?? defaults.popupFrequency
    ),
    popupLayout: normalizePopupLayout(source.popupLayout ?? defaults.popupLayout),
    popupDelayMs: normalizePopupDelayMs(source.popupDelayMs ?? defaults.popupDelayMs)
  };
}
