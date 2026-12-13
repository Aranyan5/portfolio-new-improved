import { Suspense, lazy, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, Award, BrainCircuit, Briefcase, ChevronDown, Cloud, Code2, Database, Download,
  ExternalLink, Github, GraduationCap, Linkedin, Mail, MapPin, Send, CheckCircle2, AlertCircle,
  Sparkles, Volume2, VolumeX, Wrench, X,
} from 'lucide-react';
import type { SiteData, Project } from '../lib/types';
import { apiFetch, assetUrl } from '../lib/api';
import {
  EMPTY_CONTACT, EMPTY_GUESTBOOK, submitContact, submitGuestbook,
  type ContactValues, type FormSubmitState, type GuestbookValues,
} from '../lib/forms';
import {
  configureSound, dispatchSuccessSound, disableSound, enableSound, playClick,
  playHover, playSuccess, playTransition, setSoundVolume, soundAvailable,
} from '../lib/sound';

/** Lazy 3D hero scene — three.js stays out of the main bundle. */
const Scene3D = lazy(() => import('../components/Scene3D'));
import {
  AmbientBackground, CharReveal, Container, CustomCursor, Magnetic, Marquee,
  Reveal, RichText, ScrollProgress, SectionHeading, Tilt, applySeo, asRecord, editableProps,
  BarChart3D, Confetti, EasterEgg, SkillCube, KeyboardShortcuts, isVisibleItem, sectionStyle, themeAny, useButtonRipple,
  useMotionEnabled, useViewBeacon,
  type AnyRecord, type EditContext, type SelectHandler,
} from '../components/ui';

export const customize = (theme: SiteData['theme']) => asRecord(themeAny(theme).customize);
const NAV = [
  ['About', '#about'], ['Skills', '#skills'], ['Projects', '#projects'],
  ['Leadership', '#experience'], ['Certificates', '#certifications'], ['Contact', '#contact'],
] as const;

/* Hero copy migration: old known defaults render as the v8 headline/sub;
   any custom copy is preserved exactly. */
const OLD_HEADLINES = new Set([
  'Aranyan T.', 'Aranyan T',
  'Building Intelligent Systems. Creating Meaningful Digital Experiences.',
  'Building Intelligent Systems', 'Building intelligent systems.',
]);
const OLD_SUBHEADLINES = new Set([
  'Building Intelligent Systems. Creating Meaningful Digital Experiences.',
  'Building Intelligent Systems', 'Building intelligent systems.',
]);
export const heroHeadline = (site: SiteData): string => {
  const h = (site.content.hero.headline || '').trim();
  return !h || OLD_HEADLINES.has(h) ? 'Curious by Nature. Built to Create.' : h;
};
export const heroSubheadline = (site: SiteData): string => {
  const sub = (site.content.hero.subheadline || '').trim();
  return !sub || OLD_SUBHEADLINES.has(sub)
    ? 'I explore ideas, engineer intelligent systems and create meaningful digital experiences.'
    : sub;
};

export type { EditContext, SelectHandler };
export interface SiteViewProps {
  site: SiteData;
  preview?: boolean;
  /** Click-to-edit (admin preview): element ids like "hero.headline". */
  onSelectElement?: SelectHandler;
  /** Click-to-edit (admin preview): section ids like "about". */
  onSelectSection?: SelectHandler;
}

/** Resume manager settings (theme.resume) with content fallbacks. */
export function resumeSettings(site: SiteData) {
  const r = asRecord(themeAny(site.theme).resume);
  const first = site.content.hero.resumes?.[0];
  const placement = String(r.placement || 'both').toLowerCase();
  return {
    enabled: r.enabled !== false,
    url: String(r.url || first?.url || ''),
    buttonText: String(r.buttonText || r.label || 'Download Resume PDF'),
    placement: ['contact', 'footer', 'both', 'hidden', 'none'].includes(placement) ? placement : 'both',
  };
}
const resumeIn = (site: SiteData, where: 'contact' | 'footer') => {
  const r = resumeSettings(site);
  return r.enabled && !!r.url && (r.placement === 'both' || r.placement === where);
};

/** GitHub stats on a project, only when present in the data. */
export function githubStats(project: Project): { stars?: number; updated?: string } {
  const r = asRecord(project); const stats = asRecord(r.stats || r.githubStats);
  const starsRaw = r.githubStars ?? r.stars ?? stats.stars ?? stats.githubStars;
  const updatedRaw = r.githubUpdatedAt ?? r.updatedAt ?? stats.updatedAt ?? stats.githubUpdatedAt;
  const stars = typeof starsRaw === 'number' ? starsRaw : undefined;
  let updated: string | undefined;
  if (typeof updatedRaw === 'string' && updatedRaw) {
    const d = new Date(updatedRaw);
    updated = Number.isNaN(d.getTime()) ? updatedRaw
      : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  return { stars, updated };
}
export function GithubStats({ project }: { project: Project }) {
  const { stars, updated } = githubStats(project);
  if (stars == null && !updated) return null;
  return (
    <p className="github-stats" aria-label="GitHub statistics">
      {stars != null && <span>★ {stars}</span>}
      {stars != null && updated && <span aria-hidden> · </span>}
      {updated && <span>Updated {updated}</span>}
    </p>
  );
}

export function ProjectCard({ project, theme, index }: { project: Project; theme: SiteData['theme']; index: number }) {
  if (!isVisibleItem(project)) return null;
  return (
    <Reveal theme={theme} variant="card" sectionId="projects" index={index} className="h-full">
      <Tilt theme={theme} className="h-full">
        <article className="project-card case-file flex flex-col p-7">
          <span aria-hidden className="case-tab">Case file · {String(index + 1).padStart(2, '0')}</span>
          <div className="flex items-start justify-between gap-4">
            <p className="eyebrow">{project.category}{project.featured ? ' · featured' : ''}</p>
          </div>
          {project.imageUrl && (
            <img src={assetUrl(project.imageUrl)} alt={`${project.title} preview`} loading="lazy"
              className="mt-5 h-44 w-full border object-cover" style={{ borderColor: 'var(--border)', borderRadius: 'calc(var(--radius) * 0.7)' }} />
          )}
          <h3 className="font-heading mt-4 text-2xl font-semibold leading-tight">
            <Link to={`/projects/${project.slug}`} className="hover:underline" style={{ textUnderlineOffset: 5 }}>{project.title}</Link>
          </h3>
          <RichText text={project.summary} className="mt-3 flex-1" style={{ color: 'var(--muted)' }} />
          <GithubStats project={project} />
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Technologies">
            {project.tags.map((t) => <li key={t} className="chip">{t}</li>)}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-[15px] font-medium">
            <Link to={`/projects/${project.slug}`} className="text-link inline-flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
              View project <ArrowRight size={15} />
            </Link>
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-1.5" aria-label={`${project.title} on GitHub`}>
                <Github size={16} /> GitHub
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-1.5">
                <ExternalLink size={15} /> Live demo
              </a>
            )}
          </div>
        </article>
      </Tilt>
    </Reveal>
  );
}

