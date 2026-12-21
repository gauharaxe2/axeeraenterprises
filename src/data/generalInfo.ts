import { AgencyGeneralInfo } from '../types';
import {
  DEFAULT_ANNOUNCEMENT_LINK_TEXT,
  DEFAULT_ANNOUNCEMENT_LINK_URL,
  DEFAULT_ANNOUNCEMENT_SPEED,
  DEFAULT_ANNOUNCEMENT_TEXT
} from '../utils/announcementUtils';
import {
  DEFAULT_TEAM_VIDEO_DESCRIPTION,
  DEFAULT_TEAM_VIDEO_EYEBROW,
  DEFAULT_TEAM_VIDEO_TITLE,
  DEFAULT_TEAM_VIDEO_URL
} from '../utils/youtubeUtils';
import {
  DEFAULT_POPUP_DELAY_MS,
  DEFAULT_POPUP_FREQUENCY,
  DEFAULT_POPUP_LAYOUT,
  DEFAULT_POPUP_TYPE,
  getDefaultPopupFieldsForType
} from '../utils/popupAnnouncementUtils';

export const initialGeneralInfo: AgencyGeneralInfo = {
  heroTitle: "Elevate Your Brand with Premium Digital Solutions",
  heroSubtitle: "Axe's Era Enterprises is an award-winning digital agency specializing in high-performance web development, mobile apps, and brand design. We don't just build websites; we engineer digital growth for forward-thinking organizations.",
  aboutTitle: "Your Digital Transformation Partner",
  aboutParagraph1: "Founded by Gauhar Nadeem, Axe's Era Enterprises has grown into a leading digital agency with over 3+ years of experience. We've helped hundreds of businesses establish their digital presence and achieve their goals. Our team combines creativity with technical expertise to deliver exceptional results.",
  aboutParagraph2: "We believe in building long-term partnerships with our clients, understanding their unique challenges, and crafting tailored solutions that drive real business impact.",
  aboutImageUrl: "https://i.postimg.cc/64KnkhQJ/Picsart-26-08-08-06-41-12-297.jpg",
  stats: {
    years: 3,
    experts: 1,
    projects: 10,
    retention: 99
  },
  contactAddress: "D-26, Wahdat Colony, Multan, Punjab, 66000, Pakistan",
  mapLatitude: 30.2050672,
  mapLongitude: 71.4902707,
  contactPhone: "+92-315-7338694 / +92-339-0096853",
  contactEmail: "gauharaxe@outlook.com",
  whatsappNumber: "923157338694",
  urgentNotice: "NOTE: If you don't get our response back via e-mail sooner, tap the WhatsApp button for an immediate live response!",
  partnershipNotice: "We are currently expanding our strategic partner network. Check back soon for new enterprise announcements!",
  announcementEnabled: true,
  announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
  announcementSpeed: DEFAULT_ANNOUNCEMENT_SPEED,
  announcementLinkText: DEFAULT_ANNOUNCEMENT_LINK_TEXT,
  announcementLinkUrl: DEFAULT_ANNOUNCEMENT_LINK_URL,
  teamVideoEnabled: true,
  teamVideoUrl: DEFAULT_TEAM_VIDEO_URL,
  teamVideoEyebrow: DEFAULT_TEAM_VIDEO_EYEBROW,
  teamVideoTitle: DEFAULT_TEAM_VIDEO_TITLE,
  teamVideoDescription: DEFAULT_TEAM_VIDEO_DESCRIPTION,
  popupEnabled: true,
  ...getDefaultPopupFieldsForType(DEFAULT_POPUP_TYPE),
  popupImageUrl: '',
  popupFrequency: DEFAULT_POPUP_FREQUENCY,
  popupLayout: DEFAULT_POPUP_LAYOUT,
  popupDelayMs: DEFAULT_POPUP_DELAY_MS
};
