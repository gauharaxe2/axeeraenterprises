import React from 'react';
import { ArrowRight, Award, CheckCircle2 } from 'lucide-react';
import { TeamMemberData, AgencyGeneralInfo } from '../types';
import { collectTeamSocialLinks } from '../utils/teamSocials';
import {
  DEFAULT_FOUNDER_SKILLS,
  isFounderMember,
  resolveMemberBiography,
  resolveMemberSkills
} from '../utils/teamProfile';
import { getYouTubeEmbedUrl, resolveTeamVideoConfig } from '../utils/youtubeUtils';
import { SocialPlatformIcon } from './SocialPlatformIcon';
import {
  EditorialCta,
  EditorialHero,
  EditorialImage,
  EditorialPage,
  EditorialSection,
  EditorialTopbar,
  openInApp
} from './editorial/Editorial';

interface TeamPageProps {
  team: TeamMemberData[];
  generalInfo?: AgencyGeneralInfo;
  onBackToHome: () => void;
  onContactClick: () => void;
}

const fallbackFounder: TeamMemberData = {
  id: 'gauhar-nadeem',
  name: 'Gauhar Nadeem',
  title: 'CEO & Founder',
  bio: "Visionary leadership driving digital excellence. Gauhar Axe founded Axe's Era Enterprises with a focus on crafting conversion-engineered web platforms, cutting-edge mobile apps, and iconic visual identities.",
  skills: [...DEFAULT_FOUNDER_SKILLS],
  imageUrl: 'https://i.postimg.cc/PqjZ6d8q/Picsart-26-08-08-06-40-52-321.jpg',
  socials: {
    linkedin: 'https://www.linkedin.com/in/gauharaxe/',
    linkedinCompany: '',
    twitter: 'https://twitter.com/gauharaxe',
    upwork: 'https://www.upwork.com/freelancers/~0131edfc6b7fb25125',
    youtube: 'https://www.youtube.com/@gauharaxe',
    facebook: 'https://www.facebook.com/gauharaxe',
    instagram: 'https://www.instagram.com/gauharaxe',
    instagramCompany: ''
  }
};

const disciplines = [
  {
    title: 'Full-Stack Architecture & Cloud',
    skills: ['Next.js 15 & React 19', 'TypeScript Strict Mode', 'PostgreSQL & Firestore', 'Cloudflare Edge CDN']
  },
  {
    title: 'UI/UX & Brand Identity Systems',
    skills: ['Figma Design Systems', 'Design Tokens & Scalable Grids', 'Vector Typography', 'Conversion Rate Optimization']
  },
  {
    title: 'Performance Marketing & SEO',
    skills: ['Technical Core Web Vitals', 'Intent-Driven Search Strategy', 'Full-Funnel Analytics', 'Attribution Modeling']
  },
  {
    title: 'Mobile & Headless Applications',
    skills: ['Progressive Web Apps (PWA)', 'Headless Shopify (Liquid/Storefront API)', 'REST & GraphQL APIs', 'Stripe Billing']
  }
];