function Hero({ site, preview, edit }: { site: SiteData; preview?: boolean; edit?: EditContext }) {
  const { content, theme } = site;
  const [flipped, setFlipped] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const cz = customize(theme); const czHero = asRecord(cz.hero); const czMobile = asRecord(cz.mobile);
  const show = (k: string) => czHero[k] !== false;
  const td = asRecord(themeAny(theme).threeD);
  const flipOn = td.playfulEnabled !== false && td.idCardFlip !== false && td.performance !== 'low';
  const reduce = useReducedMotion();
  const animate = theme.animationsEnabled && !reduce && !preview;
  const headline = heroHeadline(site);
  const subheadline = heroSubheadline(site);
  // ID card + blended photo on by default (admin can turn off).
  const blendOn = theme.imageBlendEnabled === true;
  const idCardOn = theme.idCardEnabled === true;
  const av = asRecord(asRecord(content.hero).availability);
  const avText = typeof asRecord(content.hero).availability === 'string'
    ? String(asRecord(content.hero).availability) : String(av.text || '');
  // Preload the portrait so the ID card / blend never show a blank panel.
  useEffect(() => {
    const img = new Image();
    img.src = assetUrl(theme.photoUrl || '/profile.png');
  }, [theme.photoUrl]);
  return (
    <section id="hero" className={`site-section hero-section relative overflow-hidden${czHero.align === 'center' ? ' hero-align-center' : ''}${czMobile.heroAlign === 'center' ? ' hero-mobile-center' : ''}${czMobile.hideBlend ? ' hide-blend-mobile' : ''}${czMobile.hideAura ? ' hide-aura-mobile' : ''}`} data-section="hero" style={sectionStyle(theme, 'hero')}>
      {asRecord(themeAny(theme).scene3d).enabled === true ? (
        <Suspense fallback={<div aria-hidden className="scene3d scene3d-fallback" />}>
          <Scene3D theme={theme} />
        </Suspense>
      ) : (
        <div aria-hidden className="spatial-bg aura-hero" style={czHero.auraInHero === false ? { background: 'none' } : undefined}><span className="spatial-grid" /></div>
      )}
      {blendOn && (
        <div aria-hidden className="hero-blend" style={{
          opacity: theme.imageBlendOpacity ?? 0.26,
          width: `min(${theme.imageBlendSize ?? 52}%, 640px)`,
          left: `${theme.imageBlendPosition ?? 80}%`,
        }}>
          <img src={assetUrl(theme.photoUrl || '/profile.png')} alt="" fetchPriority="high" decoding="async" style={{ objectPosition: `${theme.photoFocalX ?? 50}% ${theme.photoFocalY ?? 20}%`, transform: `scale(${theme.photoZoom ?? 1}) rotate(${theme.photoRotate ?? 0}deg)`, filter: `grayscale(${Math.min(1, 0.45 + (theme.photoGrayscale ?? 0))}) saturate(${0.72 * (theme.photoSaturation ?? 1)}) contrast(${1.02 * (theme.photoContrast ?? 1)}) brightness(${1.06 * (theme.photoBrightness ?? 1)}) blur(${typeof czHero.blendBlur === 'number' ? czHero.blendBlur : 1}px)` }} />
        </div>
      )}
      <Container className="relative z-10 pb-16 pt-28 lg:pb-20 lg:pt-32">
        <div className={`hero-grid grid items-center ${idCardOn ? 'lg:grid-cols-[minmax(0,1fr)_auto]' : 'lg:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]'}`}>
        <div className="hero-copy min-w-0 max-w-3xl" style={{ display: 'flex', flexDirection: 'column' }}>
        {show('showEyebrow') && <motion.p initial={animate ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="eyebrow" style={{ order: 0 }} {...editableProps('hero.eyebrow', edit)}>
          {content.hero.eyebrow}
        </motion.p>}
        {show('showName') && <motion.p initial={animate ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }}
          className="font-heading hero-name mt-4" style={{ order: czHero.nameFirst === false ? 2 : 1 }}>
          Aranyan T.
        </motion.p>}
        {show('showHeadline') && <h1 style={{ order: czHero.nameFirst === false ? 1 : 2 }} className="font-heading display-font hero-title mt-3 font-semibold leading-[1.02] tracking-tight"
          {...editableProps('hero.headline', edit)}>
          {(theme.heroAnimation || 'chars') === 'chars' && animate
            ? <CharReveal text={headline} theme={theme} animate={animate} />
            : <motion.span initial={animate && theme.heroAnimation !== 'none' ? { opacity: 0, y: theme.heroAnimation === 'words' ? 24 : 0 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="inline-block">{headline}</motion.span>}
        </h1>}
        {show('showSubheadline') && <motion.p initial={animate ? { opacity: 0, y: 16 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25 }}
          className="mt-5 max-w-2xl text-xl font-medium leading-snug sm:text-2xl"
          style={{ color: 'var(--muted)', order: 3 }}
          {...editableProps('hero.subheadline', edit)}>
          {subheadline}
        </motion.p>}
        {show('showIntro') && <motion.div initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.4 }}
          className="mt-5 max-w-2xl text-[1.05rem]" style={{ color: 'var(--muted)', order: 4 }}
          {...editableProps('hero.intro', edit)}>
          <RichText text={content.hero.intro} />
        </motion.div>}
        {show('showAvailability') && asRecord(cz.widgets).availabilityEnabled !== false && av.enabled !== false && avText && (
          <p style={{ order: 5 }} className="availability-line mt-5" {...editableProps('hero.availability', edit)}>
            <span aria-hidden className="availability-dot" /> {avText}
            {content.hero.location ? <span style={{ color: 'var(--muted)' }}> · {content.hero.location}</span> : null}
          </p>
        )}
        {(show('showButtons') || show('showSocials')) && <motion.div initial={animate ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.55 }}
          className="hero-actions mt-8 flex flex-wrap items-center gap-3" style={{ order: 6 }}>
          {show('showButtons') && <><Magnetic theme={theme}>
            <a href="#projects" className="btn-primary inline-flex items-center gap-2 px-6 py-3 text-[15px]">Explore Projects <ArrowRight size={16} /></a>
          </Magnetic>
          <Magnetic theme={theme}>
            <a href="#contact" className="btn-ghost inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium"><Mail size={16} /> Contact Me</a>
          </Magnetic></>}
          {show('showSocials') && <><a href={content.hero.github} target="_blank" rel="noreferrer" aria-label="Aranyan on GitHub" className="btn-ghost inline-flex p-3"><Github size={18} /></a>
          <a href={content.hero.linkedin} target="_blank" rel="noreferrer" aria-label="Aranyan on LinkedIn" className="btn-ghost inline-flex p-3"><Linkedin size={18} /></a></>}
        </motion.div>}
        </div>
        {!idCardOn && (
          <motion.div initial={animate ? { opacity: 0, y: 30 } : false} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="hero-depth-stack" aria-hidden>
            <div className="depth-card depth-card-back"><span>AI · ML</span><strong>Intelligent systems</strong></div>
            <div className="depth-card depth-card-mid"><span>Big Data</span><strong>Spark · MongoDB · SQL</strong></div>
            <div className="depth-card depth-card-front">
              <span>Aranyan T.</span><strong>Curious by Nature.</strong>
              <small>B.Tech CSE — Big Data Analytics · SRM Trichy ’27</small>
              <i className="depth-bars"><b /><b /><b /><b /></i>
            </div>
          </motion.div>
        )}
        {idCardOn && (
          <motion.div initial={animate ? { opacity: 0, y: 28, rotate: 4 } : false} animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }} className="id-card-wrap mx-auto lg:mx-0"
            onMouseMove={(e) => {
              if (flipping || reduce || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
              const el = e.currentTarget; const r = el.getBoundingClientRect();
              const px = (e.clientX - r.left) / r.width; const py = (e.clientY - r.top) / r.height;
              if ((el as any)._raf) return;
              (el as any)._raf = requestAnimationFrame(() => { (el as any)._raf = 0;
                el.style.setProperty('--id-rx', `${((0.5 - py) * 10).toFixed(2)}deg`);
                el.style.setProperty('--id-ry', `${((px - 0.5) * 12).toFixed(2)}deg`);
                el.style.setProperty('--id-gx', `${(px * 100).toFixed(1)}%`);
                el.style.setProperty('--id-gy', `${(py * 100).toFixed(1)}%`);
              });
            }}
            onMouseLeave={(e) => { const el = e.currentTarget;
              el.style.setProperty('--id-rx', '0deg'); el.style.setProperty('--id-ry', '0deg'); }}>
            <button type="button" aria-pressed={flipped} aria-label="Flip ID card"
              className={`id-card-flip${flipped && flipOn ? ' flipped' : ''}${flipping ? ' is-flipping' : ''}`}
              onTransitionEnd={(e) => { if (e.propertyName === 'transform') setFlipping(false); }}
              onClick={(e) => { if (!flipOn || flipping) return;
                const wrap = e.currentTarget.parentElement;
                wrap?.style.setProperty('--id-rx', '0deg'); wrap?.style.setProperty('--id-ry', '0deg');
                setFlipping(true); setFlipped((f) => !f);
                window.setTimeout(() => setFlipping(false), (typeof czHero.flipDuration === 'number' ? czHero.flipDuration : 720) + 80);
              }}>
              <span className="id-card-inner block">
            <div className="id-card id-card-face" style={{ '--id-tilt': `${theme.idCardTilt ?? 6}deg` } as CSSProperties}>
              <div className="id-card-band">
                <span>SRM · Tiruchirappalli</span><span aria-hidden className="id-chip" />
              </div>
              <span className="id-card-photo-wrap"><img src={assetUrl(theme.photoUrl || '/profile.png')} alt="Aranyan T." fetchPriority="high" decoding="async" className="id-card-photo" style={{ objectPosition: `${theme.photoFocalX ?? 50}% ${theme.photoFocalY ?? 20}%`, transform: `scale(${theme.photoZoom ?? 1}) rotate(${theme.photoRotate ?? 0}deg)`, filter: `grayscale(${theme.photoGrayscale ?? 0}) saturate(${0.92 * (theme.photoSaturation ?? 1)}) contrast(${1.03 * (theme.photoContrast ?? 1)}) brightness(${theme.photoBrightness ?? 1})` }} /></span>
              <p className="font-heading id-card-name">Aranyan T.</p>
              <p className="id-card-role">B.Tech CSE — Big Data Analytics</p>
              <p className="id-card-meta">SRM Institute of Science and Technology · Class of 2027</p>
              <div className="id-card-foot">
                <span aria-hidden className="id-barcode" />
                <span>{flipOn ? 'Tap to flip' : 'AI · ML · Big Data'}</span>
              </div>
            </div>
            <div className="id-card id-card-face id-card-back" aria-hidden={!flipped}>
              <div className="id-card-band"><span>Aranyan T.</span><span aria-hidden className="id-chip" /></div>
              <p className="font-heading id-card-name">Curious by nature.</p>
              <p className="id-card-role">B.Tech CSE — Big Data Analytics</p>
              <p className="id-card-meta">SRM Institute of Science and Technology, Tiruchirappalli · Class of 2027</p>
              <p className="id-card-meta">AI · ML · Big Data · Data Engineering · Software Development</p>
              <p className="id-card-meta">{content.hero.location}</p>
              <p className="id-card-meta">{content.hero.email}</p>
              <p className="id-card-meta">github.com/Aranyan5</p>
              {avText && <p className="id-card-meta">{avText}</p>}
              <div className="id-card-foot"><span aria-hidden className="id-barcode" /><span>Tap to flip back</span></div>
            </div>
              </span>
            </button>
          </motion.div>
        )}
        </div>
      </Container>
    </section>
  );
}

