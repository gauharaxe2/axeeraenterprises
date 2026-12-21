import type { AgencyGeneralInfo } from '../types.ts';

export const DEFAULT_TEAM_VIDEO_ID = '7xiVMuv-A2g';
export const DEFAULT_TEAM_VIDEO_URL = `https://www.youtube.com/watch?v=${DEFAULT_TEAM_VIDEO_ID}`;
export const DEFAULT_TEAM_VIDEO_EYEBROW = 'CEO Introduction';
export const DEFAULT_TEAM_VIDEO_TITLE = 'Meet Gauhar Nadeem — Leadership & Engineering Vision';
export const DEFAULT_TEAM_VIDEO_DESCRIPTION =
  "Watch our Founder & CEO share how Axe's Era Enterprises delivers full-stack platforms, Shopify stores, and WordPress architectures.";

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com'
]);

/**
 * Strictly extracts an 11-character YouTube video ID from a raw ID or
 * supported YouTube URL format while rejecting unsafe or spoofed domains.
 */
export function extractYouTubeVideoId(input: string | undefined | null): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 500) return null;

  if (YOUTUBE_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  let candidate: string | null = null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const firstSegment = parsed.pathname.split('/').filter(Boolean)[0] || '';
    candidate = firstSegment;
  } else {
    const pathSegments = parsed.pathname.split('/').filter(Boolean);
    if (pathSegments[0] === 'watch' || pathSegments.length === 0) {
      candidate = parsed.searchParams.get('v');
    } else if (
      pathSegments[0] === 'embed' ||
      pathSegments[0] === 'shorts' ||
      pathSegments[0] === 'live' ||
      pathSegments[0] === 'v'
    ) {
      candidate = pathSegments[1] || null;
    } else {
      candidate = parsed.searchParams.get('v');
    }
  }

  if (candidate && YOUTUBE_ID_PATTERN.test(candidate)) {
    return candidate;
  }
  return null;
}

/**
 * Builds a canonical, safe YouTube embed URL from a raw ID or YouTube URL.
 */
export function getYouTubeEmbedUrl(input: string | undefined | null): string | null {
  const videoId = extractYouTubeVideoId(input);
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
}

/**
 * Builds a canonical YouTube watch URL from a raw ID or YouTube URL.
 */
export function getYouTubeWatchUrl(input: string | undefined | null): string | null {
  const videoId = extractYouTubeVideoId(input);
  return videoId ? `https://www.youtube.com/watch?v=${videoId}` : null;
}

export interface ResolvedTeamVideoConfig {
  enabled: boolean;
  videoId: string | null;
  embedUrl: string | null;
  watchUrl: string | null;
  eyebrow: string;
  title: string;
  description: string;
}

/**
 * Resolves Team page YouTube showcase settings with safe defaults while
 * preserving explicit admin toggles and custom text.
 */
export function resolveTeamVideoConfig(
  info: Partial<AgencyGeneralInfo> | undefined | null
): ResolvedTeamVideoConfig {
  const source = info && typeof info === 'object' ? info : {};
  const enabled = source.teamVideoEnabled !== false;
  const rawUrl =
    typeof source.teamVideoUrl === 'string'
      ? source.teamVideoUrl
      : DEFAULT_TEAM_VIDEO_URL;
  const videoId = extractYouTubeVideoId(rawUrl);

  const eyebrow =
    typeof source.teamVideoEyebrow === 'string'
      ? source.teamVideoEyebrow.trim()
      : DEFAULT_TEAM_VIDEO_EYEBROW;
  const title =
    typeof source.teamVideoTitle === 'string' && source.teamVideoTitle.trim()
      ? source.teamVideoTitle.trim()
      : DEFAULT_TEAM_VIDEO_TITLE;
  const description =
    typeof source.teamVideoDescription === 'string'
      ? source.teamVideoDescription.trim()
      : DEFAULT_TEAM_VIDEO_DESCRIPTION;

  return {
    enabled,
    videoId,
    embedUrl: videoId ? `https://www.youtube.com/embed/${videoId}` : null,
    watchUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : null,
    eyebrow,
    title,
    description
  };
}
