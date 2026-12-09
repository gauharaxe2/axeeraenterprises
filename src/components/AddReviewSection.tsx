import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Send, ShieldCheck, Star } from 'lucide-react';
import type { ServiceItem } from '../types';
import { servicesData } from '../data/services';
import { saveReviewSubmissionToFirestore } from '../utils/firebase';
import {
  buildReviewEngagementOptions,
  validateReviewSubmission
} from '../utils/reviewUtils';
import { EditorialSection } from './editorial/Editorial';

interface AddReviewSectionProps {
  variant?: 'home' | 'editorial';
  servicesList?: ServiceItem[];
  onShowNotification?: (message: string, type: 'success' | 'error' | 'info') => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Improvement',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Exceptional'
};

export const AddReviewSection: React.FC<AddReviewSectionProps> = ({
  variant = 'home',
  servicesList = servicesData,
  onShowNotification
}) => {
  const engagementOptions = useMemo(
    () => buildReviewEngagementOptions(servicesList.length > 0 ? servicesList : servicesData),
    [servicesList]
  );
  const defaultSelection = engagementOptions[0]?.value || 'Web Development';

  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [selectedService, setSelectedService] = useState<string>(defaultSelection);
  const [email, setEmail] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [quote, setQuote] = useState('');
  const [botField, setBotField] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const prefix = variant === 'editorial' ? 'editorial-review' : 'home-review';
  const activeStars = hoveredRating ?? rating;
  const serviceGroupOptions = engagementOptions.filter((opt) => opt.group === 'service');
  const focusGroupOptions = engagementOptions.filter((opt) => opt.group === 'focus');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');

    if (botField.trim()) {
      const msg = 'Review submission blocked.';
      setFormError(msg);
      onShowNotification?.(msg, 'error');
      return;
    }

    const chosenOption = engagementOptions.find((opt) => opt.value === selectedService);

    const validation = validateReviewSubmission({
      name,
      role,
      quote,
      rating,
      service: selectedService,
      category: chosenOption?.category,
      email
    });

    if (!validation.ok) {
      setFormError(validation.error);
      onShowNotification?.(validation.error, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await saveReviewSubmissionToFirestore(validation.value);
      if (!result.success) {
        const msg = result.error || 'Could not submit your review. Please try again.';
        setFormError(msg);
        onShowNotification?.(msg, 'error');
        return;
      }

      const reviewerName = validation.value.name;
      setSubmittedName(reviewerName);
      setName('');
      setRole('');
      setSelectedService(defaultSelection);
      setEmail('');
      setRating(5);
      setHoveredRating(null);
      setQuote('');
      setBotField('');
      onShowNotification?.(
        'Thank you! Your review has been submitted and is awaiting admin approval.',
        'success'
      );
    } catch {
      const msg = 'Could not submit your review right now. Please try again.';
      setFormError(msg);
      onShowNotification?.(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const infoCard = (
    <div className={variant === 'editorial' ? 'editorial-panel padded add-review-info' : 'add-review-info'}>
      <div className="add-review-badge">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>Moderated Client Reviews</span>
      </div>
      <h3>Share Your Experience With Axe's Era</h3>
      <p className="add-review-lead">
        Whether we architected your custom e-commerce storefront, SaaS application, or growth
        funnel, your direct feedback helps future partners evaluate our engineering standards.
      </p>

      <ul className="add-review-points">
        <li>
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Every submission is reviewed by our admin team before going live.</span>
        </li>
        <li>
          <Star size={16} aria-hidden="true" />
          <span>Only your name, role/company, star rating, and quote are published.</span>
        </li>
        <li>
          <Lock size={16} aria-hidden="true" />
          <span>Optional verification email remains strictly private and never appears publicly.</span>
        </li>
      </ul>
    </div>
  );

  const formCard = (
    <div
      className={
        variant === 'editorial'
          ? 'editorial-panel padded add-review-card'
          : 'add-review-card'
      }
    >
      {submittedName ? (
        <div className="add-review-success" role="status" aria-live="polite">
          <div className="add-review-success-icon">
            <CheckCircle2 size={28} aria-hidden="true" />
          </div>
          <h3>Thank You, {submittedName}!</h3>
          <p>
            Your review has been submitted for admin approval. Once verified by our team, it will
            appear publicly in our client testimonials.
          </p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setSubmittedName(null)}
          >
            Write Another Review
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p hidden>
            <label>
              Leave this empty:
              <input
                name="bot-field"
                value={botField}
                onChange={(event) => setBotField(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </label>
          </p>

          <div className="add-review-rating-field">
            <span className="add-review-label" id={`${prefix}-rating-label`}>
              Your Rating *
            </span>
            <div
              className="add-review-stars-row"
              role="radiogroup"
              aria-labelledby={`${prefix}-rating-label`}
              onMouseLeave={() => setHoveredRating(null)}
            >
              <div className="add-review-stars">
                {[1, 2, 3, 4, 5].map((value) => {
                  const isFilled = value <= activeStars;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating === value}
                      aria-label={`${value} ${value === 1 ? 'star' : 'stars'} — ${RATING_LABELS[value]}`}
                      className={`add-review-star-btn${isFilled ? ' is-active' : ''}`}
                      onMouseEnter={() => setHoveredRating(value)}
                      onClick={() => setRating(value)}
                    >
                      <Star
                        size={22}
                        fill={isFilled ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
              <span className="add-review-rating-caption">
                {activeStars} / 5 · {RATING_LABELS[activeStars]}
              </span>
            </div>
          </div>

          <div className="add-review-row">
            <div className="form-group">
              <label htmlFor={`${prefix}-name`} className="add-review-label">
                Your Name *
              </label>
              <input
                id={`${prefix}-name`}
                name="name"
                type="text"
                maxLength={100}
                placeholder="e.g., Sarah Rahman"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor={`${prefix}-role`} className="add-review-label">
                Role / Company *
              </label>
              <input
                id={`${prefix}-role`}
                name="role"
                type="text"
                maxLength={120}
                placeholder="e.g., Founder, LuxeCart Studio"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="add-review-row">
            <div className="form-group">
              <label htmlFor={`${prefix}-service`} className="add-review-label">
                Service / Engagement Type
              </label>
              <select
                id={`${prefix}-service`}
                name="service"
                value={selectedService}
                onChange={(event) => setSelectedService(event.target.value)}
              >
                <optgroup label="Services We Provide">
                  {serviceGroupOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Engagement Focus">
                  {focusGroupOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor={`${prefix}-email`} className="add-review-label">
                Email (Optional, Private)
              </label>
              <input
                id={`${prefix}-email`}
                name="email"
                type="email"
                maxLength={150}
                placeholder="Optional — kept private"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <div className="add-review-label-row">
              <label htmlFor={`${prefix}-quote`} className="add-review-label">
                Your Review *
              </label>
              <span className="add-review-char-count">{quote.length}/1500</span>
            </div>
            <textarea
              id={`${prefix}-quote`}
              name="quote"
              rows={4}
              maxLength={1500}
              placeholder="Share what we built together, how the process felt, and the results delivered..."
              value={quote}
              onChange={(event) => setQuote(event.target.value)}
              required
            />
          </div>

          {formError && (
            <div className="add-review-error" role="alert">
              {formError}
            </div>
          )}

          <div className="add-review-footer">
            <p className="add-review-moderation-note">
              Pending admin approval before appearing on the site.
            </p>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
              style={{ opacity: isSubmitting ? 0.72 : 1 }}
            >
              <Send size={16} aria-hidden="true" />
              {isSubmitting ? 'Submitting Review...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (variant === 'editorial') {
    return (
      <EditorialSection
        id="add-review"
        eyebrow="Client Feedback"
        title="Add Your Review"
        description="Worked with Axe's Era Enterprises? Share your honest experience below. All reviews go through admin verification before appearing publicly."
      >
        <div className="add-review-layout">
          {infoCard}
          {formCard}
        </div>
      </EditorialSection>
    );
  }

  return (
    <section id="add-review" className="add-review-section">
      <div className="container">
        <div className="section-header">
          <h2>Add Your Review</h2>
          <p>
            Worked with Axe's Era Enterprises? Share your experience below — reviews are published
            after quick admin verification.
          </p>
        </div>

        <div className="add-review-layout">
          {infoCard}
          {formCard}
        </div>
      </div>
    </section>
  );
};
