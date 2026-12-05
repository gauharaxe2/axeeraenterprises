import React, { useState } from 'react';
import { Phone } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WhatsAppButtonProps {
  whatsappNumber?: string;
  callNumber?: string;
}

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({
  whatsappNumber = '923157338694',
  callNumber = '03157338694'
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const [showCallTooltip, setShowCallTooltip] = useState(false);
  const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '');
  const cleanCallNumber = callNumber.replace(/[^0-9+]/g, '') || '03157338694';

  return (
    <>
      <a
        href={`tel:${cleanCallNumber}`}
        className="call-button"
        aria-label={`Call us at ${cleanCallNumber}`}
        title={`Call ${cleanCallNumber}`}
        onMouseEnter={() => setShowCallTooltip(true)}
        onMouseLeave={() => setShowCallTooltip(false)}
      >
        <Phone size={26} strokeWidth={2.2} aria-hidden="true" />
      </a>
      {showCallTooltip && (
        <div className="call-tooltip">
          Call {cleanCallNumber}
        </div>
      )}
      <a
        href={`https://wa.me/${cleanNumber}`}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-button"
        aria-label="Contact us on WhatsApp (+92-315-7338694)"
        title="Chat on WhatsApp"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <WhatsAppIcon size={34} color="#ffffff" />
      </a>
      {showTooltip && (
        <div className="whatsapp-tooltip">
          Book a Strategy Call / Instant Response
        </div>
      )}
    </>
  );
};

export default WhatsAppButton;