export const TeamPage: React.FC<TeamPageProps> = ({ team, generalInfo, onBackToHome, onContactClick }) => {
  const members = team.length > 0 ? team : [fallbackFounder];
  const [founder, ...others] = members;
  const teamVideo = resolveTeamVideoConfig(generalInfo);

  return (
    <EditorialPage page="team">
      <EditorialTopbar
        crumb="Our Leadership & Team"
        onBack={onBackToHome}
        action={
          <a href="/contact" className="btn btn-primary editorial-top-action" onClick={(event) => openInApp(event, onContactClick)}>
            Connect with Founder <ArrowRight size={16} aria-hidden="true" />
          </a>
        }
      />

      <EditorialHero
        eyebrow="Visionary Leadership"
        title="Meet the Architects Behind Axe's Era Enterprises"
        description="We operate with a high-density senior talent model. You collaborate directly with principal architects and designers who take personal ownership of your digital platform from day one."
      />

      <EditorialSection id="founder">
        <article className="editorial-panel editorial-feature">
          <div className="editorial-media">
            <EditorialImage src={founder.imageUrl} alt={founder.name} loading="eager" />
            <span className="editorial-badge bottom">
              <Award size={13} aria-hidden="true" /> Top-Rated Digital Architect
            </span>
          </div>
          <div className="editorial-feature-copy">
            <p className="editorial-kicker-inline">Founder &amp; Principal Architect</p>
            <h2>
              {founder.name} <span className="editorial-muted">(Gauhar Axe)</span>
            </h2>
            <p className="editorial-muted">Multan, Pakistan / Global Client Base</p>
            <p style={{ color: 'var(--gold-ink)', fontWeight: 700 }}>{founder.title}</p>

            <div className="team-profile-block">
              <h3 className="team-profile-subheading">Short Biography</h3>
              <p className="editorial-copy">{resolveMemberBiography(founder)}</p>
              {isFounderMember(founder) && (
                <p className="editorial-copy" style={{ marginTop: '0.6rem' }}>
                  Gauhar brings extensive experience engineering bespoke enterprise platforms, high-converting commercial
                  web stores, and custom software architectures. His philosophy centers on technical precision, eliminating
                  unnecessary software bloat, and empowering clients with complete code sovereignty upon project handover.
                </p>
              )}
            </div>

            <div className="team-profile-block">
              <h3 className="team-profile-subheading">Skills &amp; Technical Specializations</h3>
              <ul
                className="team-skills-grid"
                aria-label={`${founder.name} skills and technical specializations`}
              >
                {resolveMemberSkills(founder).map((skill) => (
                  <li key={skill} className="team-skill-item">
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="editorial-eyebrow" style={{ marginBottom: '0.7rem' }}>
                Verified Executive Channels
              </p>
              <div className="editorial-socials">
                {collectTeamSocialLinks(founder).map((item) => (
                  <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer">
                    <SocialPlatformIcon platform={item.platform} size={15} />
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </article>

        {others.length > 0 ? (
          <div className="editorial-grid" style={{ marginTop: '1.5rem', ['--card-min' as string]: '300px' }}>
            {others.map((member) => {
              const memberSkills = resolveMemberSkills(member);
              const memberVideoEmbedUrl = getYouTubeEmbedUrl(member.youtubeVideoUrl);
              return (
                <article
                  key={member.id || member.name}
                  id={member.id ? `member-${member.id}` : undefined}
                  className="editorial-card"
                >
                  <div className="editorial-media">
                    <EditorialImage src={member.imageUrl} alt={member.name} />
                  </div>
                  <div className="editorial-card-body">
                    <div>
                      <h3>{member.name}</h3>
                      <p className="editorial-kicker-inline">{member.title}</p>
                    </div>

                    <div className="team-member-bio-block">
                      <span className="team-member-section-label">Short Biography</span>
                      <p className="editorial-muted">{resolveMemberBiography(member)}</p>
                    </div>

                    <div className="team-member-skills-block">
                      <span className="team-member-section-label">Skills &amp; Technical Specializations</span>
                      <ul
                        className="team-member-skills-list"
                        aria-label={`${member.name} skills and technical specializations`}
                      >
                        {memberSkills.map((skill) => (
                          <li key={skill} className="team-skill-chip">
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>{skill}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {memberVideoEmbedUrl && (
                      <div className="team-member-video-block">
                        <span className="team-member-section-label">Introduction Video</span>
                        <div className="editorial-video-frame" style={{ borderRadius: '8px', marginTop: '0.35rem' }}>
                          <iframe
                            src={memberVideoEmbedUrl}
                            title={`${member.name} — Introduction Video`}
                            loading="lazy"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    )}

                    <div className="editorial-socials" style={{ marginTop: 'auto', paddingTop: '0.5rem' }}>
                      {collectTeamSocialLinks(member).map((item) => (
                        <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer">
                          <SocialPlatformIcon platform={item.platform} size={15} />
                          {item.label}
                        </a>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="editorial-todo" style={{ marginTop: '1.25rem' }}>
            TODO: Additional team profiles will appear here when they are published. The roster currently lists the founder only.
          </p>
        )}
      </EditorialSection>

      {teamVideo.enabled && teamVideo.embedUrl && (
        <EditorialSection
          id="ceo-introduction"
          eyebrow={teamVideo.eyebrow || undefined}
          title={teamVideo.title}
          description={teamVideo.description || undefined}
        >
          <div className="editorial-panel editorial-video-panel">
            <div className="editorial-video-frame">
              <iframe
                width="1491"
                height="839"
                src={teamVideo.embedUrl}
                title={teamVideo.title}
                loading="lazy"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
        </EditorialSection>
      )}

      <EditorialSection
        id="disciplines"
        eyebrow="Core Capabilities"
        title="Technical Disciplines Mastered"
        description="Our team cross-pollinates technical engineering and visual design to deliver unified results."
      >
        <div className="editorial-grid" style={{ ['--card-min' as string]: '220px' }}>
          {disciplines.map((discipline) => (
            <article key={discipline.title} className="editorial-card accent">
              <div className="editorial-card-body">
                <h3>{discipline.title}</h3>
                <ul className="editorial-list">
                  {discipline.skills.map((skill) => (
                    <li key={skill}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </EditorialSection>

      <EditorialSection id="collaborate">
        <article className="editorial-panel padded">
          <h2>Partner With Our Extended Engineering Network</h2>
          <p className="editorial-muted" style={{ margin: '0.7rem 0 1.1rem', maxWidth: '720px' }}>
            Axe's Era Enterprises regularly partners with specialized backend engineers, cloud architects, and motion
            designers for mission-critical enterprise engagements. If you build at the highest level, we welcome
            collaborations on global client projects.
          </p>
          <a href="/contact" className="btn btn-outline" onClick={(event) => openInApp(event, onContactClick)}>
            Inquire About Technical Collaboration
          </a>
        </article>
      </EditorialSection>

      <EditorialCta
        title="Collaborate Directly With Gauhar Axe"
        description="Skip the middle management. Speak directly with the engineering lead who will build, oversee, and guarantee your digital product delivery."
      >
        <a href="/contact" className="btn btn-primary" onClick={(event) => openInApp(event, onContactClick)}>
          Schedule Strategy Discussion
        </a>
        <a href="/" className="btn btn-outline" onClick={(event) => openInApp(event, onBackToHome)}>
          Return to Home
        </a>
      </EditorialCta>
    </EditorialPage>
  );
};
