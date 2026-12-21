import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { TrustSignals } from './components/TrustSignals';
import { About } from './components/About';
import { ServicesGrid } from './components/ServicesGrid';
import { CaseStudies } from './components/CaseStudies';
import { HomeBlogsPreview } from './components/HomeBlogsPreview';
import { TeamSection } from './components/TeamSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { AddReviewSection } from './components/AddReviewSection';
import { PartnershipSection } from './components/PartnershipSection';
import { ContactSection } from './components/ContactSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { WhatsAppButton } from './components/WhatsAppButton';
import { NotificationToast, NotificationState } from './components/NotificationToast';
import { BlogHub } from './components/BlogHub';
import { BlogArticleDetail } from './components/BlogArticleDetail';
import { ServiceDetailView } from './components/ServiceDetailView';
import { ServicesPage } from './components/ServicesPage';
import { AboutPage } from './components/AboutPage';
import { WebsitesPage } from './components/WebsitesPage';
import { TeamPage } from './components/TeamPage';
import { TestimonialsPage } from './components/TestimonialsPage';
import { PartnershipPage } from './components/PartnershipPage';
import { ContactPage } from './components/ContactPage';
import { LocationPage } from './components/LocationPage';
import { FaqPage } from './components/FaqPage';
import { PoliciesView } from './components/PoliciesView';
import { HomePoliciesBlock } from './components/HomePoliciesBlock';
import { CaseStudyDetailView } from './components/CaseStudyDetailView';
import { NotFound } from './components/NotFound';
import { PageView, BlogPost, ServiceItem, PolicyType, Project } from './types';
import { useAdminData } from './hooks/useAdminData';
import { useScrollReveal } from './hooks/useScrollReveal';
import { AppRoute, isAdminLocation, resolveRoute, withBasePath } from './routing';
import { AdminGate, clearAdminSession } from './components/AdminGate';
import { isAdminSessionActive } from './utils/adminAuth';
import {
  applyPrivateMeta,
  applyPublicMeta,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  metaForBlog,
  metaForPage,
  metaForProject
} from './pageMeta';
import {
  buildCaseStudyHash,
  findProjectByRouteId,
  getProjectTypeLabel,
  resolveProjectType
} from './utils/projectUtils';
import { Preloader } from './components/Preloader';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import { shouldTrackSpaPageView, trackMetaPixelPageView } from './utils/metaPixel';
import { parseAnnouncementItems } from './utils/announcementUtils';
import { PopupAnnouncement } from './components/PopupAnnouncement';
import {
  POPUP_DAY_STORAGE_KEY,
  POPUP_SESSION_STORAGE_KEY,
  resolvePopupAnnouncementConfig,
  shouldShowPopupForVisit
} from './utils/popupAnnouncementUtils';

const AdminPanel = lazy(() =>
  import('./components/AdminPanel/SideAdminPanel').then((mod) => ({ default: mod.SideAdminPanel }))
);

function pageFromRoute(route: AppRoute): PageView {
  switch (route.page) {
    case 'about':
    case 'services':
    case 'websites':
    case 'team':
    case 'testimonials':
    case 'partnership':
    case 'contact':
    case 'location':
    case 'faq':
    case 'policies':
      return route.page;
    case 'service-detail':
      return 'service-detail';
    case 'case-study-detail':
      return 'case-study-detail';
    case 'blog-hub':
      return 'blogs';
    case 'blog-detail':
      return 'blog-detail';
    case 'not-found':
      return 'not-found';
    default:
      return 'home';
  }
}

function pushUrl(url: string) {
  const targetUrl = withBasePath(url);
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== targetUrl) {
    window.history.pushState(null, '', targetUrl);
  }
}

