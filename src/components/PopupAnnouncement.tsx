import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Globe,
  Handshake,
  Sparkles,
  Trophy,
  X
} from 'lucide-react';
import type { PopupAnnouncementType } from '../types';
import type { ResolvedPopupAnnouncement } from '../utils/popupAnnouncementUtils';

interface PopupAnnouncementProps {
  config: ResolvedPopupAnnouncement;
  isOpen: boolean;
  onClose: () => void;
  onNavigateLink?: (url: string) => void;
  isPreview?: boolean;
}

function getCategoryIcon(type: PopupAnnouncementType, size = 16) {
  switch (type) {
    case 'event':
      return <Calendar size={size} aria-hidden="true" />;
    case 'website':
      return <Globe size={size} aria-hidden="true" />;
    case 'milestone':
      return <Trophy size={size} aria-hidden="true" />;
    case 'partnership':
      return <Handshake size={size} aria-hidden="true" />;
    default:
      return <Sparkles size={size} aria-hidden="true" />;
  }
}

export const PopupAnnouncement: React.FC<PopupAnnouncementProps> = ({
  config,
  isOpen,
  onClose,
  onNavigateLink,
  isPreview = false
}) => {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [config.imageUrl]);

  useEffect(() => {
    if (!isOpen || isPreview) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPreview, onClose]);

  if (!isOpen && !isPreview) return null;

  const isExternalUrl =
    !!config.ctaUrl &&
    (/^https?:\/\//i.test(config.ctaUrl) ||
      /^mailto:/i.test(config.ctaUrl) ||
      /^tel:/i.test(config.ctaUrl));

  const showImage = Boolean(config.imageUrl) && !imageError;

  const handleCtaClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPreview) {
      event.preventDefault();
      return;
    }
    if (!config.ctaUrl) {
      event.preventDefault();
      onClose();
      return;
    }
    if (
      !isExternalUrl &&
      onNavigateLink &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      event.button === 0
    ) {
      event.preventDefault();
      onClose();
      onNavigateLink(config.ctaUrl);
      return;
    }
    onClose();
  };

  const titleId = isPreview ? 'popup-preview-title' : 'site-popup-title';

  const card = (
    <div
      className={`site-popup-card type-${config.type} layout-${config.layout}${isPreview ? ' is-preview' : ''}`}
      role={isPreview ? 'region' : 'dialog'}
      aria-modal={isPreview || config.layout !== 'modal' ? undefined : true}
      aria-labelledby={titleId}
      onClick={(event) => event.stopPropagation()}
    >
      <div className={`site-popup-accent type-${config.type}`} aria-hidden="true" />

      <button
        type="button"
        className="site-popup-close"
        aria-label="Close announcement"
        onClick={onClose}
      >
        <X size={18} />
      </button>

      {showImage && (
        <div className="site-popup-media">
          <img
            src={config.imageUrl}
            alt={config.title || config.badge}
            onError={() => setImageError(true)}
          />
        </div>
      )}

      <div className="site-popup-body">
        <div className="site-popup-meta-row">
          <span className={`site-popup-badge type-${config.type}`}>
            {getCategoryIcon(config.type, 14)}
            <span>{config.badge}</span>
          </span>
        </div>

        {config.highlight && (
          <p className="site-popup-highlight">{config.highlight}</p>
        )}

        {config.title && (
          <h2 id={titleId} className="site-popup-title">
            {config.title}
          </h2>
        )}

        {config.message && (
          <p className="site-popup-message">{config.message}</p>
        )}

        <div className="site-popup-actions">
          {config.ctaText && config.ctaUrl && (
            <a
              href={config.ctaUrl}
              className="btn btn-primary site-popup-cta"
              target={isExternalUrl ? '_blank' : undefined}
              rel={isExternalUrl ? 'noopener noreferrer' : undefined}
              onClick={handleCtaClick}
            >
              <span>{config.ctaText}</span>
              {isExternalUrl ? (
                <ExternalLink size={15} aria-hidden="true" />
              ) : (
                <ArrowRight size={15} aria-hidden="true" />
              )}
            </a>
          )}

          <button
            type="button"
            className="site-popup-dismiss"
            onClick={onClose}
          >
            {config.dismissText || 'Close'}
          </button>
        </div>
      </div>
    </div>
  );

  if (isPreview) {
    return <div className="site-popup-preview-stage">{card}</div>;
  }

  if (config.layout === 'corner') {
    return (
      <div className="site-popup-corner-anchor" aria-live="polite">
        {card}
      </div>
    );
  }

  return (
    <div
      className="site-popup-backdrop"
      role="presentation"
      onClick={onClose}
    >
      {card}
    </div>
  );
};
