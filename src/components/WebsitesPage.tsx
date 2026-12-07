import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  ExternalLink,
  Globe2,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { Project } from '../types';
import {
  EditorialCta,
  EditorialEmpty,
  EditorialHero,
  EditorialImage,
  EditorialPage,
  EditorialSearch,
  EditorialSection,
  EditorialTopbar,
  openInApp
} from './editorial/Editorial';
import {
  buildCaseStudyHash,
  getProjectStatusLabel,
  getProjectTypeLabel,
  resolveProjectDetails,
  splitProjectsByOwnership
} from '../utils/projectUtils';

interface WebsitesPageProps {
  projects: Project[];
  onBackToHome: () => void;
  onSelectProject: (project: Project) => void;
  onContactClick: () => void;
}

export const WebsitesPage: React.FC<WebsitesPageProps> = ({
  projects,
  onBackToHome,
  onSelectProject,
  onContactClick
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const { clientWebsites: allClientWebsites, ourWebsites: allOurWebsites } = useMemo(
    () => splitProjectsByOwnership(projects),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((project) => {
      return (
        project.title.toLowerCase().includes(query) ||
        project.subtitle.toLowerCase().includes(query) ||
        (project.clientName && project.clientName.toLowerCase().includes(query)) ||
        (project.industry && project.industry.toLowerCase().includes(query)) ||
        (project.description && project.description.toLowerCase().includes(query)) ||
        (project.tags && project.tags.some((tag) => tag.toLowerCase().includes(query)))
      );
    });
  }, [projects, searchQuery]);

  const { clientWebsites, ourWebsites } = useMemo(
    () => splitProjectsByOwnership(filteredProjects),
    [filteredProjects]
  );

  const isSearching = searchQuery.trim().length > 0;

  const renderProjectCard = (project: Project) => {
    const details = resolveProjectDetails(project);
    const detailHref = buildCaseStudyHash(project);
    const hasLiveUrl = /^https?:\/\/.+/i.test((project.link || '').trim());
    return (
      <article key={project.id} className="editorial-card">
        <div className="editorial-media">
          <EditorialImage src={project.imageUrl} alt={project.title} />
          <span className="editorial-badge">{getProjectTypeLabel(details.projectType)}</span>
          <span className="editorial-badge right">{project.metric}</span>
        </div>
        <div className="editorial-card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', fontSize: '0.76rem', fontWeight: 700 }}>
            <span style={{ color: 'var(--text-light)' }}>{getProjectStatusLabel(details.status)}</span>
            {project.featured && (
              <>
                <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>•</span>
                <span style={{ color: 'var(--gold-ink)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                  <Award size={12} aria-hidden="true" /> Featured
                </span>
              </>
            )}
          </div>
          <h3>
            <a
              href={detailHref}
              onClick={(event) => openInApp(event, () => onSelectProject(project))}
            >
              {project.title}
            </a>
          </h3>
          <p className="editorial-muted" style={{ fontWeight: 600, color: 'var(--text-strong)' }}>
            {project.subtitle}
          </p>
          <p className="editorial-muted" style={{ fontSize: '0.84rem' }}>
            <Layers size={13} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: '5px', color: 'var(--gold-ink)' }} />
            {details.industry}
          </p>
          {project.description ? <p className="editorial-muted">{project.description}</p> : null}
          {details.tags.length > 0 ? (
            <div className="editorial-tags">
              {details.tags.map((tag) => (
                <span key={tag} className="editorial-tag">
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center', marginTop: 'auto', paddingTop: '0.35rem' }}>
            <a
              className="editorial-link"
              href={detailHref}
              onClick={(event) => openInApp(event, () => onSelectProject(project))}
            >
              {details.projectType === 'digital-product' ? 'Explore Product' : 'Read Case Study'}{' '}
              <ArrowRight size={15} aria-hidden="true" />
            </a>
            {hasLiveUrl && (
              <a
                className="editorial-link"
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--text-light)' }}
              >
                Live Site <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <EditorialPage page="websites">
      <EditorialTopbar
        crumb="Websites, Case Studies & Digital Products"
        onBack={onBackToHome}
        action={
          <a href="/contact" className="btn btn-primary editorial-top-action" onClick={(event) => openInApp(event, onContactClick)}>
            Discuss a Project <ArrowRight size={16} aria-hidden="true" />
          </a>
        }
      />

      <EditorialHero
        eyebrow="Proven Enterprise Deployments & Digital Products"
        title="Websites, Client Case Studies & Proprietary Digital Products"
        description="Explore both our bespoke client engagements and our flagship SaaS digital products. Select any deployment below to open its full case study—covering the business challenge, engineered architecture, key features, and measured ROI."
      >
        <div className="editorial-metrics">
          <div className="editorial-metric">
            <strong>{projects.length}</strong>
            <span>Live Showcase Builds</span>
            <small>Production websites & software suites</small>
          </div>
          <div className="editorial-metric">
            <strong>{allOurWebsites.length}</strong>
            <span>Our Websites</span>
            <small>In-house SaaS, CRM & marketplaces</small>
          </div>
          <div className="editorial-metric">
            <strong>{allClientWebsites.length}</strong>
            <span>Client Websites</span>
            <small>Custom architecture & CRO builds</small>
          </div>
          <div className="editorial-metric">
            <strong>95+</strong>
            <span>Lighthouse Benchmark</span>
            <small>Sub-second global CDN velocity</small>
          </div>
        </div>
      </EditorialHero>

      {/* Introducing Our Websites vs Client Websites */}
      <EditorialSection
        id="showcase-tracks"
        eyebrow="How We Build"
        title="Our Own Platforms & Client Websites"
        description="Browse our in-house proprietary websites and dedicated client deliveries in their own sections below."
      >
        <div className="case-detail-split-grid">
          <article className="editorial-card accent">
            <div className="editorial-card-body">
              <span className="editorial-icon">
                <Sparkles size={22} aria-hidden="true" />
              </span>
              <h3>Our Websites</h3>
              <p className="editorial-muted">
                Scalable SaaS dashboards, vertical CRM operating systems, and multi-vendor software marketplaces built and operated by Axe's Era Enterprises—ready for white-label licensing or custom enterprise onboarding.
              </p>
              <a
                href="#our-websites"
                className="editorial-link"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById('our-websites')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                View Our Websites ({allOurWebsites.length}) <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </article>

          <article className="editorial-card accent">
            <div className="editorial-card-body">
              <span className="editorial-icon">
                <Briefcase size={22} aria-hidden="true" />
              </span>
              <h3>Client Websites</h3>
              <p className="editorial-muted">
                Bespoke commerce storefronts, Shopify Liquid implementations, and high-converting web systems engineered for measurable client revenue lift. Each case study explains the bottleneck, solution architecture, and deliverables.
              </p>
              <a
                href="#client-websites"
                className="editorial-link"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById('client-websites')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                View Client Websites ({allClientWebsites.length}) <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>
      </EditorialSection>

      <div className="editorial-toolbar">
        <div className="editorial-wrap editorial-toolbar-stack">
          <EditorialSearch
            id="websites-search"
            label="Search websites"
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by title, industry, client, tech stack, or outcome..."
          />
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <EditorialSection id="websites-grid">
          <EditorialEmpty
            title="No websites found"
            description="Try adjusting your search criteria to browse all client websites and our own platforms."
            action={
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSearchQuery('')}
              >
                Clear Search
              </button>
            }
          />
        </EditorialSection>
      ) : (
        <div id="websites-grid">
          {(!isSearching || ourWebsites.length > 0) && (
            <EditorialSection
              id="our-websites"
              eyebrow="Axe's Era Flagship Platforms"
              title="Our Websites"
              description="In-house websites, SaaS dashboards, CRMs, and proprietary digital products built and operated by Axe's Era Enterprises."
            >
              <p className="editorial-countline" aria-live="polite">
                <span>
                  Showing <strong>{ourWebsites.length}</strong> of our {ourWebsites.length === 1 ? 'website' : 'websites'}
                </span>
                <span className="editorial-chip">
                  <Sparkles size={14} aria-hidden="true" /> Click any title for Product Specs
                </span>
              </p>
              {ourWebsites.length === 0 ? (
                <EditorialEmpty
                  title="No in-house websites published yet"
                  description="Our proprietary platforms and digital products will appear here as soon as they are added."
                />
              ) : (
                <div className="editorial-grid" style={{ ['--card-min' as string]: '300px' }}>
                  {ourWebsites.map(renderProjectCard)}
                </div>
              )}
            </EditorialSection>
          )}

          {(!isSearching || clientWebsites.length > 0) && (
            <EditorialSection
              id="client-websites"
              eyebrow="Client Engagements"
              title="Client Websites"
              description="Custom storefronts, corporate websites, and conversion-focused web platforms engineered for our clients."
            >
              <p className="editorial-countline" aria-live="polite">
                <span>
                  Showing <strong>{clientWebsites.length}</strong> client {clientWebsites.length === 1 ? 'website' : 'websites'}
                </span>
                <span className="editorial-chip">
                  <Globe2 size={14} aria-hidden="true" /> Click any title for full Case Study
                </span>
              </p>
              {clientWebsites.length === 0 ? (
                <EditorialEmpty
                  title="No client websites published yet"
                  description="New client case studies will appear here as soon as they are added."
                />
              ) : (
                <div className="editorial-grid" style={{ ['--card-min' as string]: '300px' }}>
                  {clientWebsites.map(renderProjectCard)}
                </div>
              )}
            </EditorialSection>
          )}
        </div>
      )}

      <EditorialSection
        id="website-standards"
        eyebrow="Enterprise Quality Assurance"
        title="Every Platform Engineered For Success"
        description="We uphold strict architectural criteria across every web deployment we deliver."
      >
        <div className="editorial-grid">
          <article className="editorial-card accent">
            <div className="editorial-card-body">
              <Code2 size={22} aria-hidden="true" color="var(--primary-color)" />
              <h3>Clean TypeScript Codebase</h3>
              <p className="editorial-muted">
                Zero arbitrary dependencies, strict typing, automated tests, and modular architecture.
              </p>
            </div>
          </article>
          <article className="editorial-card accent">
            <div className="editorial-card-body">
              <TrendingUp size={22} aria-hidden="true" color="#34d399" />
              <h3>Sub-Second Global Edge</h3>
              <p className="editorial-muted">
                Deployed across Cloudflare Edge & Vercel networks for instant global TTFB.
              </p>
            </div>
          </article>
          <article className="editorial-card accent">
            <div className="editorial-card-body">
              <ShieldCheck size={22} aria-hidden="true" color="var(--primary-color)" />
              <h3>30-Day Post-Launch Warranty</h3>
              <p className="editorial-muted">
                Dedicated hypercare with bug remediation, performance monitoring, and DNS handoff.
              </p>
            </div>
          </article>
        </div>
      </EditorialSection>

      <EditorialCta
        title="Ready to Build Your Next Digital Flagship?"
        description="Whether you need a high-converting e-commerce web store, a multi-tenant SaaS dashboard, or a bespoke corporate portal, we deliver with speed and technical excellence."
      >
        <a href="/contact" className="btn btn-primary" onClick={(event) => openInApp(event, onContactClick)}>
          Request Architecture Consultation
        </a>
        <a href="/" className="btn btn-outline" onClick={(event) => openInApp(event, onBackToHome)}>
          Explore Homepage
        </a>
      </EditorialCta>
    </EditorialPage>
  );
};