const AppContent: React.FC = () => {
  const [notification, setNotification] = useState<NotificationState | null>(null);
  const showNotification = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    setNotification({
      id: Date.now().toString(),
      message,
      type
    });
  }, []);

  const {
    data,
    syncStatus,
    publishAllToCloud,
    updateGeneralInfo,
    addService,
    updateService,
    deleteService,
    addProject,
    updateProject,
    deleteProject,
    reorderProjects,
    addBlog,
    updateBlog,
    deleteBlog,
    importBuiltinBlogs,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    addTestimonial,
    updateTestimonial,
    deleteTestimonial,
    updatePartnership,
    addPartnership,
    deletePartnership,
    addPartnerLogo,
    updatePartnerLogo,
    deletePartnerLogo,
    addFaq,
    updateFaq,
    deleteFaq,
    resetToDefaults,
    exportDataJson,
    importDataJson
  } = useAdminData((errorMessage) => {
    showNotification(errorMessage, 'error');
  });

  const {
    translateGeneralInfo,
    translateServices,
    translateProjects,
    translateFaqs
  } = useLanguage();

  const activeGeneralInfo = useMemo(() => translateGeneralInfo(data.generalInfo), [translateGeneralInfo, data.generalInfo]);
  const activeServices = useMemo(() => translateServices(data.services), [translateServices, data.services]);
  const activeProjects = useMemo(() => translateProjects(data.projects), [translateProjects, data.projects]);
  const activeFaqs = useMemo(() => translateFaqs(data.faqs), [translateFaqs, data.faqs]);

  const dataRef = useRef(data);
  dataRef.current = data;

  const [adminGate, setAdminGate] = useState<'off' | 'gate' | 'open'>(() =>
    isAdminLocation(window.location.pathname, window.location.hash) ? 'gate' : 'off'
  );
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<PageView>(() => {
    const route = resolveRoute(window.location.pathname, window.location.hash);
    if (route.page === 'blog-detail' && !data.blogs.some((blog) => blog.slug === route.slug)) {
      return 'blogs';
    }
    if (route.page === 'service-detail' && !data.services.some((service) => service.id === route.serviceId)) {
      return 'home';
    }
    if (route.page === 'case-study-detail' && !findProjectByRouteId(data.projects, route.projectId)) {
      return 'websites';
    }
    return pageFromRoute(route);
  });
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(() => {
    const route = resolveRoute(window.location.pathname, window.location.hash);
    if (route.page !== 'blog-detail') return null;
    return data.blogs.find((blog) => blog.slug === route.slug) ?? null;
  });
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(() => {
    const route = resolveRoute(window.location.pathname, window.location.hash);
    if (route.page !== 'service-detail') return null;
    return data.services.find((service) => service.id === route.serviceId) ?? null;
  });
  const [selectedProject, setSelectedProject] = useState<Project | null>(() => {
    const route = resolveRoute(window.location.pathname, window.location.hash);
    if (route.page !== 'case-study-detail') return null;
    return findProjectByRouteId(data.projects, route.projectId) ?? null;
  });
  const [selectedPolicy, setSelectedPolicy] = useState<PolicyType>(() => {
    const route = resolveRoute(window.location.pathname, window.location.hash);
    return route.page === 'policies' ? route.policy : 'legal-notice';
  });
  const [pendingSection, setPendingSection] = useState<string | null>(() => {
    const route = resolveRoute(window.location.pathname, window.location.hash);
    if (route.page === 'home') return route.section && route.section !== 'home' ? route.section : null;
    if (route.page === 'service-detail' && !data.services.some((service) => service.id === route.serviceId)) {
      return 'services';
    }
    return null;
  });
  const [preloaderPhase, setPreloaderPhase] = useState<'on' | 'out' | 'off'>('on');
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const lastOpenedPopupPageKeyRef = useRef<string | null>(null);

  // Keep selectedBlog, selectedService, and selectedProject synchronized when live data updates from Firestore
  useEffect(() => {
    if (selectedBlog) {
      const refreshed = data.blogs.find((b) => b.id === selectedBlog.id || b.slug === selectedBlog.slug);
      if (refreshed && refreshed !== selectedBlog) {
        setSelectedBlog(refreshed);
      }
    }
  }, [data.blogs, selectedBlog]);

  useEffect(() => {
    if (selectedService) {
      const refreshed = data.services.find((s) => s.id === selectedService.id);
      if (refreshed && refreshed !== selectedService) {
        setSelectedService(refreshed);
      }
    }
  }, [data.services, selectedService]);

  useEffect(() => {
    if (selectedProject) {
      const refreshed = findProjectByRouteId(
        data.projects,
        selectedProject.slug || selectedProject.id
      ) || data.projects.find((p) => p.id === selectedProject.id);
      if (refreshed && refreshed !== selectedProject) {
        setSelectedProject(refreshed);
      }
    }
  }, [data.projects, selectedProject]);

  const applyLocation = useCallback(() => {
    if (isAdminLocation(window.location.pathname, window.location.hash)) {
      setAdminGate((current) => (current === 'open' || isAdminSessionActive() ? 'open' : 'gate'));
      setIsAdminOpen((current) => current || isAdminSessionActive());
      setCurrentPage('home');
      return;
    }
    setAdminGate('off');
    setIsAdminOpen(false);

    const route = resolveRoute(window.location.pathname, window.location.hash);
    const { services, blogs, projects } = dataRef.current;

    if (route.page === 'not-found') {
      setCurrentPage('not-found');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'services') {
      setCurrentPage('services');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'policies') {
      setSelectedPolicy(route.policy);
      setCurrentPage('policies');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'service-detail') {
      const service = services.find((item) => item.id === route.serviceId);
      if (!service) {
        setCurrentPage('home');
        setPendingSection('services');
        return;
      }
      setSelectedService(service);
      setCurrentPage('service-detail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'case-study-detail') {
      const matchedProject = findProjectByRouteId(projects, route.projectId);
      if (!matchedProject) {
        setCurrentPage('websites');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setSelectedProject(matchedProject);
      setCurrentPage('case-study-detail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'blog-hub') {
      setCurrentPage('blogs');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'blog-detail') {
      const blog = blogs.find((item) => item.slug === route.slug);
      if (!blog) {
        setCurrentPage('blogs');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setSelectedBlog(blog);
      setCurrentPage('blog-detail');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'admin') {
      setAdminGate((current) => (current === 'open' || isAdminSessionActive() ? 'open' : 'gate'));
      setIsAdminOpen((current) => current || isAdminSessionActive());
      setCurrentPage('home');
      return;
    }

    if (
      route.page === 'about' ||
      route.page === 'websites' ||
      route.page === 'team' ||
      route.page === 'testimonials' ||
      route.page === 'partnership' ||
      route.page === 'contact' ||
      route.page === 'location' ||
      route.page === 'faq'
    ) {
      setCurrentPage(route.page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (route.page === 'home') {
      setCurrentPage('home');
      setPendingSection(route.section && route.section !== 'home' ? route.section : null);
      if (!route.section || route.section === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, []);

  useEffect(() => {
    window.addEventListener('popstate', applyLocation);
    window.addEventListener('hashchange', applyLocation);
    return () => {
      window.removeEventListener('popstate', applyLocation);
      window.removeEventListener('hashchange', applyLocation);
    };
  }, [applyLocation]);

  useEffect(() => {
    if (currentPage !== 'home' || !pendingSection) return;
    const sectionId = pendingSection;
    const timer = window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      setPendingSection(null);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [currentPage, pendingSection]);

  useEffect(() => {
    if (adminGate !== 'off' || isAdminLocation(window.location.pathname, window.location.hash)) {
      applyPrivateMeta('admin');
      return;
    }
    if (currentPage === 'not-found') {
      applyPrivateMeta('not-found');
      return;
    }
    if (currentPage === 'case-study-detail' && selectedProject) {
      applyPublicMeta(
        metaForProject(
          selectedProject.title,
          selectedProject.overview || selectedProject.description || selectedProject.subtitle,
          getProjectTypeLabel(resolveProjectType(selectedProject))
        )
      );
      return;
    }
    if (currentPage === 'blog-detail' && selectedBlog) {
      applyPublicMeta(
        metaForBlog(selectedBlog.title, selectedBlog.metaDescription, selectedBlog.summary)
      );
      return;
    }
    applyPublicMeta(
      metaForPage(currentPage) ?? {
        title: DEFAULT_TITLE,
        description: DEFAULT_DESCRIPTION,
        path: '/'
      }
    );
  }, [currentPage, adminGate, selectedProject, selectedBlog]);

  const pageOpenKey = `${currentPage}|${selectedBlog?.slug ?? ''}|${selectedService?.id ?? ''}|${selectedProject?.id ?? ''}|${currentPage === 'policies' ? selectedPolicy : ''}`;
  const lastTrackedPageKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const previousPageKey = lastTrackedPageKeyRef.current;
    lastTrackedPageKeyRef.current = pageOpenKey;
    if (
      shouldTrackSpaPageView({
        previousPageKey,
        currentPageKey: pageOpenKey,
        adminGate,
        currentPage
      })
    ) {
      trackMetaPixelPageView();
    }
  }, [pageOpenKey, adminGate, currentPage]);

  const preloaderHoldMs = 1100;

  useEffect(() => {
    if (adminGate !== 'off') {
      setPreloaderPhase('off');
      document.body.style.overflow = '';
      return;
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hold = reduceMotion ? 280 : preloaderHoldMs;
    const fade = reduceMotion ? 0 : 360;
    setPreloaderPhase('on');
    document.body.style.overflow = 'hidden';
    const holdTimer = window.setTimeout(() => setPreloaderPhase('out'), hold);
    const doneTimer = window.setTimeout(() => {
      setPreloaderPhase('off');
      document.body.style.overflow = '';
    }, hold + fade);
    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = '';
    };
  }, [pageOpenKey, adminGate]);

  const handleAdminSuccess = useCallback(() => {
    setAdminGate('open');
    setIsAdminOpen(true);
  }, []);

  const handleSetCurrentPage = (page: PageView) => {
    if (page === 'home') {
      pushUrl('/');
      setPendingSection(null);
      setCurrentPage('home');
      return;
    }
    if (page === 'blogs') {
      pushUrl('/#blog-hub');
      setCurrentPage('blogs');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'policies') {
      pushUrl(`/policies#${selectedPolicy}`);
      setCurrentPage('policies');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const sectionPaths: Partial<Record<PageView, string>> = {
      about: '/about',
      services: '/services',
      websites: '/websites',
      team: '/team',
      testimonials: '/testimonials',
      partnership: '/partnership',
      contact: '/contact',
      location: '/location',
      faq: '/faq'
    };
    const path = sectionPaths[page];
    if (path) {
      pushUrl(path);
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentPage(page);
  };

  const handleAdminClose = () => {
    setIsAdminOpen(false);
    setAdminGate('off');
    if (isAdminLocation(window.location.pathname, window.location.hash)) {
      pushUrl('/');
      setCurrentPage('home');
    }
  };

  const handleAdminLogout = () => {
    void clearAdminSession().finally(() => {
      setIsAdminOpen(false);
      setAdminGate('off');
      if (isAdminLocation(window.location.pathname, window.location.hash)) {
        pushUrl('/');
        setCurrentPage('home');
      }
    });
  };

  useScrollReveal(
    `${currentPage}:${selectedProject?.id || ''}:${selectedService?.id || ''}:${selectedBlog?.id || ''}:${preloaderPhase === 'off' ? 'ready' : 'loading'}`,
    adminGate === 'off'
  );

  const handleNavigateSection = (sectionId: string) => {
    const url = !sectionId || sectionId === 'home' ? '/' : `/#${sectionId}`;
    pushUrl(url);
    if (currentPage !== 'home') {
      setCurrentPage('home');
      setPendingSection(sectionId && sectionId !== 'home' ? sectionId : null);
      return;
    }
    if (sectionId && sectionId !== 'home') {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectService = (service: ServiceItem) => {
    setSelectedService(service);
    setCurrentPage('service-detail');
    pushUrl(`/#service-${service.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenServicesPage = () => {
    setCurrentPage('services');
    pushUrl('/services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenServiceBySlug = (slug: string) => {
    const service =
      data.services.find((item) => item.id === slug || item.slug === slug) || data.services[0];
    if (service) handleSelectService(service);
  };

  const handleSelectBlog = (blog: BlogPost) => {
    setSelectedBlog(blog);
    setCurrentPage('blog-detail');
    pushUrl(`/#blog-${blog.slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBlogHub = () => {
    setCurrentPage('blogs');
    pushUrl('/#blog-hub');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPolicy = (policyType: PolicyType) => {
    setSelectedPolicy(policyType);
    setCurrentPage('policies');
    pushUrl(`/policies#${policyType}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProject = (project: Project) => {
    setSelectedProject(project);
    setCurrentPage('case-study-detail');
    pushUrl(buildCaseStudyHash(project));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeSelectedProject = useMemo(() => {
    if (!selectedProject) return null;
    return activeProjects.find((p) => p.id === selectedProject.id) ?? selectedProject;
  }, [activeProjects, selectedProject]);

  const handleBackToHome = () => {
    pushUrl('/');
    setPendingSection(null);
    setCurrentPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasAnnouncementBar = useMemo(
    () =>
      activeGeneralInfo.announcementEnabled !== false &&
      parseAnnouncementItems(activeGeneralInfo.announcementText).length > 0,
    [activeGeneralInfo.announcementEnabled, activeGeneralInfo.announcementText]
  );

  const popupConfig = useMemo(
    () => resolvePopupAnnouncementConfig(activeGeneralInfo),
    [activeGeneralInfo]
  );

  useEffect(() => {
    setIsPopupOpen(false);
    lastOpenedPopupPageKeyRef.current = null;
  }, [pageOpenKey]);

  useEffect(() => {
    if (isAdminOpen || adminGate !== 'off') {
      setIsPopupOpen(false);
      lastOpenedPopupPageKeyRef.current = null;
      return;
    }

    if (!popupConfig.enabled || !popupConfig.hasContent) {
      setIsPopupOpen(false);
      return;
    }

    if (preloaderPhase !== 'off') {
      setIsPopupOpen(false);
      return;
    }

    if (lastOpenedPopupPageKeyRef.current === pageOpenKey) {
      return;
    }

    let sessionSeen = false;
    let lastSeenDayMs: number | null = null;
    try {
      sessionSeen = window.sessionStorage.getItem(POPUP_SESSION_STORAGE_KEY) === '1';
      const rawDay = window.localStorage.getItem(POPUP_DAY_STORAGE_KEY);
      const parsedDay = rawDay ? Number(rawDay) : NaN;
      lastSeenDayMs = Number.isFinite(parsedDay) ? parsedDay : null;
    } catch {
      // Ignore storage access errors in restricted browsers.
    }

    const canShow = shouldShowPopupForVisit({
      enabled: popupConfig.enabled,
      hasContent: popupConfig.hasContent,
      frequency: popupConfig.frequency,
      isAdminOpen,
      adminGate,
      sessionSeen,
      lastSeenDayMs
    });

    if (!canShow) {
      setIsPopupOpen(false);
      lastOpenedPopupPageKeyRef.current = pageOpenKey;
      return;
    }

    const timer = window.setTimeout(() => {
      lastOpenedPopupPageKeyRef.current = pageOpenKey;
      try {
        if (popupConfig.frequency === 'once_per_session') {
          window.sessionStorage.setItem(POPUP_SESSION_STORAGE_KEY, '1');
        } else if (popupConfig.frequency === 'once_per_day') {
          window.localStorage.setItem(POPUP_DAY_STORAGE_KEY, String(Date.now()));
        }
      } catch {
        // Ignore storage write errors.
      }
      setIsPopupOpen(true);
    }, popupConfig.delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    pageOpenKey,
    preloaderPhase,
    isAdminOpen,
    adminGate,
    popupConfig.enabled,
    popupConfig.hasContent,
    popupConfig.frequency,
    popupConfig.delayMs
  ]);

  const handleNavigateAnnouncementLink = useCallback(
    (url: string) => {
      const trimmed = url.trim();
      if (!trimmed) return;
      if (trimmed.startsWith('#')) {
        handleNavigateSection(trimmed.slice(1));
        return;
      }
      const matched = resolveRoute(trimmed, '');
      if (matched.page === 'home') {
        handleNavigateSection(matched.section || 'home');
        return;
      }
      if (matched.page !== 'not-found') {
        const mappedPage = pageFromRoute(matched);
        if (mappedPage === 'services') {
          handleOpenServicesPage();
          return;
        }
        if (mappedPage === 'blogs') {
          handleOpenBlogHub();
          return;
        }
        handleSetCurrentPage(mappedPage);
        return;
      }
      pushUrl(trimmed);
      applyLocation();
    },
    [applyLocation]
  );

  if (adminGate === 'gate') {
    return <AdminGate onSuccess={handleAdminSuccess} />;
  }

  return (
    <>
    <div
      className={`app-container${hasAnnouncementBar ? ' has-announcement' : ''}`}
      aria-hidden={preloaderPhase !== 'off'}
    >
      <Navbar
        currentPage={currentPage}
        setCurrentPage={handleSetCurrentPage}
        onOpenServicesPage={handleOpenServicesPage}
        onOpenPage={handleSetCurrentPage}
        announcementEnabled={activeGeneralInfo.announcementEnabled}
        announcementText={activeGeneralInfo.announcementText}
        announcementSpeed={activeGeneralInfo.announcementSpeed}
        announcementLinkText={activeGeneralInfo.announcementLinkText}
        announcementLinkUrl={activeGeneralInfo.announcementLinkUrl}
        onNavigateAnnouncementLink={handleNavigateAnnouncementLink}
      />

      {currentPage === 'home' && (
        <main>
          <Hero
            title={activeGeneralInfo.heroTitle}
            subtitle={activeGeneralInfo.heroSubtitle}
            onStartProject={() => handleSetCurrentPage('contact')}
            onExploreCaseStudies={() => handleSetCurrentPage('websites')}
          />
          <TrustSignals />
          <About
            title={activeGeneralInfo.aboutTitle}
            paragraph1={activeGeneralInfo.aboutParagraph1}
            paragraph2={activeGeneralInfo.aboutParagraph2}
            imageUrl={activeGeneralInfo.aboutImageUrl}
            stats={activeGeneralInfo.stats}
            onOpenAboutPage={() => handleSetCurrentPage('about')}
          />
          <ServicesGrid
            services={activeServices}
            onSelectService={handleSelectService}
            onContactClick={() => handleSetCurrentPage('contact')}
            onOpenServicesPage={handleOpenServicesPage}
          />
          <CaseStudies
            projects={activeProjects}
            onSelectProject={handleSelectProject}
            onOpenWebsitesPage={() => handleSetCurrentPage('websites')}
          />
          <HomeBlogsPreview
            blogs={data.blogs}
            onOpenBlogHub={handleOpenBlogHub}
            onOpenArticle={handleSelectBlog}
          />
          <TeamSection
            team={data.team}
            onOpenTeamPage={(memberId) => {
              handleSetCurrentPage('team');
              if (memberId && memberId !== data.team[0]?.id) {
                setTimeout(() => {
                  document.getElementById(`member-${memberId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 80);
              }
            }}
          />
          <AddReviewSection
            variant="home"
            servicesList={activeServices}
            onShowNotification={showNotification}
          />
          <TestimonialsSection
            testimonials={data.testimonials}
            onOpenTestimonialsPage={() => handleSetCurrentPage('testimonials')}
          />
          <PartnershipSection
            partnerships={data.partnerships}
            partnerLogos={data.partnerLogos}
            notice={activeGeneralInfo.partnershipNotice}
            onOpenPartnershipPage={() => handleSetCurrentPage('partnership')}
          />
          <ContactSection
            address={activeGeneralInfo.contactAddress}
            phone={activeGeneralInfo.contactPhone}
            email={activeGeneralInfo.contactEmail}
            urgentNotice={activeGeneralInfo.urgentNotice}
            servicesList={activeServices}
            onShowNotification={showNotification}
          />
          <HomePoliciesBlock onOpenPolicy={handleOpenPolicy} />
          <FaqSection
            faqs={activeFaqs}
            onOpenFaqPage={() => handleSetCurrentPage('faq')}
          />
        </main>
      )}

      {currentPage === 'services' && (
        <ServicesPage
          services={activeServices}
          onBackToHome={handleBackToHome}
          onSelectService={handleSelectService}
          onContactClick={() => {
            handleSetCurrentPage('contact');
          }}
        />
      )}

      {currentPage === 'about' && (
        <AboutPage
          generalInfo={activeGeneralInfo}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'websites' && (
        <WebsitesPage
          projects={activeProjects}
          onBackToHome={handleBackToHome}
          onSelectProject={handleSelectProject}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'case-study-detail' && activeSelectedProject && (
        <CaseStudyDetailView
          project={activeSelectedProject}
          allProjects={activeProjects}
          onBackToWebsites={() => handleSetCurrentPage('websites')}
          onSelectProject={handleSelectProject}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'team' && (
        <TeamPage
          team={data.team}
          generalInfo={data.generalInfo}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'testimonials' && (
        <TestimonialsPage
          testimonials={data.testimonials}
          servicesList={activeServices}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
          onShowNotification={showNotification}
        />
      )}

      {currentPage === 'partnership' && (
        <PartnershipPage
          partnerships={data.partnerships}
          partnerLogos={data.partnerLogos}
          notice={activeGeneralInfo.partnershipNotice}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'contact' && (
        <ContactPage
          address={activeGeneralInfo.contactAddress}
          phone={activeGeneralInfo.contactPhone}
          email={activeGeneralInfo.contactEmail}
          whatsappNumber={activeGeneralInfo.whatsappNumber}
          urgentNotice={activeGeneralInfo.urgentNotice}
          servicesList={activeServices}
          onShowNotification={showNotification}
          onBackToHome={handleBackToHome}
          onOpenLocation={() => handleSetCurrentPage('location')}
        />
      )}

      {currentPage === 'location' && (
        <LocationPage
          address={activeGeneralInfo.contactAddress}
          phone={activeGeneralInfo.contactPhone}
          email={activeGeneralInfo.contactEmail}
          mapLatitude={activeGeneralInfo.mapLatitude}
          mapLongitude={activeGeneralInfo.mapLongitude}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'faq' && (
        <FaqPage
          faqs={activeFaqs}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'blogs' && (
        <BlogHub
          blogs={data.blogs}
          onBackToHome={handleBackToHome}
          onSelectArticle={handleSelectBlog}
        />
      )}

      {currentPage === 'blog-detail' && selectedBlog && (
        <BlogArticleDetail
          blog={selectedBlog}
          onBackToBlogs={handleOpenBlogHub}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'service-detail' && selectedService && (
        <ServiceDetailView
          service={selectedService}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
        />
      )}

      {currentPage === 'policies' && (
        <PoliciesView
          initialPolicy={selectedPolicy}
          onBackToHome={handleBackToHome}
          onContactClick={() => handleSetCurrentPage('contact')}
          onPolicyChange={(policy) => setSelectedPolicy(policy)}
        />
      )}

      {currentPage === 'not-found' && (
        <NotFound onHome={handleBackToHome} onContact={() => handleSetCurrentPage('contact')} />
      )}

      <Footer
        onNavigateSection={handleNavigateSection}
        onOpenBlogs={handleOpenBlogHub}
        onOpenService={handleOpenServiceBySlug}
        onOpenPolicy={handleOpenPolicy}
        onOpenServicesPage={handleOpenServicesPage}
        onOpenPage={handleSetCurrentPage}
      />

      <WhatsAppButton whatsappNumber={data.generalInfo.whatsappNumber} />

      <NotificationToast
        notification={notification}
        onClose={() => setNotification(null)}
      />

      <PopupAnnouncement
        config={popupConfig}
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        onNavigateLink={handleNavigateAnnouncementLink}
      />

      {isAdminOpen && (
        <Suspense fallback={null}>
          <AdminPanel
            isOpen={isAdminOpen}
            onClose={handleAdminClose}
            onLogout={handleAdminLogout}
            data={data}
            syncStatus={syncStatus}
            onUpdateGeneral={updateGeneralInfo}
            onAddService={addService}
            onUpdateService={updateService}
            onDeleteService={deleteService}
            onAddProject={addProject}
            onUpdateProject={updateProject}
            onDeleteProject={deleteProject}
            onReorderProjects={reorderProjects}
            onPreviewProject={(project) => {
              handleAdminClose();
              handleSelectProject(project);
            }}
            onAddBlog={addBlog}
            onUpdateBlog={updateBlog}
            onDeleteBlog={deleteBlog}
            onImportBuiltinBlogs={importBuiltinBlogs}
            onAddTeamMember={addTeamMember}
            onUpdateTeamMember={updateTeamMember}
            onDeleteTeamMember={deleteTeamMember}
            onAddTestimonial={addTestimonial}
            onUpdateTestimonial={updateTestimonial}
            onDeleteTestimonial={deleteTestimonial}
            onUpdatePartnership={updatePartnership}
            onAddPartnership={addPartnership}
            onDeletePartnership={deletePartnership}
            onAddPartnerLogo={addPartnerLogo}
            onUpdatePartnerLogo={updatePartnerLogo}
            onDeletePartnerLogo={deletePartnerLogo}
            onAddFaq={addFaq}
            onUpdateFaq={updateFaq}
            onDeleteFaq={deleteFaq}
            onResetDefaults={resetToDefaults}
            onExportJson={exportDataJson}
            onImportJson={importDataJson}
            onPublishAll={publishAllToCloud}
            onShowToast={showNotification}
          />
        </Suspense>
      )}
    </div>
    <Preloader phase={preloaderPhase} durationMs={preloaderHoldMs} />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
