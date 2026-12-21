export type ProjectType = 'case-study' | 'digital-product';
export type ProjectStatus = 'live' | 'beta' | 'in-development' | 'archived';

export interface ProjectOutcome {
  label: string;
  value: string;
}

export interface Project {
  id: string;
  slug?: string;
  title: string;
  subtitle: string;
  category: 'ecommerce' | 'saas' | 'web';
  projectType?: ProjectType;
  status?: ProjectStatus;
  featured?: boolean;
  metric: string;
  link: string;
  demoUrl?: string;
  imageUrl: string;
  galleryImages?: string[];
  description?: string;
  overview?: string;
  clientName?: string;
  industry?: string;
  timeline?: string;
  role?: string;
  pricingModel?: string;
  challenge?: string;
  solution?: string;
  keyFeatures?: string[];
  deliverables?: string[];
  outcomes?: ProjectOutcome[];
  architectureHighlights?: string[];
  tags?: string[];
}

export interface ServiceItem {
  id: string;
  title: string;
  shortDesc: string;
  icon: string;
  imageUrl?: string;
  slug?: string;
  features?: string[];
  fullDesc?: string;
}

export const BLOG_CATEGORIES = [
  '🌐 Web Development',
  '📱 Mobile App Development',
  '🎨 Branding & Design',
  '🔍 SEO & Organic Traffic',
  '📈 Digital Marketing',
  '📲 Social Media Management',
  '💻 Digital Products & SaaS',
  '🛒 E-Commerce',
  '🧠 Authority/Expertise Content'
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number] | string;

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  imageUrl?: string;
  imageCaption?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  imageUrl: string;
  images?: string[];
  summary: string;
  metaDescription?: string;
  paragraphs: string[];
  sections?: BlogSection[];
  date?: string;
  category?: BlogCategory;
  readTime?: string;
  author?: string;
  tags?: string[];
}

export type ReviewCategory = 'ecommerce' | 'saas' | 'marketing';
export type ReviewSubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  initials: string;
  imageUrl?: string;
  quote: string;
  rating: number;
  category?: ReviewCategory;
  service?: string;
}

export interface ReviewSubmissionInput {
  name: string;
  role: string;
  quote: string;
  rating: number;
  category?: ReviewCategory;
  service?: string;
  email?: string;
}

export interface ReviewSubmissionRecord {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  category: ReviewCategory;
  service?: string;
  email?: string;
  status: ReviewSubmissionStatus;
  publishedTestimonialId?: string;
  createdAt: string;
  reviewedAt?: string;
}

export type FaqCategoryId =
  | 'custom-web-dev'
  | 'shopify-ecommerce'
  | 'mobile-apps'
  | 'ui-ux-brand'
  | 'seo-audits'
  | 'digital-marketing'
  | 'cloud-infrastructure'
  | 'contracts-ip'
  | 'maintenance-support'
  | 'partnerships-hiring';

export interface FaqItem {
  id?: string;
  question: string;
  answer: string;
  category?: FaqCategoryId | string;
}

export interface PartnershipItem {
  id: string;
  title: string;
  description: string;
  icon: 'Handshake' | 'Network' | 'Globe';
}

export interface PartnerLogo {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl?: string;
}

export type SocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'youtube'
  | 'linkedin'
  | 'twitter'
  | 'upwork'
  | 'github'
  | 'website';

export interface TeamExtraLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
}

export interface TeamMemberData {
  id: string;
  name: string;
  title: string;
  bio: string;
  skills?: string[];
  imageUrl: string;
  socials: {
    linkedin?: string;
    linkedinCompany?: string;
    twitter?: string;
    upwork?: string;
    youtube?: string;
    facebook?: string;
    instagram?: string;
    instagramCompany?: string;
    github?: string;
  };
  extraLinks?: TeamExtraLink[];
  youtubeVideoUrl?: string;
}

export type AnnouncementSpeed = 'slow' | 'normal' | 'fast';

export interface AgencyGeneralInfo {
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutParagraph1: string;
  aboutParagraph2: string;
  aboutImageUrl: string;
  stats: {
    years: number;
    experts: number;
    projects: number;
    retention: number;
  };
  contactAddress: string;
  /** Saved headquarters pin. Empty until it is placed on the map. */
  mapLatitude?: number;
  mapLongitude?: number;
  contactPhone: string;
  contactEmail: string;
  whatsappNumber: string;
  urgentNotice: string;
  partnershipNotice: string;
  announcementEnabled?: boolean;
  announcementText?: string;
  announcementSpeed?: AnnouncementSpeed;
  announcementLinkText?: string;
  announcementLinkUrl?: string;
  teamVideoEnabled?: boolean;
  teamVideoUrl?: string;
  teamVideoEyebrow?: string;
  teamVideoTitle?: string;
  teamVideoDescription?: string;
  popupEnabled?: boolean;
  popupType?: PopupAnnouncementType;
  popupBadge?: string;
  popupTitle?: string;
  popupMessage?: string;
  popupHighlight?: string;
  popupImageUrl?: string;
  popupCtaText?: string;
  popupCtaUrl?: string;
  popupDismissText?: string;
  popupFrequency?: PopupAnnouncementFrequency;
  popupLayout?: PopupAnnouncementLayout;
  popupDelayMs?: number;
}

export type PopupAnnouncementType = 'event' | 'website' | 'milestone' | 'partnership';
export type PopupAnnouncementFrequency = 'every_page' | 'once_per_session' | 'once_per_day';
export type PopupAnnouncementLayout = 'modal' | 'corner';

export interface ContactFormData {
  name: string;
  email: string;
  company: string;
  service: string;
  message: string;
}

export type PolicyType = 'legal-notice' | 'privacy-policy' | 'terms-of-service';

export type PageView =
  | 'home'
  | 'about'
  | 'services'
  | 'websites'
  | 'case-study-detail'
  | 'blogs'
  | 'blog-detail'
  | 'service-detail'
  | 'team'
  | 'testimonials'
  | 'partnership'
  | 'contact'
  | 'location'
  | 'faq'
  | 'policies'
  | 'not-found';

export type AdminTab =
  | 'queries'
  | 'general'
  | 'announcement'
  | 'popup'
  | 'services'
  | 'projects'
  | 'blogs'
  | 'team'
  | 'testimonials'
  | 'partnerships'
  | 'partner-logos'
  | 'faqs'
  | 'backup';

