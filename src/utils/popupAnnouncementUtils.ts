import type {
  AgencyGeneralInfo,
  PopupAnnouncementFrequency,
  PopupAnnouncementLayout,
  PopupAnnouncementType
} from '../types.ts';
import { sanitizeAnnouncementLink } from './announcementUtils.ts';
import { sanitizeDisplayImageUrl } from './imageUpload.ts';

export interface PopupPresetMeta {
  type: PopupAnnouncementType;
  label: string;
  shortLabel: string;
  defaultBadge: string;
  defaultTitle: string;
  defaultMessage: string;
  defaultHighlight: string;
  defaultCtaText: string;
  defaultCtaUrl: string;
  defaultDismissText: string;
  helperDescription: string;
}

export const POPUP_ANNOUNCEMENT_PRESETS: readonly PopupPresetMeta[] = [
  {
    type: 'event',
    label: 'Upcoming Event',
    shortLabel: 'Event',
    defaultBadge: 'Upcoming Event',
    defaultTitle: 'Live Digital Architecture & Growth Briefing',
    defaultMessage:
      'Join Gauhar Nadeem for an exclusive live walkthrough on building high-converting websites, SaaS platforms, and scalable brand systems for 2026.',
    defaultHighlight: 'Reserve Your Seat · Online Session',
    defaultCtaText: 'Reserve My Spot',
    defaultCtaUrl: '/contact',
    defaultDismissText: 'Maybe Later',
    helperDescription: 'Promote webinars, live demos, launches, workshops, or speaking appearances.'
  },
  {
    type: 'website',
    label: 'New Website Launch',
    shortLabel: 'New Website',
    defaultBadge: 'New Website Launch',
    defaultTitle: "Explore Our Latest Live Website Launches",
    defaultMessage:
      "We've unveiled new flagship digital products and custom client platforms built for speed, search visibility, and conversion performance.",
    defaultHighlight: 'Live Now · Axe Search, Snap Glint & Client Builds',
    defaultCtaText: 'View Live Websites',
    defaultCtaUrl: '/websites',
    defaultDismissText: 'Continue Browsing',
    helperDescription: 'Showcase newly launched agency products, client storefronts, or case studies.'
  },
  {
    type: 'milestone',
    label: 'Milestone & Achievement',
    shortLabel: 'Milestone',
    defaultBadge: 'Latest Milestone',
    defaultTitle: "Celebrating Another Major Agency Milestone",
    defaultMessage:
      "Thank you to our clients and partners worldwide. With 10+ flagship digital platforms delivered and a 99% client retention rate, we're scaling even bigger.",
    defaultHighlight: '99% Client Retention · Global Delivery',
    defaultCtaText: 'Explore Our Story',
    defaultCtaUrl: '/about',
    defaultDismissText: 'Awesome, Close',
    helperDescription: 'Highlight project counts, awards, client growth, or company anniversaries.'
  },
  {
    type: 'partnership',
    label: 'New Partnership',
    shortLabel: 'Partnership',
    defaultBadge: 'New Partnership',
    defaultTitle: 'Expanding Our Strategic Partner Network',
    defaultMessage:
      "Axe's Era Enterprises is welcoming new enterprise technology alliances and long-term agency collaborations across web, cloud, and digital growth.",
    defaultHighlight: 'Enterprise Alliances Open',
    defaultCtaText: 'Explore Partnerships',
    defaultCtaUrl: '/partnership',
    defaultDismissText: 'Dismiss',
    helperDescription: 'Announce strategic collaborations, technology alliances, or new partner programs.'
  }
];

export const DEFAULT_POPUP_TYPE: PopupAnnouncementType = 'website';
export const DEFAULT_POPUP_FREQUENCY: PopupAnnouncementFrequency = 'every_page';
export const DEFAULT_POPUP_LAYOUT: PopupAnnouncementLayout = 'modal';
export const DEFAULT_POPUP_DELAY_MS = 600;
export const POPUP_DAY_MS = 24 * 60 * 60 * 1000;

export const POPUP_SESSION_STORAGE_KEY = 'axes_era_popup_seen_session_v1';
export const POPUP_DAY_STORAGE_KEY = 'axes_era_popup_seen_day_v1';

export function getPopupPresetMeta(type: PopupAnnouncementType): PopupPresetMeta {
  return (
    POPUP_ANNOUNCEMENT_PRESETS.find((preset) => preset.type === type) ||
    POPUP_ANNOUNCEMENT_PRESETS[1]
  );
}

export function normalizePopupType(value: unknown): PopupAnnouncementType {
  if (
    value === 'event' ||
    value === 'website' ||
    value === 'milestone' ||
    value === 'partnership'
  ) {
    return value;
  }
  return DEFAULT_POPUP_TYPE;
}

