import React, { useMemo } from 'react';
import { ArrowRight, Megaphone } from 'lucide-react';
import type { AnnouncementSpeed } from '../types';
import {
  getAnnouncementDurationSeconds,
  normalizeAnnouncementSpeed,
  parseAnnouncementItems,
  sanitizeAnnouncementLink
} from '../utils/announcementUtils';

interface AnnouncementBarProps {
  enabled?: boolean;
  text?: string;
  speed?: AnnouncementSpeed;
  linkText?: string;
  linkUrl?: string;
  isPreview?: boolean;
  onNavigateLink?: (url: string) => void;
}

function isModifiedClick(event: React.MouseEvent<HTMLAnchorElement>) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

function isInternalAppUrl(url: string): boolean {
  return url.startsWith('/') || url.startsWith('#');
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({
  enabled = true,
  text,
  speed = 'normal',
  linkText,
  linkUrl,
  isPreview = false,
  onNavigateLink
}) => {
  const items = useMemo(() => parseAnnouncementItems(text), [text]);
  const safeSpeed = normalizeAnnouncementSpeed(speed);
  const safeLink = useMemo(() => sanitizeAnnouncementLink(linkUrl), [linkUrl]);
  const trimmedLinkText = (linkText || '').trim();
  const hasCta = Boolean(trimmedLinkText && safeLink);

  const halfTrackItems = useMemo(() => {
    if (items.length === 0) return [];
    const totalChars = items.reduce((sum, item) => sum + item.length, 0);
    const repeatCount = totalChars < 140 ? 4 : totalChars < 280 ? 2 : 1;
    const expanded: string[] = [];
    for (let i = 0; i < repeatCount; i += 1) {
      expanded.push(...items);
    }
    return expanded;
  }, [items]);

  if (!enabled || items.length === 0) {
    return null;
  }

  const durationSeconds = getAnnouncementDurationSeconds(safeSpeed, halfTrackItems.length);
  const externalLink = safeLink && !isInternalAppUrl(safeLink);

  return (
    <div
      className={`announcement-bar${isPreview ? ' is-preview' : ''}`}
      role={isPreview ? undefined : 'region'}
      aria-label={isPreview ? undefined : 'Site announcements'}
      data-testid={isPreview ? 'announcement-bar-preview' : 'announcement-bar'}
    >
      <div className="announcement-bar-inner">
        <span className="announcement-icon-badge" aria-hidden="true">
          <Megaphone size={13} />
        </span>

        <div className="announcement-viewport" dir="ltr">
          <div
            className="announcement-track"
            style={{ ['--announcement-duration' as string]: `${durationSeconds}s` }}
          >
            <div className="announcement-group">
              {halfTrackItems.map((message, index) => (
                <span key={`a-${index}`} className="announcement-item">
                  <span className="announcement-item-text">{message}</span>
                  <span className="announcement-separator" aria-hidden="true">
                    ✦
                  </span>
                </span>
              ))}
            </div>
            <div className="announcement-group" aria-hidden="true">
              {halfTrackItems.map((message, index) => (
                <span key={`b-${index}`} className="announcement-item">
                  <span className="announcement-item-text">{message}</span>
                  <span className="announcement-separator">✦</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {hasCta && safeLink && (
          <a
            href={safeLink}
            className="announcement-cta"
            target={externalLink ? '_blank' : undefined}
            rel={externalLink ? 'noopener noreferrer' : undefined}
            onClick={(event) => {
              if (isPreview) {
                event.preventDefault();
                return;
              }
              if (isModifiedClick(event) || externalLink) return;
              if (onNavigateLink) {
                event.preventDefault();
                onNavigateLink(safeLink);
              }
            }}
          >
            <span>{trimmedLinkText}</span>
            <ArrowRight size={12} aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
};
