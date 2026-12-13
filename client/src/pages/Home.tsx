import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight, Award, Briefcase, ChevronDown, Download, ExternalLink, Github, GraduationCap,
  Linkedin, Mail, MapPin, Send, CheckCircle2, AlertCircle, X,
} from 'lucide-react';
import type { SiteData, Project } from '../lib/types';
import { apiFetch, assetUrl } from '../lib/api';
import { AmbientBackground, CharReveal, Container, CustomCursor, Magnetic, Marquee, Reveal, ScrollProgress, SectionHeading, Tilt, useButtonRipple, useMotionEnabled } from '../components/ui';

const NAV = [
  ['About', '#about'], ['Skills', '#skills'], ['Projects', '#projects'],
  ['Leadership', '#experience'], ['Certificates', '#certifications'], ['Contact', '#contact'],
] as const;

export function ProjectCard({ project, theme, index }: { project: Project; theme: SiteData['theme']; index: number }) {
  return (
    <Reveal theme={theme} variant="card" delay={Math.min(index * 0.09, 0.36)} className="h-full">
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
          <p className="mt-3 flex-1" style={{ color: 'var(--muted)' }}>{project.summary}</p>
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

function Hero({ site, preview }: { site: SiteData; preview?: boolean }) {
  const { content, theme } = site;
  const reduce = useReducedMotion();
  const animate = theme.animationsEnabled && !reduce && !preview;
  return (
    <section id="hero" className="relative overflow-hidden">
      {(theme.imageBlendEnabled ?? true) && (
        <div aria-hidden className="hero-blend" style={{
          opacity: theme.imageBlendOpacity ?? 0.32,
          width: `min(${theme.imageBlendSize ?? 62}%, 760px)`,
          left: `${theme.imageBlendPosition ?? 78}%`,
        }}>
          <img src={assetUrl('/profile.png')} alt="" />
        </div>
      )}
      <Container className="relative z-10 pb-24 pt-36 lg:pt-44">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
        <motion.p initial={animate ? { opacity: 0, y: 12 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="eyebrow">
          {content.hero.eyebrow}
        </motion.p>
        <h1 className="font-heading mt-8 font-semibold leading-[0.95] tracking-tight"
          style={{ fontSize: 'clamp(3.2rem, 11vw, var(--hero-size, 125px))' }}>
          {(theme.heroAnimation || 'chars') === 'chars' && animate
            ? <CharReveal text={content.hero.headline} theme={theme} animate={animate} />
            : <motion.span initial={animate && theme.heroAnimation !== 'none' ? { opacity: 0, y: theme.heroAnimation === 'words' ? 24 : 0 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="inline-block">{content.hero.headline}</motion.span>}
        </h1>
        <motion.p initial={animate ? { opacity: 0, y: 16 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25 }}
          className="font-heading mt-8 max-w-3xl text-2xl font-medium leading-snug sm:text-[2rem]" style={{ color: 'var(--accent)' }}>
          {content.hero.subheadline}
        </motion.p>
        <motion.p initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.4 }}
          className="mt-6 max-w-2xl text-[1.05rem]" style={{ color: 'var(--muted)' }}>
          {content.hero.intro}
        </motion.p>
        <motion.div initial={animate ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.55 }}
          className="mt-10 flex flex-wrap items-center gap-3">
          <Magnetic theme={theme}>
            <a href="#projects" className="btn-primary inline-flex items-center gap-2 px-6 py-3 text-[15px]">Explore Projects <ArrowRight size={16} /></a>
          </Magnetic>
          <Magnetic theme={theme}>
            <a href="#contact" className="btn-ghost inline-flex items-center gap-2 px-6 py-3 text-[15px] font-medium"><Mail size={16} /> Contact Me</a>
          </Magnetic>
          <a href={content.hero.github} target="_blank" rel="noreferrer" aria-label="Aranyan on GitHub" className="btn-ghost inline-flex p-3"><Github size={18} /></a>
          <a href={content.hero.linkedin} target="_blank" rel="noreferrer" aria-label="Aranyan on LinkedIn" className="btn-ghost inline-flex p-3"><Linkedin size={18} /></a>
        </motion.div>
        </div>
        {(theme.idCardEnabled ?? true) && (
          <motion.div initial={animate ? { opacity: 0, y: 28, rotate: 4 } : false} animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.35, ease: [0.22, 1, 0.36, 1] }} className="id-card-wrap mx-auto lg:mx-0">
            <div className="id-card" style={{ '--id-tilt': `${theme.idCardTilt ?? 6}deg` } as CSSProperties}>
              <div className="id-card-band">
                <span>SRM · Tiruchirappalli</span><span aria-hidden className="id-chip" />
              </div>
              <img src={assetUrl('/profile.png')} alt="Aranyan T." className="id-card-photo" />
              <p className="font-heading id-card-name">{content.hero.headline}</p>
              <p className="id-card-role">B.Tech CSE — Big Data Analytics</p>
              <p className="id-card-meta">SRM Institute of Science and Technology · Class of 2027</p>
              <div className="id-card-foot">
                <span aria-hidden className="id-barcode" />
                <span>AI · ML · Big Data</span>
              </div>
            </div>
          </motion.div>
        )}
        </div>
      </Container>
    </section>
  );
}

function About({ site }: { site: SiteData }) {
  const { content, theme } = site;
  return (
    <section id="about" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <SectionHeading eyebrow="About" title={content.about.heading} theme={theme} />
        <div className="mt-12 grid gap-12 lg:grid-cols-[1.3fr_0.7fr]">
          <Reveal theme={theme}>
            <p className="max-w-2xl text-[1.08rem] leading-[1.8]" style={{ color: 'var(--muted)' }}>{content.about.body}</p>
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
          <Reveal theme={theme} delay={0.1}>
            <aside className="card p-7 lg:mt-2">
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

function SkillsWheel({ categories, skills, theme }: {
  categories: string[]; skills: SiteData['skills']; theme: SiteData['theme'];
}) {
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(0);
  const [angle, setAngle] = useState(0);
  const state = useRef({ angle: 0, velocity: 0, dragging: false, paused: false, lastPointerAngle: 0, lastTime: 0 });
  const wheelRef = useRef<HTMLDivElement>(null);
  const dir = theme.skillsWheelDirection === 'counterclockwise' ? -1 : 1;
  const speed = theme.skillsWheelSpeed ?? 1;

  useEffect(() => {
    if (reduce || !theme.animationsEnabled) return;
    let raf = 0; let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - prev); prev = now;
      const s = state.current;
      if (!s.dragging) {
        if (Math.abs(s.velocity) > 0.002) { s.angle += s.velocity * dt; s.velocity *= Math.pow(0.0015, dt / 1000); }
        else if (!s.paused) s.angle += dir * speed * 0.012 * dt;
        setAngle(s.angle);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce, theme.animationsEnabled, dir, speed]);

  const pointerAngle = (e: React.PointerEvent) => {
    const r = wheelRef.current?.getBoundingClientRect();
    if (!r) return 0;
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  const onDown = (e: React.PointerEvent) => {
    state.current.dragging = true; state.current.velocity = 0;
    state.current.lastPointerAngle = pointerAngle(e); state.current.lastTime = performance.now();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = state.current;
    if (!s.dragging) return;
    const a = pointerAngle(e);
    let delta = a - s.lastPointerAngle;
    if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
    const now = performance.now();
    s.velocity = delta / Math.max(1, now - s.lastTime);
    s.angle += delta; s.lastPointerAngle = a; s.lastTime = now;
    setAngle(s.angle);
  };
  const onUp = () => { state.current.dragging = false; };

  const cat = categories[selected] || categories[0];
  return (
    <div className="mt-12 grid items-center gap-10 lg:grid-cols-[auto_minmax(0,1fr)]">
      <div ref={wheelRef} className="skills-wheel mx-auto" role="group" aria-label="Skills wheel — drag to spin, select a category"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onMouseEnter={() => { state.current.paused = true; }} onMouseLeave={() => { state.current.paused = false; }}
        onTouchStart={() => { state.current.paused = true; }} onTouchEnd={() => { state.current.paused = false; }}>
        <div className="skills-wheel-ring" aria-hidden />
        <div className="skills-wheel-hub" aria-hidden>
          <span className="font-heading">A<span style={{ color: 'var(--accent)' }}>.</span></span>
        </div>
        {categories.map((category, i) => {
          const a = (angle + i * (360 / categories.length) - 90) * Math.PI / 180;
          const x = 50 + 41 * Math.cos(a); const y = 50 + 41 * Math.sin(a);
          return (
            <button key={category} type="button" aria-pressed={selected === i}
              onClick={() => setSelected(i)}
              className={`skills-wheel-node${selected === i ? ' is-selected' : ''}`}
              style={{ left: `${x}%`, top: `${y}%`, '--node-accent': WHEEL_ACCENTS[i % 4] } as CSSProperties}>
              {category}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        <p className="eyebrow" style={{ color: WHEEL_ACCENTS[selected % 4] }}>Selected category</p>
        <h3 className="font-heading mt-2 text-3xl font-semibold">{cat}</h3>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${cat} skills`}>
          {skills.filter((sk) => sk.category === cat).map((sk) => <li key={sk._id || sk.name} className="chip">{sk.name}</li>)}
        </ul>
        <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Choose skill category">
          {categories.map((category, i) => (
            <button key={category} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}
              className={selected === i ? 'btn-primary px-4 py-2 text-[13px]' : 'btn-ghost px-4 py-2 text-[13px] font-medium'}>{category}</button>
          ))}
        </div>
        <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>Drag the wheel to spin it — it pauses while you hover or touch it.</p>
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
    const id = setInterval(() => setChars((c) => (c >= full.length ? c : c + 2)), 24);
    return () => clearInterval(id);
  }, [reduce, theme.animationsEnabled, paused, full.length]);
  if (!(theme.terminalEnabled ?? true)) return null;
  return (
    <div className="terminal mt-10" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="terminal-bar" aria-hidden><span /><span /><span /><em>aranyan@portfolio</em></div>
      <pre aria-label={full}>{full.slice(0, chars)}<span aria-hidden className="terminal-caret">▌</span></pre>
    </div>
  );
}

function NowSection({ site }: { site: SiteData }) {
  const { content, theme } = site;
  const now = content.now || { heading: 'Currently exploring', body: '' };
  return (
    <section id="now" style={{ paddingBlock: 'calc(var(--section-spacing) * 0.55)' }}>
      <Container>
        <Reveal theme={theme}>
          <div className="now-card card p-8 sm:p-10">
            <p className="eyebrow">Now</p>
            <h2 className="font-heading mt-2 text-3xl font-semibold">{now.heading}</h2>
            <p className="mt-4 max-w-3xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--muted)' }}>{now.body}</p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

function Skills({ site }: { site: SiteData }) {
  const { skills, theme } = site;
  const reduce = useReducedMotion();
  const showWheel = (theme.skillsWheelEnabled ?? true) && !reduce;
  const categories = useMemo(() => [...new Set(skills.map((sk) => sk.category))], [skills]);
  return (
    <section id="skills" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <SectionHeading eyebrow="Skills" title="What I work with" theme={theme} />
        {skills.length === 0 ? (
          <p className="mt-8 border p-8 text-center" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Skills will appear here soon.</p>
        ) : showWheel ? (
          <SkillsWheel categories={categories} skills={skills} theme={theme} />
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {categories.map((category, i) => (
              <Reveal key={category} theme={theme} delay={Math.min(i * 0.06, 0.24)}>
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
      </Container>
    </section>
  );
}

function Projects({ site }: { site: SiteData }) {
  const { projects, theme } = site;
  const categories = useMemo(() => [...new Set(projects.map((p) => p.category))], [projects]);
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState<'featured' | 'az' | 'za'>('featured');
  const visible = projects
    .filter((p) => filter === 'All' || p.category === filter)
    .sort((a, b) => sort === 'az' ? a.title.localeCompare(b.title) : sort === 'za' ? b.title.localeCompare(a.title) : Number(b.featured) - Number(a.featured) || a.order - b.order);
  return (
    <section id="projects" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="Projects" title="Selected projects" theme={theme} />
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
          <div className="projects-grid mt-8" style={{ '--cols': theme.gridColumns || 2 } as CSSProperties}>
            {visible.map((p, i) => <ProjectCard key={p.slug} project={p} theme={theme} index={i} />)}
          </div>
        )}
      </Container>
    </section>
  );
}

function Experience({ site }: { site: SiteData }) {
  const { experience, theme } = site;
  const leadership = experience.filter((e) => /leadership|organiser|organizer|core team/i.test(`${e.type} ${e.role}`));
  const rest = experience.filter((e) => !leadership.includes(e));
  const renderList = (items: typeof experience) => (
    <div className="mt-10 max-w-3xl space-y-10">
      {items.map((e, i) => (
        <Reveal key={e._id || `${e.role}-${e.organisation}`} theme={theme} delay={i * 0.04}>
          <article className="border-l pl-6 sm:pl-8" style={{ borderColor: 'var(--border)' }}>
            <p className="eyebrow flex flex-wrap items-center gap-2">
              <Briefcase size={14} aria-hidden /> {e.type}{e.period ? ` · ${e.period}` : ''}
            </p>
            <h3 className="font-heading mt-2 text-[1.55rem] font-semibold leading-tight">{e.role}</h3>
            <p className="mt-1" style={{ color: 'var(--muted)' }}>{e.organisation}</p>
            <p className="mt-3 max-w-2xl" style={{ color: 'var(--muted)' }}>{e.description}</p>
          </article>
        </Reveal>
      ))}
    </div>
  );
  return (
    <section id="experience" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <SectionHeading eyebrow="Leadership" title="Leadership & event organisation" theme={theme} />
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
            <SectionHeading eyebrow="Experience" title="Internships" theme={theme} />
            {renderList(rest)}
          </div>
        )}
      </Container>
    </section>
  );
}

function Certifications({ site }: { site: SiteData }) {
  const { certificates, theme } = site;
  const [selected, setSelected] = useState<(typeof certificates)[number] | null>(null);
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);
  return (
    <section id="certifications" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container>
        <SectionHeading eyebrow="Certificates" title="Certificates" theme={theme} />
        {certificates.length === 0 ? (
          <p className="mt-8 border p-8 text-center" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>Certificates will appear here soon.</p>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {certificates.map((c, i) => (
              <Reveal key={c._id || c.title} theme={theme} delay={Math.min(i * 0.04, 0.24)}>
                <article className="project-card cert-polaroid p-6">
                  <Award size={20} style={{ color: 'var(--accent-2)' }} aria-hidden />
                  <h3 className="font-heading mt-4 text-[1.35rem] font-semibold leading-snug">{c.title}</h3>
                  <p className="mt-1" style={{ color: 'var(--muted)' }}>{c.issuer}{c.year ? ` · ${c.year}` : ''}</p>
                  <div className="mt-5 flex flex-wrap gap-5 text-[15px] font-medium">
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
          <div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 px-5" role="dialog" aria-modal="true" aria-label={selected.title}
            onClick={() => setSelected(null)}>
            <div className="card w-full max-w-lg p-8" style={{ background: 'var(--bg-2)' }} onClick={(e) => e.stopPropagation()}>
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

function Contact({ site, preview }: { site: SiteData; preview?: boolean }) {
  const { content, theme } = site;
  const [state, setState] = useState<{ kind: 'idle' | 'sending' | 'ok' | 'error'; text?: string }>({ kind: 'idle' });
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview) { setState({ kind: 'error', text: 'Preview mode — publish and use the live site to send messages.' }); return; }
    const form = new FormData(e.currentTarget);
    setState({ kind: 'sending' });
    try {
      const r = await apiFetch<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: form.get('name'), email: form.get('email'),
          subject: form.get('subject') || '', message: form.get('message'), website: form.get('website') || '',
        }),
      });
      setState({ kind: 'ok', text: r.message });
      e.currentTarget.reset();
    } catch (err) {
      setState({ kind: 'error', text: err instanceof Error ? err.message : 'Could not send. Please email me directly.' });
    }
  };
  return (
    <section id="contact" style={{ paddingBlock: 'var(--section-spacing)' }}>
      <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading eyebrow="Contact" title={content.contact.heading} theme={theme} />
          <Reveal theme={theme} delay={0.08}>
            <p className="mt-6 max-w-md" style={{ color: 'var(--muted)' }}>{content.contact.body}</p>
            <div className="mt-8 space-y-3 text-sm">
              <a href={`mailto:${content.hero.email}`} className="flex items-center gap-3 hover:underline"><Mail size={16} style={{ color: 'var(--accent-2)' }} /> {content.hero.email}</a>
              <a href={content.hero.github} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><Github size={16} style={{ color: 'var(--accent-2)' }} /> github.com/Aranyan5</a>
              <a href={content.hero.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><Linkedin size={16} style={{ color: 'var(--accent-2)' }} /> linkedin.com/in/aranyan-t</a>
              <p className="flex items-center gap-3" style={{ color: 'var(--muted)' }}><MapPin size={16} style={{ color: 'var(--accent-2)' }} /> {content.hero.location}</p>
            </div>
            {content.hero.resumes.length > 0 && (
              <div className="mt-10">
                <a href={assetUrl(content.hero.resumes[0].url)} download className="btn-primary inline-flex items-center gap-2 px-6 py-3 text-[15px]">
                  <Download size={16} aria-hidden /> Download Resume PDF
                </a>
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
        <Reveal theme={theme} delay={0.12}>
          <div className="contact-glow">
          <form onSubmit={submit} className="card contact-ticket relative p-7 sm:p-9" aria-label="Contact form">
            <div aria-hidden className="ticket-head"><span>Boarding pass · Contact</span><span>SRM → Your inbox</span></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium">Your name
                <input name="name" required minLength={2} maxLength={120} className="input mt-2" placeholder="Jane Recruiter" autoComplete="name" />
              </label>
              <label className="block text-sm font-medium">Email
                <input name="email" type="email" required maxLength={200} className="input mt-2" placeholder="you@company.com" autoComplete="email" />
              </label>
            </div>
            <label className="mt-5 block text-sm font-medium">Subject
              <input name="subject" maxLength={200} className="input mt-2" placeholder="Internship opportunity" />
            </label>
            <label className="mt-5 block text-sm font-medium">Message
              <textarea name="message" required minLength={10} maxLength={5000} rows={5} className="input mt-2 resize-y" placeholder="Tell me about the role or project…" />
            </label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <div className="mt-6">
              <Magnetic theme={theme}>
                <button type="submit" disabled={state.kind === 'sending'} className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm disabled:opacity-60">
                  <Send size={16} /> {state.kind === 'sending' ? 'Sending…' : 'Send message'}
                </button>
              </Magnetic>
            </div>
            {state.kind === 'ok' && (
              <p role="status" className="mt-4 flex items-start gap-2 text-sm" style={{ color: 'var(--accent)' }}><CheckCircle2 size={17} className="mt-0.5 shrink-0" /> {state.text}</p>
            )}
            {state.kind === 'error' && (
              <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-red-300"><AlertCircle size={17} className="mt-0.5 shrink-0" /> {state.text}</p>
            )}
          </form>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

const SECTION_RENDERERS: Record<string, (site: SiteData, preview?: boolean) => ReactElement> = {
  hero: (site, preview) => <Hero site={site} preview={preview} />,
  about: (site) => <About site={site} />,
  now: (site) => <NowSection site={site} />,
  skills: (site) => <Skills site={site} />,
  projects: (site) => <Projects site={site} />,
  experience: (site) => <Experience site={site} />,
  certifications: (site) => <Certifications site={site} />,
  contact: (site, preview) => <Contact site={site} preview={preview} />,
};

export function SiteView({ site, preview }: { site: SiteData; preview?: boolean }) {
  const order = site.content.sectionsOrder?.length ? site.content.sectionsOrder : Object.keys(SECTION_RENDERERS);
  const hidden = new Set(site.content.hiddenSections || []);
  return (
    <>
      {order.filter((s) => SECTION_RENDERERS[s] && !hidden.has(s)).map((s) => (
        <div key={s}>
          {SECTION_RENDERERS[s](site, preview)}
          {s === 'hero' && (site.theme.marqueeEnabled ?? true) && (
            <div className="marquee-strip" aria-hidden>
              <Marquee theme={site.theme} items={['Python', 'Apache Spark', 'Machine Learning', 'FastAPI', 'SQL', 'MongoDB', 'XGBoost', 'Big Data']} />
            </div>
          )}
        </div>
      ))}
    </>
  );
}

export default function Home({ site }: { site: SiteData }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState('');
  const motionOn = useMotionEnabled(site.theme);
  useButtonRipple(site.theme);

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

  return (
    <div className="relative min-h-screen">
      <AmbientBackground theme={site.theme} />
      <CustomCursor theme={site.theme} />
      <ScrollProgress theme={site.theme} />
      <a href="#about" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--text)] focus:px-4 focus:py-2 focus:text-black">
        Skip to content
      </a>
      <header className="fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg) 72%, transparent)' }}>
        <Container>
          <nav className="flex items-center justify-between py-3.5" aria-label="Primary">
            <a href="#hero" aria-label="Back to top" className="flex h-9 w-9 items-center justify-center border font-heading text-sm font-semibold" style={{ borderColor: 'var(--border)', borderRadius: 10 }}>A</a>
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
              <Magnetic theme={site.theme}>
                <a href="#contact" className="btn-primary px-4 py-2 text-[14px]">Contact Me</a>
              </Magnetic>
            </div>
            <button className="btn-ghost px-3 py-2 text-sm md:hidden" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
              Menu <ChevronDown size={15} className="inline" />
            </button>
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
      <main className="relative z-10">
        <SiteView site={site} />
      </main>
      <footer className="relative z-10 border-t" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg) 80%, transparent)' }}>
        <Container className="flex flex-col items-center justify-between gap-4 py-10 text-sm sm:flex-row">
          <p style={{ color: 'var(--muted)' }}>
            © {new Date().getFullYear()} Aranyan T.
            {site.content.hero.resumes[0] && (
              <> · <a href={assetUrl(site.content.hero.resumes[0].url)} download className="text-link">Download Resume PDF</a></>
            )}
          </p>
          <div className="flex gap-3">
            <a href={site.content.hero.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="btn-ghost p-2.5"><Github size={16} /></a>
            <a href={site.content.hero.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="btn-ghost p-2.5"><Linkedin size={16} /></a>
            <a href={`mailto:${site.content.hero.email}`} aria-label="Email" className="btn-ghost p-2.5"><Mail size={16} /></a>
          </div>
        </Container>
      </footer>
    </div>
  );
}