export function normalizePopupFrequency(value: unknown): PopupAnnouncementFrequency {
  if (value === 'every_page' || value === 'once_per_session' || value === 'once_per_day') {
    return value;
  }
  return DEFAULT_POPUP_FREQUENCY;
}

export function normalizePopupLayout(value: unknown): PopupAnnouncementLayout {
  if (value === 'modal' || value === 'corner') {
    return value;
  }
  return DEFAULT_POPUP_LAYOUT;
}

export function normalizePopupDelayMs(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return DEFAULT_POPUP_DELAY_MS;
  return Math.max(0, Math.min(8000, Math.round(num)));
}

export interface ResolvedPopupAnnouncement {
  enabled: boolean;
  type: PopupAnnouncementType;
  badge: string;
  title: string;
  message: string;
  highlight: string;
  imageUrl: string;
  ctaText: string;
  ctaUrl: string | null;
  dismissText: string;
  frequency: PopupAnnouncementFrequency;
  layout: PopupAnnouncementLayout;
  delayMs: number;
  hasContent: boolean;
}

export function resolvePopupAnnouncementConfig(
  info: Partial<AgencyGeneralInfo> | undefined | null
): ResolvedPopupAnnouncement {
  const source = info && typeof info === 'object' ? info : {};
  const type = normalizePopupType(source.popupType);
  const preset = getPopupPresetMeta(type);

  const enabled = source.popupEnabled !== false;
  const badge =
    typeof source.popupBadge === 'string' && source.popupBadge.trim()
      ? source.popupBadge.trim().slice(0, 60)
      : preset.defaultBadge;
  const title =
    typeof source.popupTitle === 'string'
      ? source.popupTitle.trim().slice(0, 140)
      : preset.defaultTitle;
  const message =
    typeof source.popupMessage === 'string'
      ? source.popupMessage.trim().slice(0, 500)
      : preset.defaultMessage;
  const highlight =
    typeof source.popupHighlight === 'string'
      ? source.popupHighlight.trim().slice(0, 120)
      : preset.defaultHighlight;
  const imageUrl = sanitizeDisplayImageUrl(source.popupImageUrl);
  const ctaText =
    typeof source.popupCtaText === 'string'
      ? source.popupCtaText.trim().slice(0, 60)
      : preset.defaultCtaText;
  const rawCtaUrl =
    typeof source.popupCtaUrl === 'string' ? source.popupCtaUrl : preset.defaultCtaUrl;
  const ctaUrl = sanitizeAnnouncementLink(rawCtaUrl);
  const dismissText =
    typeof source.popupDismissText === 'string' && source.popupDismissText.trim()
      ? source.popupDismissText.trim().slice(0, 40)
      : preset.defaultDismissText;
  const frequency = normalizePopupFrequency(source.popupFrequency);
  const layout = normalizePopupLayout(source.popupLayout);
  const delayMs = normalizePopupDelayMs(source.popupDelayMs);

  return {
    enabled,
    type,
    badge,
    title,
    message,
    highlight,
    imageUrl,
    ctaText,
    ctaUrl,
    dismissText,
    frequency,
    layout,
    delayMs,
    hasContent: Boolean(title || message)
  };
}

export interface PopupVisibilityCheckInput {
  enabled: boolean;
  hasContent: boolean;
  frequency: PopupAnnouncementFrequency;
  isAdminOpen: boolean;
  adminGate: string;
  sessionSeen?: boolean;
  lastSeenDayMs?: number | null;
  nowMs?: number;
}

/**
 * Determines whether the popup notification should open on the current page visit.
 */
export function shouldShowPopupForVisit(input: PopupVisibilityCheckInput): boolean {
  if (!input.enabled || !input.hasContent) return false;
  if (input.isAdminOpen || input.adminGate !== 'off') return false;

  if (input.frequency === 'once_per_session') {
    return !input.sessionSeen;
  }

  if (input.frequency === 'once_per_day') {
    const now = typeof input.nowMs === 'number' && Number.isFinite(input.nowMs) ? input.nowMs : Date.now();
    const last =
      typeof input.lastSeenDayMs === 'number' && Number.isFinite(input.lastSeenDayMs)
        ? input.lastSeenDayMs
        : null;
    if (last !== null && now - last < POPUP_DAY_MS) {
      return false;
    }
  }

  return true;
}

export function getDefaultPopupFieldsForType(type: PopupAnnouncementType): Partial<AgencyGeneralInfo> {
  const preset = getPopupPresetMeta(type);
  return {
    popupType: preset.type,
    popupBadge: preset.defaultBadge,
    popupTitle: preset.defaultTitle,
    popupMessage: preset.defaultMessage,
    popupHighlight: preset.defaultHighlight,
    popupCtaText: preset.defaultCtaText,
    popupCtaUrl: preset.defaultCtaUrl,
    popupDismissText: preset.defaultDismissText
  };
}