function About({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const { content, theme } = site;
  return (
    <section id="about" className="site-section" data-section="about" style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))' }}>
      <Container>
        <SectionHeading eyebrow="About" title={content.about.heading} theme={theme} sectionId="about" edit={edit} />
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.3fr_0.7fr]">
          <Reveal theme={theme} sectionId="about">
            <div {...editableProps('about.body', edit)}>
              <RichText text={content.about.body} className="max-w-2xl text-[1.08rem] leading-[1.8]" style={{ color: 'var(--muted)' }} />
            </div>
            <blockquote className="font-heading mt-10 max-w-xl border-l-2 pl-6 text-2xl italic leading-snug"
              style={{ borderColor: 'var(--accent)', color: 'var(--text)' }}>
              “Clean the data first. The model is the easy part.”
            </blockquote>
            <TerminalIntro site={site} />
            <h3 className="eyebrow mt-12">What I keep coming back to</h3>
            <ol className="mt-3 max-w-xl">
              {content.about.interests.map((item) => (
                <li key={item} className="contents-link">
                  <span aria-hidden style={{ color: 'var(--accent-2)' }}>—</span>
                  <span style={{ color: 'var(--muted)' }}>{item}</span>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal theme={theme} sectionId="about" index={1}>
            <aside className="card p-7 lg:mt-2" {...editableProps('about.education', edit)}>
              <GraduationCap size={26} style={{ color: 'var(--accent)' }} aria-hidden />
              <p className="eyebrow mt-4">Education</p>
              <h3 className="font-heading mt-2 text-2xl font-semibold leading-snug">{content.about.education.degree}</h3>
              <p className="mt-3" style={{ color: 'var(--muted)' }}>{content.about.education.institution}</p>
              <p className="margin-note mt-6">
                {content.about.education.period}
                {content.about.education.detail ? ` · ${content.about.education.detail}` : ''}
              </p>
            </aside>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

const WHEEL_ACCENTS = ['var(--accent)', 'var(--accent-2)', 'var(--accent-3)', 'var(--accent)'];

function categoryIcon(category: string) {
  const c = category.toLowerCase();
  if (/program|code|develop|software/.test(c)) return Code2;
  if (/ai|machine|ml|intelligen|model/.test(c)) return BrainCircuit;
  if (/data|database|analytics|big/.test(c)) return Database;
  if (/cloud|devops|aws|azure|gcp/.test(c)) return Cloud;
  if (/tool|platform|system/.test(c)) return Wrench;
  return Sparkles;
}

function SkillsWheel({ categories, skills, theme }: {
  categories: string[]; skills: SiteData['skills']; theme: SiteData['theme'];
}) {
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(0);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ angle: 0, velocity: 0, dragging: false, paused: false, lastPointerAngle: 0, lastTime: 0, target: null as number | null, selected: 0 });
  const wheelRef = useRef<HTMLDivElement>(null);
  const dir = theme.skillsWheelDirection === 'counterclockwise' ? -1 : 1;
  const cz = customize(theme); const rot = asRecord(cz.rotation);
  const speed = (theme.skillsWheelSpeed ?? 1) * (typeof rot.autoRotateSpeed === 'number' ? rot.autoRotateSpeed : 1);
  const friction = Math.min(0.999, Math.max(0.8, typeof rot.wheelFriction === 'number' ? rot.wheelFriction : 0.94));
  const snapOn = rot.wheelSnap !== false;
  const snapStrength = typeof rot.wheelSnapStrength === 'number' ? rot.wheelSnapStrength : 0.55;
  const throwMul = typeof rot.wheelThrow === 'number' ? rot.wheelThrow : 1;
  const step = categories.length ? 360 / categories.length : 360;

  // Position nodes directly in the DOM (no React re-render per frame):
  // drag with smoothed velocity, momentum + friction, spring snap.
  useEffect(() => {
    let raf = 0; let prev = performance.now();
    const paint = () => {
      const a0 = state.current.angle;
      nodeRefs.current.forEach((el, i) => {
        if (!el) return;
        const a = (a0 + i * step - 90) * Math.PI / 180;
        el.style.left = `${50 + 41 * Math.cos(a)}%`;
        el.style.top = `${50 + 41 * Math.sin(a)}%`;
      });
      // nearest category to top becomes selected (only on change)
      if (categories.length) {
        const idx = ((Math.round(-a0 / step) % categories.length) + categories.length) % categories.length;
        if (idx !== state.current.selected) { state.current.selected = idx; setSelected(idx); }
      }
    };
    const tick = (now: number) => {
      const dt = Math.min(50, now - prev); prev = now;
      const st = state.current;
      if (!st.dragging && !reduce && theme.animationsEnabled) {
        if (st.target != null) {
          // spring toward target (snap / click-to-rotate), shortest path
          let diff = ((st.target - st.angle + 540) % 360) - 180;
          st.velocity += diff * 0.00012 * dt * (0.4 + snapStrength);
          st.velocity *= Math.pow(0.86, dt / 16.7);
          st.angle += st.velocity * dt;
          if (Math.abs(diff) < 0.05 && Math.abs(st.velocity) < 0.002) { st.angle = st.target; st.velocity = 0; st.target = null; }
        } else if (Math.abs(st.velocity) > 0.004) {
          st.angle += st.velocity * dt;
          st.velocity *= Math.pow(friction, dt / 16.7);
          if (snapOn && Math.abs(st.velocity) <= 0.02) st.target = Math.round(st.angle / step) * step;
        } else if (!st.paused) {
          st.angle += dir * speed * 0.012 * dt;
        }
      }
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce, theme.animationsEnabled, dir, speed, friction, snapOn, snapStrength, step, categories.length]);

  const pointerAngle = (e: React.PointerEvent) => {
    const r = wheelRef.current?.getBoundingClientRect();
    if (!r) return 0;
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  const onDown = (e: React.PointerEvent) => {
    const st = state.current;
    st.dragging = true; st.velocity = 0; st.target = null;
    st.lastPointerAngle = pointerAngle(e); st.lastTime = performance.now();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const st = state.current;
    if (!st.dragging) return;
    const a = pointerAngle(e);
    let delta = a - st.lastPointerAngle;
    if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
    const now = performance.now();
    const inst = delta / Math.max(1, now - st.lastTime);
    st.velocity = st.velocity * 0.65 + inst * 0.35; // smoothed, no jitter spikes
    st.angle += delta; st.lastPointerAngle = a; st.lastTime = now;
  };
  const onUp = () => {
    const st = state.current;
    st.dragging = false;
    st.velocity = Math.max(-1.6, Math.min(1.6, st.velocity * throwMul));
    if (snapOn && Math.abs(st.velocity) < 0.02) st.target = Math.round(st.angle / step) * step;
  };
  const choose = (i: number) => {
    setSelected(i); state.current.selected = i;
    state.current.target = -i * step; state.current.velocity = 0;
  };

  const cat = categories[selected] || categories[0];
  return (
    <div className="mt-12 grid items-center gap-10 lg:grid-cols-[auto_minmax(0,1fr)]">
      <div ref={wheelRef} className="skills-wheel mx-auto" role="group" aria-label="Skills wheel — drag to spin, select a category"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onMouseEnter={() => { state.current.paused = true; }} onMouseLeave={() => { state.current.paused = false; }}
        onTouchStart={() => { state.current.paused = true; }} onTouchEnd={() => { state.current.paused = false; }}>
        <div className="skills-wheel-ring" aria-hidden />
        <div className="skills-wheel-hub" aria-hidden>
          <span className="skills-wheel-hub-icon" style={{ color: WHEEL_ACCENTS[selected % 4] }}>
            {(() => { const Icon = categoryIcon(cat); return <Icon size={22} />; })()}
          </span>
          <span className="font-heading skills-wheel-hub-name">{cat}</span>
          <span className="skills-wheel-hub-count">
            {skills.filter((sk) => sk.category === cat).length} skills
          </span>
          <span className="skills-wheel-hub-skills">
            {skills.filter((sk) => sk.category === cat).slice(0, 3).map((sk) => sk.name).join(' · ')}
          </span>
        </div>
        {categories.map((category, i) => (
          <button key={category} type="button" aria-pressed={selected === i}
            ref={(el) => { nodeRefs.current[i] = el; }}
            onClick={() => choose(i)}
            className={`skills-wheel-node${selected === i ? ' is-selected' : ''}`}
            style={{ '--node-accent': WHEEL_ACCENTS[i % 4] } as CSSProperties}>
            {category}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className="eyebrow" style={{ color: WHEEL_ACCENTS[selected % 4] }}>Selected category</p>
        <h3 className="font-heading mt-2 text-3xl font-semibold">{cat}</h3>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${cat} skills`}>
          {skills.filter((sk) => sk.category === cat).map((sk) => <li key={sk._id || sk.name} className="chip">{sk.name}</li>)}
        </ul>
        <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Choose skill category">
          {categories.map((category, i) => (
            <button key={category} type="button" aria-pressed={selected === i} onClick={() => choose(i)}
              className={selected === i ? 'btn-primary px-4 py-2 text-[13px]' : 'btn-ghost px-4 py-2 text-[13px] font-medium'}>{category}</button>
          ))}
        </div>
        <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>Drag the wheel to spin it — flick it and it coasts, then snaps to a category.</p>
      </div>
    </div>
  );
}

function TerminalIntro({ site }: { site: SiteData }) {
  const { theme } = site;
  const reduce = useReducedMotion();
  const lines = [
    '$ whoami',
    'Aranyan T. — B.Tech CSE (Big Data Analytics), SRM Trichy \'27',
    '$ skills --top',
    'Python · SQL · Machine Learning · Apache Spark · FastAPI',
    '$ interests',
    'AI/ML · Big Data · Data Engineering · Software Development',
  ];
  const full = lines.join('\n');
  const [chars, setChars] = useState(reduce || !theme.animationsEnabled ? full.length : 0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (reduce || !theme.animationsEnabled || paused) return;
    const spd = asRecord(customize(theme).widgets).terminalSpeed; const id = setInterval(() => setChars((c) => (c >= full.length ? c : c + 2)), typeof spd === 'number' ? spd : 24);
    return () => clearInterval(id);
  }, [reduce, theme.animationsEnabled, paused, full.length]);
  if (!(theme.terminalEnabled ?? true)) return null;
  return (
    <div className="terminal mt-10" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="terminal-bar" aria-hidden><span /><span /><span /><em>{String(asRecord(customize(theme).widgets).terminalTitle || 'aranyan@portfolio')}</em></div>
      <pre aria-label={full}>{full.slice(0, chars)}<span aria-hidden className="terminal-caret">▌</span></pre>
    </div>
  );
}

function NowSection({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const { content, theme } = site;
  const now = content.now || { heading: 'Currently exploring', body: '' };
  return (
    <section id="now" className="site-section" data-section="now" style={{ paddingBlock: 'calc(var(--section-spacing) * 0.55)' }}>
      <Container>
        <Reveal theme={theme} sectionId="now">
          <div className="now-card card p-8 sm:p-10">
            <p className="eyebrow">Now</p>
            <h2 className="font-heading mt-2 text-3xl font-semibold" {...editableProps('now.heading', edit)}>{now.heading}</h2>
            <div {...editableProps('now.body', edit)}>
              <RichText text={now.body} className="mt-4 max-w-3xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--muted)' }} />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

function Skills({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const theme = site.theme;
  const skills = site.skills.filter(isVisibleItem);
  const reduce = useReducedMotion();
  const showWheel = (theme.skillsWheelEnabled ?? true) && !reduce;
  const categories = useMemo(() => [...new Set(skills.map((sk) => sk.category))], [skills]);
  return (
    <section id="skills" className="site-section section-dark" data-section="skills" style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))', ...sectionStyle(theme, 'skills', { dark: true }), '--layout-width': 'var(--container)' } as CSSProperties}>
      <Container>
        <SectionHeading eyebrow="Skills" title="What I work with" theme={theme} sectionId="skills" edit={edit} />
        {skills.length === 0 ? (
          <p className="mt-8 border p-8 text-center" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Skills will appear here soon.</p>
        ) : showWheel ? (
          <>
            {asRecord(customize(theme).widgets).cubeEnabled !== false && <SkillCube theme={theme} labels={categories} />}
            <SkillsWheel categories={categories} skills={skills} theme={theme} />
            <div className="skills-panels mt-14 grid gap-5 sm:grid-cols-2">
              {categories.map((category, i) => {
                const Icon = categoryIcon(category);
                return (
                  <Reveal key={category} theme={theme} sectionId="skills" index={i} className="min-w-0">
                    <article className="card skills-panel h-full p-6">
                      <h3 className="font-heading flex items-center gap-2.5 text-lg font-semibold">
                        <Icon size={19} aria-hidden style={{ color: WHEEL_ACCENTS[i % 4] }} /> {category}
                      </h3>
                      <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${category} skills`}>
                        {skills.filter((sk) => sk.category === category).map((sk) => (
                          <li key={sk._id || sk.name} className="chip">{sk.name}</li>
                        ))}
                      </ul>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {categories.map((category, i) => (
              <Reveal key={category} theme={theme} sectionId="skills" index={i}>
                <article className="card h-full p-7">
                  <h3 className="font-heading text-xl font-semibold">{category}</h3>
                  <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${category} skills`}>
                    {skills.filter((sk) => sk.category === category).map((sk) => (
                      <li key={sk._id || sk.name} className="chip">{sk.name}</li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        )}
        {asRecord(customize(theme).graphs).enabled !== false && String(asRecord(customize(theme).graphs).placement || 'skills') === 'skills' && (
        <div className="mt-16 grid w-full min-w-0 gap-10 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="eyebrow">Skills per category</h3>
            <BarChart3D theme={theme} title="Skills per category"
              data={categories.map((c) => ({ label: c, value: skills.filter((s) => s.category === c).length }))} />
          </div>
          <div className="min-w-0">
            <h3 className="eyebrow">Projects per category</h3>
            <BarChart3D theme={theme} title="Projects per category"
              data={[...new Set(site.projects.filter(isVisibleItem).map((p) => p.category))]
                .map((c) => ({ label: c, value: site.projects.filter(isVisibleItem).filter((p) => p.category === c).length }))} />
          </div>
        </div>)}
      </Container>
    </section>
  );
}

function Projects({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const theme = site.theme;
  const projects = site.projects.filter(isVisibleItem);
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category))], [projects]);
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState<'featured' | 'az' | 'za'>('featured');
  const visible = projects
    .filter((p) => filter === 'All' || p.category === filter)
    .sort((a, b) => sort === 'az' ? a.title.localeCompare(b.title) : sort === 'za' ? b.title.localeCompare(a.title) : Number(b.featured) - Number(a.featured) || a.order - b.order);
  return (
    <section id="projects" className="site-section" data-section="projects" style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))' }}>
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="Projects" title="Selected projects" theme={theme} sectionId="projects" edit={edit} />
          <label className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
            Sort
            <select className="input" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort projects">
              <option value="featured">Featured first</option>
              <option value="az">Title A–Z</option>
              <option value="za">Title Z–A</option>
            </select>
          </label>
        </div>
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter projects by category">
          {['All', ...categories].map((c) => (
            <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c}
              className={filter === c ? 'btn-primary px-4 py-2 text-[13px]' : 'btn-ghost px-4 py-2 text-[13px] font-medium'}>{c}</button>
          ))}
        </div>
        {visible.length === 0 ? (
          <p className="mt-8 border p-8 text-center italic" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Nothing in this category yet.</p>
        ) : (
          <div className="projects-grid mt-8" style={{ '--cols': Number(asRecord(themeAny(theme).layout).gridColumns) || theme.gridColumns || 2 } as CSSProperties}>
            {visible.map((p, i) => <ProjectCard key={p.slug} project={p} theme={theme} index={i} />)}
          </div>
        )}
      </Container>
    </section>
  );
}

function Experience({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const theme = site.theme;
  const experience = site.experience.filter(isVisibleItem);
  const leadership = experience.filter((e) => /leadership|organiser|organizer|core team/i.test(`${e.type} ${e.role}`));
  const rest = experience.filter((e) => !leadership.includes(e));
  const renderList = (items: typeof experience) => (
    <div className="mt-10 max-w-3xl space-y-10">
      {items.map((e, i) => (
        <Reveal key={e._id || `${e.role}-${e.organisation}`} theme={theme} sectionId="experience" index={i}>
          <article className="border-l pl-6 sm:pl-8" style={{ borderColor: 'var(--border)' }}>
            <p className="eyebrow flex flex-wrap items-center gap-2">
              <Briefcase size={14} aria-hidden /> {e.type}{e.period ? ` · ${e.period}` : ''}
            </p>
            <h3 className="font-heading mt-2 text-[1.55rem] font-semibold leading-tight">{e.role}</h3>
            <p className="mt-1" style={{ color: 'var(--muted)' }}>{e.organisation}</p>
            <RichText text={e.description} className="mt-3 max-w-2xl" style={{ color: 'var(--muted)' }} />
          </article>
        </Reveal>
      ))}
    </div>
  );
  return (
    <section id="experience" className="site-section" data-section="experience" style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))' }}>
      <Container>
        <SectionHeading eyebrow="Leadership" title="Leadership & event organisation" theme={theme} sectionId="experience" edit={edit} />
        <div className="journey mt-10" tabIndex={0} role="region" aria-label="Journey timeline — scroll horizontally"
          onPointerDown={(e) => { const el = e.currentTarget; el.dataset.dragX = String(e.clientX); el.dataset.scrollL = String(el.scrollLeft); }}
          onPointerMove={(e) => { const el = e.currentTarget; if (el.dataset.dragX) el.scrollLeft = Number(el.dataset.scrollL) - (e.clientX - Number(el.dataset.dragX)); }}
          onPointerUp={(e) => { delete e.currentTarget.dataset.dragX; }} onPointerLeave={(e) => { delete e.currentTarget.dataset.dragX; }}>
          <ol className="journey-track">
            {experience.map((e, i) => (
              <li key={e._id || `${e.role}-${i}`} className="journey-stop">
                <span aria-hidden className="journey-dot" style={{ background: WHEEL_ACCENTS[i % 4] }} />
                <p className="eyebrow">{e.period || e.type}</p>
                <h3 className="font-heading mt-2 text-lg font-semibold leading-snug">{e.role}</h3>
                <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{e.organisation}</p>
              </li>
            ))}
          </ol>
        </div>
        {leadership.length ? renderList(leadership) : <p className="mt-8" style={{ color: 'var(--muted)' }}>Leadership experience will appear here soon.</p>}
        {rest.length > 0 && (
          <div className="mt-20">
            <SectionHeading eyebrow="Experience" title="Internships" theme={theme} sectionId="experience" edit={edit} />
            {renderList(rest)}
          </div>
        )}
      </Container>
    </section>
  );
}

function Certifications({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const theme = site.theme;
  const certificates = site.certificates.filter(isVisibleItem);
  const [selected, setSelected] = useState<(typeof certificates)[number] | null>(null);
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);
  return (
    <section id="certifications" className="site-section" data-section="certifications" style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))', '--layout-width': 'var(--container)' } as CSSProperties}>
      <Container>
        <SectionHeading eyebrow="Certificates" title="Certificates" theme={theme} sectionId="certifications" edit={edit} />
        {certificates.length === 0 ? (
          <p className="mt-8 border p-8 text-center" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Certificates will appear here soon.</p>
        ) : (
          <div className="cert-grid mt-10 grid w-full gap-5">
            {certificates.map((c, i) => (
              <Reveal key={c._id || c.title} theme={theme} sectionId="certifications" index={i} className="h-full">
                <article className="project-card cert-polaroid h-full p-6">
                  <Award size={20} style={{ color: 'var(--accent-2)' }} aria-hidden />
                  <h3 className="font-heading mt-4 text-[1.35rem] font-semibold leading-snug">{c.title}</h3>
                  <p className="mt-1" style={{ color: 'var(--muted)' }}>{c.issuer}{c.year ? ` · ${c.year}` : ''}</p>
                  <div className="cert-actions mt-5 flex flex-wrap gap-5 text-[15px] font-medium">
                    <button type="button" onClick={() => setSelected(c)} className="text-link" style={{ color: 'var(--accent)' }}>View details</button>
                    {c.credentialUrl && (
                      <a href={c.credentialUrl} target="_blank" rel="noreferrer" className="text-link inline-flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
                        Credential <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
        {selected && (
          <div className="fixed inset-0 z-[80] grid place-items-center px-5" style={{ background: 'rgba(26,29,33,0.72)' }} role="dialog" aria-modal="true" aria-label={selected.title}
            onClick={() => setSelected(null)}>
            <div className="card w-full max-w-lg p-8" style={{ background: 'var(--card)', color: 'var(--text)' }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start gap-4">
                <Award size={24} style={{ color: 'var(--accent-2)' }} aria-hidden />
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-2xl font-semibold leading-snug">{selected.title}</h3>
                  <p className="mt-1" style={{ color: 'var(--muted)' }}>{selected.issuer}{selected.year ? ` · ${selected.year}` : ''}</p>
                </div>
                <button type="button" aria-label="Close certificate details" className="btn-ghost p-2" onClick={() => setSelected(null)}><X size={16} /></button>
              </div>
              {selected.imageUrl && (
                <img src={assetUrl(selected.imageUrl)} alt={`${selected.title} certificate`} className="mt-6 max-h-80 w-full border object-contain" style={{ borderColor: 'var(--border)' }} />
              )}
              {selected.credentialUrl && (
                <a href={selected.credentialUrl} target="_blank" rel="noreferrer" className="btn-primary mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm">
                  Open credential <ExternalLink size={15} />
                </a>
              )}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}

function Contact({ site, preview, edit }: { site: SiteData; preview?: boolean; edit?: EditContext }) {
  const { content, theme } = site;
  const [burst, setBurst] = useState(0);
  const [state, setState] = useState<FormSubmitState>({ kind: 'idle' });
  const [values, setValues] = useState<ContactValues>(EMPTY_CONTACT);
  const sending = useRef(false);
  const set = (key: keyof ContactValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview) { setState({ kind: 'error', text: 'Preview mode — publish and use the live site to send messages.' }); return; }
    if (sending.current) return;
    sending.current = true;
    setState({ kind: 'sending' });
    // Snapshot values before awaiting; never touch the DOM event again.
    const result = await submitContact({ ...values }, apiFetch);
    sending.current = false;
    setValues(result.values); // cleared on success, preserved on error
    setState(result.state);
    if (result.state.kind === 'ok') { setBurst(Date.now()); dispatchSuccessSound(); }
  };
  return (
    <section id="contact" className="site-section section-dark" data-section="contact" style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))', ...sectionStyle(theme, 'contact', { dark: true }), '--layout-width': 'var(--container)' } as CSSProperties}>
      <Container className="grid min-w-0 gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading eyebrow="Contact" title={content.contact.heading} theme={theme} sectionId="contact" edit={edit} />
          <Reveal theme={theme} sectionId="contact" index={1}>
            <div {...editableProps('contact.body', edit)}>
              <RichText text={content.contact.body} className="mt-6 max-w-md" style={{ color: 'var(--muted)' }} />
            </div>
            <div className="mt-8 space-y-3 text-sm">
              <a href={`mailto:${content.hero.email}`} className="flex items-center gap-3 hover:underline"><Mail size={16} style={{ color: 'var(--accent-2)' }} /> {content.hero.email}</a>
              <a href={content.hero.github} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><Github size={16} style={{ color: 'var(--accent-2)' }} /> github.com/Aranyan5</a>
              <a href={content.hero.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><Linkedin size={16} style={{ color: 'var(--accent-2)' }} /> linkedin.com/in/aranyan-t</a>
              <p className="flex items-center gap-3" style={{ color: 'var(--muted)' }}><MapPin size={16} style={{ color: 'var(--accent-2)' }} /> {content.hero.location}</p>
            </div>
            {resumeIn(site, 'contact') && (
              <div className="mt-10">
                <div className="flex flex-wrap gap-3">
                  <a href={assetUrl(resumeSettings(site).url)} download className="btn-primary inline-flex items-center gap-2 px-6 py-3 text-[15px]">
                    <Download size={16} aria-hidden /> {resumeSettings(site).buttonText}
                  </a>
                  <button type="button" onClick={() => window.print()}
                    className="btn-ghost inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium">
                    Print résumé
                  </button>
                </div>
                {content.hero.resumes.length > 1 && (
                  <ul className="mt-4 space-y-1.5 text-sm" style={{ color: 'var(--muted)' }}>
                    {content.hero.resumes.slice(1).map((r) => (
                      <li key={r.url}><a href={assetUrl(r.url)} download className="hover:underline">{r.label} résumé (PDF)</a></li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Reveal>
        </div>
        <Reveal theme={theme} sectionId="contact" index={2}>
          <div className="contact-glow">
          <form onSubmit={submit} className="card contact-ticket relative w-full min-w-0 p-7 sm:p-9" aria-label="Contact form">
            <div aria-hidden className="ticket-head"><span>Boarding pass · Contact</span><span>SRM → Your inbox</span></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">Your name
                <input name="name" required minLength={2} maxLength={120} className="input mt-2" placeholder="Jane Recruiter" autoComplete="name" value={values.name} onChange={set('name')} />
              </label>
              <label className="block text-sm font-medium">Email
                <input name="email" type="email" required maxLength={200} className="input mt-2" placeholder="you@company.com" autoComplete="email" inputMode="email" enterKeyHint="next" value={values.email} onChange={set('email')} />
              </label>
            </div>
            <label className="mt-5 block text-sm font-medium">Subject
              <input name="subject" maxLength={200} className="input mt-2" placeholder="Internship opportunity" value={values.subject} onChange={set('subject')} />
            </label>
            <label className="mt-5 block text-sm font-medium">Message
              <textarea name="message" required minLength={10} maxLength={5000} rows={5} className="input mt-2 resize-y" placeholder="Tell me about the role or project…" enterKeyHint="send" value={values.message} onChange={set('message')} />
            </label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={values.website} onChange={set('website')} />
            <div className="mt-6">
              <Magnetic theme={theme}>
                <button type="submit" disabled={state.kind === 'sending'} className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm disabled:opacity-60">
                  <Send size={16} /> {state.kind === 'sending' ? 'Sending…' : 'Send message'}
                </button>
              </Magnetic>
            </div>
            {state.kind === 'ok' && <Confetti burst={burst} theme={theme} />}
            {state.kind === 'ok' && (
              <p role="status" aria-live="polite" className="form-feedback form-feedback-ok mt-4 flex items-start gap-2 text-sm"><CheckCircle2 size={17} className="mt-0.5 shrink-0" /> {state.text}</p>
            )}
            {state.kind === 'error' && (
              <p role="alert" className="form-feedback form-feedback-error mt-4 flex items-start gap-2 text-sm"><AlertCircle size={17} className="mt-0.5 shrink-0" /> {state.text}</p>
            )}
          </form>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Custom sections (content.customSections / theme.layout.customSections) */
/* ------------------------------------------------------------------ */
interface CustomSectionData extends AnyRecord { id: string; title: string; body: string; layout: string }

function customSections(site: SiteData): CustomSectionData[] {
  const fromContent = (site.content as AnyRecord).customSections;
  const fromLayout = asRecord(themeAny(site.theme).layout).customSections;
  const raw: any[] = Array.isArray(fromContent) && fromContent.length ? fromContent
    : Array.isArray(fromLayout) ? fromLayout : [];
  return raw.filter(isVisibleItem).map((item, i) => {
    const r = asRecord(item);
    return {
      ...r,
      id: String(r.id || r.slug || `custom-${i + 1}`),
      title: String(r.title || r.heading || ''),
      body: String(r.body || r.text || r.content || ''),
      layout: String(r.layout || 'standard').toLowerCase(),
    };
  }).filter((c) => c.title || c.body);
}

function CustomSection({ site, section, edit }: { site: SiteData; section: CustomSectionData; edit?: EditContext }) {
  const { theme } = site;
  const id = `custom-${section.id}`;
  const centered = section.layout === 'centered' || section.layout === 'banner';
  const twoCol = section.layout === 'two-column' || section.layout === 'columns';
  const asCard = section.layout === 'card';
  const inner = (
    <>
      {section.eyebrow ? <p className="eyebrow">{String(section.eyebrow)}</p> : null}
      {section.title && (
        <h2 className="font-heading section-title mt-2 font-semibold leading-[1.08]"
          {...editableProps(`custom.${section.id}.title`, edit)}>{section.title}</h2>
      )}
      <div {...editableProps(`custom.${section.id}.body`, edit)}>
        <RichText text={section.body} className="mt-5 max-w-3xl text-[1.05rem] leading-[1.8]"
          style={{ color: 'var(--muted)', marginInline: centered ? 'auto' : undefined }} />
      </div>
      {Array.isArray(section.cards) || Array.isArray(section.items) ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {((section.cards || section.items) as any[]).map((c: any, i: number) => {
            const card = asRecord(c);
            return (
              <article key={i} className="card p-6">
                {card.title ? <h3 className="font-heading text-xl font-semibold">{String(card.title)}</h3> : null}
                {card.body || card.text || card.description ? <RichText text={String(card.body || card.text || card.description)} className="mt-3 text-[15px]" style={{ color: 'var(--muted)' }} /> : null}
                {card.url ? <a href={String(card.url)} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-medium underline">Open</a> : null}
              </article>
            );
          })}
        </div>
      ) : null}
      {section.imageUrl ? (
        <img src={assetUrl(String(section.imageUrl))} alt={section.title || ''} loading="lazy"
          className="mt-8 w-full border object-cover" style={{ borderColor: 'var(--border)', borderRadius: 'var(--radius)' }} />
      ) : null}
    </>
  );
  return (
    <section id={id} className="site-section" data-section={id} data-custom-layout={section.layout}
      style={{ paddingBlock: 'calc(var(--section-spacing) * 0.8)', ...sectionStyle(theme, id) }}>
      <Container>
        <Reveal theme={theme} sectionId={id}>
          {asCard
            ? <div className="card p-8 sm:p-10" style={{ textAlign: centered ? 'center' : undefined }}>{inner}</div>
            : twoCol
              ? <div className="grid gap-10 lg:grid-cols-2">{inner}</div>
              : <div style={{ textAlign: centered ? 'center' : undefined }}>{inner}</div>}
        </Reveal>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Shelf (site.shelf)                                                  */
/* ------------------------------------------------------------------ */
function Shelf({ site, edit }: { site: SiteData; edit?: EditContext }) {
  const { theme } = site;
  const raw = (site as AnyRecord).shelf;
  const items: AnyRecord[] = Array.isArray(raw) ? raw.map(asRecord).filter(isVisibleItem) : [];
  return (
    <section id="shelf" className="site-section" data-section="shelf"
      style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))', ...sectionStyle(theme, 'shelf'), '--layout-width': 'var(--container)' } as CSSProperties}>
      <Container>
        <SectionHeading eyebrow="Shelf" title={String(asRecord(customize(theme).widgets).shelfHeading || 'On my shelf')} theme={theme} sectionId="shelf" edit={edit} />
        {items.length === 0 ? (
          <p className="mt-8 border border-dashed p-8 text-center" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
            The shelf is empty for now — books, tools and things I am learning from will land here.
          </p>
        ) : (
          <div className="shelf-grid mt-10 grid w-full gap-5">
            {items.map((item, i) => {
              const title = String(item.title || item.name || 'Untitled');
              const cover = String(item.imageUrl || item.coverUrl || item.cover || '');
              const description = String(item.description || item.body || '');
              const note = String(item.note || '');
              const status = String(item.status || '');
              const kind = String(item.category || item.type || '');
              const byline = [item.author || item.creator, item.source]
                .filter(Boolean).map(String).join(' · ');
              const card = (
                <article className="project-card shelf-card flex h-full flex-col p-6">
                  {cover && <img src={assetUrl(cover)} alt="" loading="lazy"
                    className="mb-5 h-40 w-full border object-cover"
                    style={{ borderColor: 'var(--border)', borderRadius: 'calc(var(--radius) * 0.7)' }} />}
                  <div className="flex flex-wrap items-center gap-2">
                    {kind && <span className="shelf-kind">{kind}</span>}
                    {status && <span className="shelf-status">{status}</span>}
                  </div>
                  <h3 className="font-heading mt-3 text-[1.35rem] font-semibold leading-snug">{title}</h3>
                  {byline && <p className="mt-1.5 text-sm font-medium" style={{ color: 'var(--muted)' }}>{byline}</p>}
                  {description && <RichText text={description} className="mt-3 text-[15px]" style={{ color: 'var(--muted)' }} />}
                  {note && note !== description && (
                    <RichText text={note} className="shelf-note mt-3 text-[15px]" style={{ color: 'var(--muted)' }} />
                  )}
                  {Boolean(item.url || item.link) && (
                    <span className="text-link mt-auto inline-flex items-center gap-1.5 pt-5 text-[15px] font-medium" style={{ color: 'var(--accent)' }}>
                      Open resource <ExternalLink size={14} aria-hidden />
                    </span>
                  )}
                </article>
              );
              return (
                <Reveal key={String(item._id || item.id || title)} theme={theme} sectionId="shelf" index={i} className="h-full">
                  {item.url || item.link
                    ? <a href={String(item.url || item.link)} target="_blank" rel="noreferrer" className="block h-full">{card}</a>
                    : card}
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Guestbook (site.guestbook approved notes + POST /api/guestbook)     */
/* ------------------------------------------------------------------ */
function Guestbook({ site, preview, edit }: { site: SiteData; preview?: boolean; edit?: EditContext }) {
  const { theme } = site;
  const [burst, setBurst] = useState(0);
  const raw = (site as AnyRecord).guestbook;
  const notes: AnyRecord[] = Array.isArray(raw)
    ? raw.map(asRecord).filter((n) => isVisibleItem(n) && n.approved !== false && n.status !== 'pending')
    : [];
  const [state, setState] = useState<FormSubmitState>({ kind: 'idle' });
  const [values, setValues] = useState<GuestbookValues>(EMPTY_GUESTBOOK);
  const sending = useRef(false);
  const set = (key: keyof GuestbookValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview) { setState({ kind: 'error', text: 'Preview mode — publish and use the live site to sign the guestbook.' }); return; }
    if (sending.current) return;
    sending.current = true;
    setState({ kind: 'sending' });
    // Snapshot values before awaiting; never touch the DOM event again.
    const result = await submitGuestbook({ ...values }, apiFetch);
    sending.current = false;
    setValues(result.values); // cleared on success, preserved on error
    setState(result.state);
    if (result.state.kind === 'ok') { setBurst(Date.now()); dispatchSuccessSound(); }
  };
  return (
    <section id="guestbook" className="site-section" data-section="guestbook"
      style={{ paddingBlock: 'var(--section-pad, var(--section-spacing))', ...sectionStyle(theme, 'guestbook'), '--layout-width': 'var(--container)' } as CSSProperties}>
      <Container>
        <SectionHeading eyebrow="Guestbook" title={String(asRecord(customize(theme).widgets).guestbookHeading || 'Leave a note')} theme={theme} sectionId="guestbook" edit={edit} />
        <div className="mt-10 grid w-full min-w-0 gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            {notes.length === 0 ? (
              <p className="guestbook-empty border border-dashed p-8 text-center" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
                No notes yet — be the first to sign.
              </p>
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2">
                {notes.map((note, i) => (
                  <li key={String(note._id || note.id || i)}>
                    <Reveal theme={theme} sectionId="guestbook" index={i} className="h-full">
                      <figure className="card guestbook-note h-full p-6">
                        <RichText text={String(note.message || '')} style={{ color: 'var(--muted)' }} />
                        <figcaption className="mt-4 text-sm font-semibold">
                          — {String(note.name || 'Anonymous')}
                          {note.createdAt ? (
                            <span className="font-normal" style={{ color: 'var(--muted)' }}>
                              {' · '}{new Date(String(note.createdAt)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                          ) : null}
                        </figcaption>
                      </figure>
                    </Reveal>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Reveal theme={theme} sectionId="guestbook" index={1}>
            <form onSubmit={submit} className="card w-full min-w-0 p-7 sm:p-8" aria-label="Sign the guestbook">
              <label className="block text-sm font-medium">Your name
                <input name="name" required minLength={2} maxLength={80} className="input mt-2" placeholder="Your name" autoComplete="name" value={values.name} onChange={set('name')} />
              </label>
              <label className="mt-5 block text-sm font-medium">Message
                <textarea name="message" required minLength={2} maxLength={500} rows={4} className="input mt-2 resize-y" placeholder="Say hello…" enterKeyHint="send" value={values.message} onChange={set('message')} />
              </label>
              <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={values.website} onChange={set('website')} />
              <button type="submit" disabled={state.kind === 'sending'}
                className="btn-primary mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm disabled:opacity-60">
                <Send size={15} /> {state.kind === 'sending' ? 'Signing…' : 'Sign guestbook'}
              </button>
              <p className="mt-3 text-[13px]" style={{ color: 'var(--muted)' }}>Notes appear after a quick approval.</p>
              {state.kind === 'ok' && <Confetti burst={burst} theme={theme} />}
            {state.kind === 'ok' && (
                <p role="status" aria-live="polite" className="form-feedback form-feedback-ok mt-4 flex items-start gap-2 text-sm">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> {state.text}
                </p>
              )}
              {state.kind === 'error' && (
                <p role="alert" className="form-feedback form-feedback-error mt-4 flex items-start gap-2 text-sm">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" /> {state.text}
                </p>
              )}
            </form>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Section composition                                                 */
/* ------------------------------------------------------------------ */
function GraphBlock({ site }: { site: SiteData }) {
  const g = asRecord(customize(site.theme).graphs);
  if (g.enabled === false) return null;
  const source = String(g.source || 'skills');
  const countBy = (items: { category?: string; type?: string; issuer?: string }[], key: 'category'|'type'|'issuer') =>
    [...new Set(items.map((i) => String(i[key] || 'Other')))].map((c) => ({ label: c, value: items.filter((i) => String(i[key] || 'Other') === c).length }));
  const data = source === 'projects' ? countBy(site.projects.filter(isVisibleItem), 'category')
    : source === 'certificates' ? countBy(site.certificates.filter(isVisibleItem), 'issuer')
    : source === 'experience' ? countBy(site.experience.filter(isVisibleItem), 'type')
    : source === 'guestbook' ? [{ label: 'Approved notes', value: (Array.isArray((site as AnyRecord).guestbook) ? (site as AnyRecord).guestbook.length : 0) }]
    : countBy(site.skills.filter(isVisibleItem), 'category');
  // views/messages are private admin counts: charted in admin Graphs, never public.
  return (
    <Container className="py-10">
      <h3 className="eyebrow">{String(g.title || 'At a glance')}</h3>
      <BarChart3D theme={site.theme} title={String(g.title || 'Chart')} data={data} />
    </Container>
  );
}
type Renderer = (site: SiteData, preview: boolean, edit: EditContext) => ReactElement;
const SECTION_RENDERERS: Record<string, Renderer> = {
  hero: (site, preview, edit) => <Hero site={site} preview={preview} edit={edit} />,
  about: (site, _p, edit) => <About site={site} edit={edit} />,
  now: (site, _p, edit) => <NowSection site={site} edit={edit} />,
  skills: (site, _p, edit) => <Skills site={site} edit={edit} />,
  projects: (site, _p, edit) => <Projects site={site} edit={edit} />,
  experience: (site, _p, edit) => <Experience site={site} edit={edit} />,
  certifications: (site, _p, edit) => <Certifications site={site} edit={edit} />,
  shelf: (site, _p, edit) => <Shelf site={site} edit={edit} />,
  guestbook: (site, preview, edit) => <Guestbook site={site} preview={preview} edit={edit} />,
  contact: (site, preview, edit) => <Contact site={site} preview={preview} edit={edit} />,
};
const DARK_SECTIONS = new Set(['skills', 'contact']);

export function SiteView({ site, preview, onSelectElement, onSelectSection }: SiteViewProps) {
  const theme = site.theme;
  const t = themeAny(theme);
  const settings = asRecord(t.settings);
  const layout = asRecord(t.layout);
  const urlPreview = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).has('preview');
  const isPreview = preview ?? urlPreview;
  const edit: EditContext = {
    editable: Boolean(onSelectElement || onSelectSection),
    onSelectElement, onSelectSection,
  };
  const hidden = new Set(site.content.hiddenSections || []);
  const customs = customSections(site);
  const customById = new Map(customs.map((c) => [c.id, c]));
  const baseOrder = site.content.sectionsOrder?.length
    ? [...site.content.sectionsOrder]
    : ['hero', 'about', 'now', 'skills', 'projects', 'experience', 'certifications', 'contact'];
  // Shelf: only when data is present (empty array still shows its empty state).
  if (asRecord(customize(theme).widgets).shelfEnabled !== false && Array.isArray((site as AnyRecord).shelf) && !baseOrder.includes('shelf') && !hidden.has('shelf')) {
    const at = baseOrder.indexOf('contact');
    baseOrder.splice(at >= 0 ? at : baseOrder.length, 0, 'shelf');
  }
  // Guestbook: after contact by default, unless ordered/hidden/disabled.
  if (!baseOrder.includes('guestbook') && !hidden.has('guestbook') && settings.guestbookEnabled !== false && asRecord(customize(theme).widgets).guestbookEnabled !== false) {
    baseOrder.push('guestbook');
  }
  // Custom sections not named in the order: after their anchor, else before contact.
  for (const c of customs) {
    if (baseOrder.includes(c.id) || baseOrder.includes(`custom-${c.id}`) || hidden.has(c.id)) continue;
    const anchor = String(c.after || c.position || '');
    const at = anchor && baseOrder.includes(anchor)
      ? baseOrder.indexOf(anchor) + 1
      : (baseOrder.indexOf('contact') >= 0 ? baseOrder.indexOf('contact') : baseOrder.length);
    baseOrder.splice(at, 0, c.id);
  }
  const order = baseOrder.filter((id) =>
    !hidden.has(id) && (SECTION_RENDERERS[id] || customById.has(id) || customById.has(id.replace(/^custom-/, ''))));
  const marqueeItems = String(asRecord(customize(theme).widgets).marqueeText ?? '')
    .split(',').map((x) => x.trim()).filter(Boolean);
  // Empty marqueeText = no ribbon at all (never render an empty strip).
  const marqueeOn = (theme.marqueeEnabled ?? true) && settings.marqueeEnabled !== false && marqueeItems.length > 0;
  const marqueeBefore = order.includes('contact') ? 'contact' : order[order.length - 1];

  const renderSection = (id: string): ReactElement => {
    const custom = customById.get(id) || customById.get(id.replace(/^custom-/, ''));
    if (custom && !SECTION_RENDERERS[id]) return <CustomSection site={site} section={custom} edit={edit} />;
    return SECTION_RENDERERS[id](site, isPreview, edit);
  };

  return (
    <div className={`site-view${edit.editable ? ' is-editable' : ''}${(() => { const td = asRecord(themeAny(theme).threeD); const on = td.playfulEnabled !== false && td.performance !== 'low'; return on ? `${td.projectFan !== false ? ' playful-fan' : ''}${td.certLift !== false ? ' playful-cert' : ''}${td.buttonPress !== false ? ' playful-press' : ''}${td.wheelDepth !== false ? ' playful-wheel' : ''}${td.timelineFlip !== false ? ' playful-timeline' : ''}${td.ticketFold !== false ? ' playful-ticket' : ''}${td.paperStack !== false ? ' playful-paper' : ''}${td.galleryCarousel === true ? ' playful-carousel' : ''}` : ''; })()}`}
      data-card-layout={String(layout.cardLayout || layout.cards || 'grid')}
      data-grid-layout={String(layout.gridLayout || layout.grid || 'default')}
      data-layout-alignment={String(layout.alignment || layout.textAlign || 'left')}>
      {order.map((id) => (
        <div key={id}>
          {marqueeOn && id === marqueeBefore && (
            <div className="marquee-strip" aria-hidden>
              <Marquee theme={theme} items={marqueeItems} />
            </div>
          )}
          <div
            className={`site-section-wrap tpl-section tpl-section-${String(asRecord(asRecord(themeAny(theme).templateLibrary).sectionAssignments)[id]?.templateId || 'none')}`}
            data-section-wrap={id}
            data-template={String(asRecord(asRecord(themeAny(theme).templateLibrary).sectionAssignments)[id]?.templateId || '')}
            style={DARK_SECTIONS.has(id) ? undefined : sectionStyle(theme, id)}
            onClick={edit.editable ? (e) => {
              const target = e.target as HTMLElement;
              if (target.closest('a')) e.preventDefault();
              if (!target.closest('[data-editable]')) onSelectSection?.(id);
            } : undefined}
          >
            {asRecord(asRecord(themeAny(theme).templateLibrary).sectionAssignments)[id] && (
              <div aria-hidden className="tpl-section-layer"><span /><span /><span /></div>
            )}
            {renderSection(id)}
            {String(asRecord(customize(theme).graphs).placement || 'skills') === id && id !== 'skills' && <GraphBlock site={site} />}
          </div>
        </div>
      ))}
      {marqueeOn && order.length === 0 && (
        <div className="marquee-strip" aria-hidden><Marquee theme={theme} items={marqueeItems} /></div>
      )}
    </div>
  );
}


/**
 * Visitor sound toggle. OFF by default, no autoplay: the AudioContext is
 * created only inside this click handler. Admin theme.sound gates
 * availability/defaults; visitor volume preference persists locally.
 */
function SoundToggle({ site, on, setOn, volume, setVolume, floating }: {
  site: SiteData; on: boolean; setOn: (v: boolean) => void;
  volume: number; setVolume: (v: number) => void; floating?: boolean;
}) {
  const cfg = asRecord(themeAny(site.theme).sound);
  const [popOpen, setPopOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  useEffect(() => { configureSound(cfg); }, [site.theme]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!popOpen) return;
    const close = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return;
      if ((e.type === 'pointerdown') && wrapRef.current?.contains(e.target as Node)) return;
      setPopOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    window.addEventListener('scroll', close, { passive: true });
    const timer = window.setTimeout(() => setPopOpen(false), 6000);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
      window.removeEventListener('scroll', close);
      window.clearTimeout(timer);
    };
  }, [popOpen]);
  if (!soundAvailable()) return null; // always visible; visitor opt-in is the gate, off by default
  const persist = (v: number) => {
    try { window.localStorage.setItem('portfolio-sound', JSON.stringify({ volume: v })); } catch { /* ignore */ }
  };
  const toggle = async () => {
    if (on) { disableSound(); setOn(false); setPopOpen(false); return; }
    configureSound(cfg);
    if (await enableSound(volume)) { setOn(true); setPopOpen(true); playClick(); }
  };
  return (
    <span ref={wrapRef} className={`sound-toggle${floating ? ' sound-floating' : ''}${popOpen ? ' sound-open' : ''}`}>
      <button type="button" onClick={toggle} aria-pressed={on}
        aria-label={on ? 'Turn sound off' : 'Turn sound on'}
        title={on ? 'Sound on' : 'Sound off'}
        className={`${floating ? 'sound-fab' : 'btn-ghost sound-pill'} inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-semibold`}>
        {on ? <Volume2 size={16} /> : <VolumeX size={16} />}
        <span>{floating ? (on ? 'Sound on' : 'Sound') : (on ? 'Sound on' : 'Sound off')}</span>
      </button>
      <span className="sound-popover" role="group" aria-label="Sound volume">
        <label className="sound-volume-label" >Volume</label>
        <input type="range" min={0} max={100} value={Math.round(volume * 100)}
          aria-label="Sound volume"
          onChange={(e) => {
            const v = Number(e.target.value) / 100;
            setVolume(v); setSoundVolume(v); persist(v);
          }} />
      </span>
    </span>
  );
}

/** One-page printable résumé (screen-hidden; @media print shows only this). */
function PrintResume({ site }: { site: SiteData }) {
  const { content } = site;
  const skills = site.skills.filter(isVisibleItem);
  const categories = [...new Set(skills.map((s) => s.category))];
  const projects = site.projects.filter(isVisibleItem).slice(0, 5);
  const experience = site.experience.filter(isVisibleItem).slice(0, 5);
  return (
    <section className="print-resume" aria-hidden>
      <h1>Aranyan T.</h1>
      <p className="print-sub">{heroHeadline(site)} {heroSubheadline(site)}</p>
      <p className="print-meta">
        {content.hero.email} · {content.hero.location} · {content.hero.github} · {content.hero.linkedin}
      </p>
      <h2>About</h2>
      <p>{content.about.body}</p>
      <h2>Education</h2>
      <p><strong>{content.about.education.degree}</strong> — {content.about.education.institution}
        {content.about.education.period ? ` (${content.about.education.period})` : ''}</p>
      <h2>Skills</h2>
      {categories.map((c) => (
        <p key={c}><strong>{c}:</strong> {skills.filter((s) => s.category === c).map((s) => s.name).join(', ')}</p>
      ))}
      <h2>Projects</h2>
      <ul>
        {projects.map((p) => <li key={p.slug}><strong>{p.title}</strong> — {p.summary}</li>)}
      </ul>
      <h2>Experience &amp; Leadership</h2>
      <ul>
        {experience.map((e, i) => (
          <li key={e._id || i}><strong>{e.role}</strong>, {e.organisation}{e.period ? ` (${e.period})` : ''} — {e.description}</li>
        ))}
      </ul>
    </section>
  );
}

export default function Home({ site, onSelectElement, onSelectSection }: {
  site: SiteData; onSelectElement?: SelectHandler; onSelectSection?: SelectHandler;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [soundVol, setSoundVol] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('portfolio-sound') || '{}') as AnyRecord;
      if (typeof saved.volume === 'number') return Math.min(1, Math.max(0, saved.volume));
    } catch { /* storage unavailable */ }
    const dv = asRecord(themeAny(site.theme).sound).defaultVolume;
    return typeof dv === 'number' ? Math.min(1, Math.max(0, dv)) : 0.5;
  });
  const [active, setActive] = useState('');
  const motionOn = useMotionEnabled(site.theme);
  useButtonRipple(site.theme);
  useViewBeacon('home');
  const settings = asRecord(themeAny(site.theme).settings);
  const navEnabled = settings.navEnabled !== false && settings.showNav !== false;
  const footerText = String(settings.footerText || settings.footer || '');
  const resume = resumeSettings(site);
  const cz = customize(site.theme); const chrome = asRecord(cz.chrome); const widgets = asRecord(cz.widgets); const czMobile = asRecord(cz.mobile);

  // SEO / document settings from theme.seo + theme.settings (no photo OG).
  useEffect(() => {
    applySeo(site.theme, {
      title: `Aranyan T. — ${heroHeadline(site)}`,
      description: site.content.hero.intro,
    });
  }, [site.theme, site.content.hero.headline, site.content.hero.intro]);

  // Scroll-spy for the animated nav indicator.
  useEffect(() => {
    const sections = NAV.map(([, href]) => document.querySelector(href)).filter(Boolean) as Element[];
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(`#${e.target.id}`);
      },
      { rootMargin: '-38% 0px -55% 0px' },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [site.content.sectionsOrder, site.content.hiddenSections]);

  // Delegated UI sounds (only audible after the visitor enables sound).
  useEffect(() => {
    let lastHover = 0;
    let lastHoverEl: Element | null = null;
    const interactive = 'a, button, [role="button"], summary';
    const onOver = (e: globalThis.PointerEvent) => {
      const el = (e.target as HTMLElement).closest?.(interactive);
      if (!el || el.closest('.sound-toggle')) { lastHoverEl = null; return; }
      if (el === lastHoverEl) return; // child-to-child moves stay silent
      lastHoverEl = el;
      const now = performance.now();
      if (now - lastHover < 110) return;
      lastHover = now; playHover();
    };
    const onClick = (e: globalThis.MouseEvent) => {
      const el = (e.target as HTMLElement).closest?.(interactive) as HTMLElement | null;
      if (!el || el.closest('.sound-toggle')) return;
      const href = el.getAttribute('href') || '';
      if (href.startsWith('#')) playTransition(); else playClick();
    };
    const onSuccess = () => playSuccess();
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('click', onClick, { passive: true });
    window.addEventListener('portfolio:success', onSuccess);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('click', onClick);
      window.removeEventListener('portfolio:success', onSuccess);
    };
  }, []);

  const navigate = (hash: string) => {
    document.querySelector(hash)?.scrollIntoView({ behavior: motionOn ? 'smooth' : 'auto' });
    window.history.replaceState(null, '', hash);
  };

  return (
    <div className="relative min-h-screen">
      <AmbientBackground theme={site.theme} />
      <CustomCursor theme={site.theme} />
      <ScrollProgress theme={site.theme} />
      {chrome.showFloatingSound !== false && <span className={czMobile.hideFloatingSound ? 'hide-floating-sound-mobile' : undefined}><SoundToggle floating site={site} on={soundOn} setOn={setSoundOn} volume={soundVol} setVolume={setSoundVol} /></span>}
      {widgets.easterEggEnabled !== false && <EasterEgg />}
      {widgets.shortcutsEnabled !== false && <KeyboardShortcuts navigate={navigate} />}
      <a href="#about" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-[var(--paper)]">
        Skip to content
      </a>
      {navEnabled && (
        <header className={`site-header fixed inset-x-0 top-0 z-50 backdrop-blur-xl${chrome.navBorder === false ? '' : ' border-b'}`}
          style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg) 82%, transparent)' }}>
          <Container>
            <nav className="site-nav flex items-center justify-between py-3.5" aria-label="Primary">
              {chrome.showBrandMark !== false ? <a href="#hero" aria-label="Back to top" className="brand-mark" /> : <span />}
              <div className="hidden items-center gap-7 text-sm md:flex">
                {NAV.map(([label, href]) => (
                  <a key={href} href={href} aria-current={active === href ? 'true' : undefined}
                    className="nav-link transition hover:text-[var(--text)]"
                    style={{ color: active === href ? 'var(--text)' : 'var(--muted)' }}>
                    {label}
                    {active === href && (
                      motionOn
                        ? <motion.span layoutId="nav-indicator" className="nav-indicator" aria-hidden
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
                        : <span className="nav-indicator" aria-hidden />
                    )}
                  </a>
                ))}
                {chrome.showNavSound !== false && <SoundToggle site={site} on={soundOn} setOn={setSoundOn} volume={soundVol} setVolume={setSoundVol} />}
                {chrome.showNavContact !== false && <Magnetic theme={site.theme}>
                  <a href="#contact" className="btn-primary px-4 py-2 text-[14px]">Contact Me</a>
                </Magnetic>}
              </div>
              <div className="flex items-center gap-2 md:hidden">
                <SoundToggle site={site} on={soundOn} setOn={setSoundOn} volume={soundVol} setVolume={setSoundVol} />
                <button className="btn-ghost px-3 py-2 text-sm" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
                  Menu <ChevronDown size={15} className="inline" />
                </button>
              </div>
            </nav>
            {menuOpen && (
              <div className="flex flex-col gap-1 border-t py-3 md:hidden" style={{ borderColor: 'var(--border)' }}>
                {NAV.map(([label, href]) => (
                  <a key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={active === href ? 'true' : undefined}
                    className="px-2 py-2.5 text-[15px] hover:underline"
                    style={{ color: active === href ? 'var(--text)' : undefined }}>{label}</a>
                ))}
              </div>
            )}
          </Container>
        </header>
      )}
      <main className="relative z-10">
        <SiteView site={site} onSelectElement={onSelectElement} onSelectSection={onSelectSection} />
      </main>
      <PrintResume site={site} />
      {settings.showFooter !== false && (
        <footer className="site-footer relative z-10 border-t" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg-2) 72%, transparent)' }}>
          <Container className="flex flex-col items-center justify-between gap-4 text-sm sm:flex-row" >
            {asRecord(themeAny(site.theme).threeD).footerMonogram !== false && (
              <span aria-hidden className="footer-monogram font-heading">AT.</span>
            )}
            <p style={{ color: 'var(--muted)', textAlign: (chrome.footerAlign as any) || 'left' }} data-editable="footer.text">
              {footerText || `© ${new Date().getFullYear()} Aranyan T.`}
              {resumeIn(site, 'footer') && (
                <> · <a href={assetUrl(resume.url)} download className="text-link">{resume.buttonText}</a></>
              )}
              {chrome.showPrintResume !== false && <>{' · '}<button type="button" onClick={() => window.print()} className="text-link">Print résumé</button></>}
              {chrome.showShortcutsHint !== false && <>{' · '}<span>{'Press '}<kbd className="shortcut-key">?</kbd>{' for shortcuts'}</span></>}
            </p>
            <div className="flex items-center gap-3">
              {chrome.showFooterSound !== false && <SoundToggle site={site} on={soundOn} setOn={setSoundOn} volume={soundVol} setVolume={setSoundVol} />}
              <a href={site.content.hero.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="btn-ghost p-2.5"><Github size={16} /></a>
              <a href={site.content.hero.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="btn-ghost p-2.5"><Linkedin size={16} /></a>
              <a href={`mailto:${site.content.hero.email}`} aria-label="Email" className="btn-ghost p-2.5"><Mail size={16} /></a>
            </div>
          </Container>
        </footer>
      )}
    </div>
  );
}
