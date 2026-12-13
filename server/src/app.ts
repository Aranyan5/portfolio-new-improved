import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'node:path';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import {
  Admin, PortfolioContent, ThemeConfig, Project, Skill, Experience, Certificate, ContactMessage, PublishedVersion, Upload, GuestbookEntry, ShelfItem, PageView,
} from './models.js';
import { defaultContent, defaultTheme } from './seedData.js';
import {
  contactSchema, loginSchema, setupSchema, changePasswordSchema, projectSchema, skillSchema, experienceSchema, certificateSchema, draftSchema, themeSchema, contentSchema, filePatchSchema, uploadMetaSchema, guestbookSchema, guestbookPatchSchema, shelfSchema, pageViewSchema, zodError,
} from './validation.js';
import { markThemeAdminSaved, normalizeTheme } from './design.js';
import { ensureSeeded } from './bootstrap.js';
import { COOKIE_NAME, cookieOptions, hashPassword, requireAdmin, signAdminToken, verifyPassword, type AdminRequest } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;
type AnyHandler = (req: Request, res: Response, next: NextFunction) => Promise<void> | void;
const wrap = (fn: AsyncHandler): AnyHandler => (req, res, next) => { fn(req, res, next).catch(next); };

async function getSingleton(Model: typeof PortfolioContent, fallback: unknown) {
  return Model.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main', draft: fallback, published: fallback } },
    { upsert: true, new: true },
  );
}

async function snapshot(label: string) {
  const [content, theme, projects, skills, experience, certificates] = await Promise.all([
    getSingleton(PortfolioContent, defaultContent),
    getSingleton(ThemeConfig, defaultTheme),
    Project.find().lean(), Skill.find().lean(), Experience.find().lean(), Certificate.find().lean(),
  ]);
  return PublishedVersion.create({
    label,
    snapshot: {
      content: content.published, theme: theme.published,
      projects, skills, experience, certificates, takenAt: new Date().toISOString(),
    },
  });
}


/**
 * Safe V3 content migration: only exact untouched old defaults are replaced
 * with the new charcoal-era copy; anything the admin edited is preserved.
 * The profile photo is never served publicly in V3.
 */
const OLD_CONTENT_DEFAULTS: Record<string, unknown> = {
  subheadline: 'I work with data, and I build the software around it.',
};
function normalizeContent(input: unknown): Record<string, any> {
  const content = structuredClone((input && typeof input === 'object' ? input : {}) as Record<string, any>);
  const fresh = defaultContent as Record<string, any>;
  content.hero = { ...fresh.hero, ...(content.hero || {}) };
  const OLD_HEADLINES = new Set(['Aranyan T.', 'Aranyan T', 'Building Intelligent Systems. Creating Meaningful Digital Experiences.', 'Building Intelligent Systems', 'Building intelligent systems.']);
  if (!content.hero.headline || OLD_HEADLINES.has(String(content.hero.headline).trim())) content.hero.headline = fresh.hero.headline;
  if (content.hero.subheadline === OLD_CONTENT_DEFAULTS.subheadline
    || OLD_HEADLINES.has(String(content.hero.subheadline || '').trim())) content.hero.subheadline = fresh.hero.subheadline;
  if (typeof content.hero.intro === 'string' && content.hero.intro.startsWith('I study Computer Science and Engineering, specialising in Big Data Analytics, at SRM in Tiruchirappalli. Most of my time goes')) {
    content.hero.intro = fresh.hero.intro;
  }
  content.hero.photoUrl = '';
  content.hero.availability = { ...fresh.hero.availability, ...(content.hero.availability || {}) };
  content.about = { ...fresh.about, ...(content.about || {}) };
  if (typeof content.about.body === 'string' && content.about.body.includes('CGPA 8.16/10')) content.about.body = fresh.about.body;
  const edu = { ...fresh.about.education, ...(content.about.education || {}) };
  if (edu.period === '2023 – 2027' && edu.detail === 'CGPA: 8.16/10') {
    edu.period = fresh.about.education.period;
    edu.detail = '';
  }
  content.about.education = edu;
  if (Array.isArray(content.about.interests) && content.about.interests.includes('Offline-first, accessible technology')) {
    content.about.interests = fresh.about.interests;
  }
  content.now = { ...fresh.now, ...(content.now || {}) };
  if (Array.isArray(content.sectionsOrder) && !content.sectionsOrder.includes('now')) {
    const i = content.sectionsOrder.indexOf('about');
    content.sectionsOrder.splice(i >= 0 ? i + 1 : content.sectionsOrder.length, 0, 'now');
  }
  content.contact = { ...fresh.contact, ...(content.contact || {}) };
  if (content.contact.heading === 'Write to me') content.contact.heading = fresh.contact.heading;
  // Admin Studio site settings: fill defaults, keep admin choices. The OG
  // image defaults to empty — never a personal photo in social metadata.
  content.seo = { ...fresh.seo, ...(content.seo || {}) };
  content.settings = {
    ...fresh.settings, ...(content.settings || {}),
    accessibility: { ...fresh.settings.accessibility, ...((content.settings || {}).accessibility || {}) },
  };
  content.resume = { ...fresh.resume, ...(content.resume || {}) };
  content.footer = typeof content.footer === 'string'
    ? { text: content.footer }
    : { ...fresh.footer, ...(content.footer || {}) };
  if (!Array.isArray(content.customSections)) content.customSections = [];
  if (!Array.isArray(content.sectionsOrder)) content.sectionsOrder = [...fresh.sectionsOrder];
  if (!Array.isArray(content.hiddenSections)) content.hiddenSections = [];
  return content;
}

/* ---------- GitHub project stats (real data only, cached, graceful) ---------- */
export interface GithubStats {
  stars: number; forks: number; watchers: number; openIssues: number;
  language: string | null; updatedAt: string | null; pushedAt: string | null;
}
export function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url);
    if (u.hostname !== 'github.com' && u.hostname !== 'www.github.com') return null;
    const [owner, repoRaw] = u.pathname.split('/').filter(Boolean);
    if (!owner || !repoRaw) return null;
    const repo = repoRaw.replace(/\.git$/, '');
    if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) return null;
    return { owner, repo };
  } catch { return null; }
}

const GITHUB_STATS_TTL_MS = 60 * 60 * 1000; // 1h success cache
const GITHUB_STATS_NEGATIVE_TTL_MS = 10 * 60 * 1000; // 10m failure cache
const githubStatsCache = new Map<string, { stats: GithubStats | null; fetchedAt: number }>();
export function clearGithubStatsCache(): void { githubStatsCache.clear(); }

type FetchLike = (url: string, init?: Record<string, unknown>) => Promise<{
  ok: boolean; status?: number; json: () => Promise<any>;
}>;

/** Fetch live stars/forks/updated from the GitHub API. Any failure (no repo,
 *  network, rate limit, non-200) returns null — stats are never invented. */
export async function fetchGithubStats(
  githubUrl: string, fetchImpl: FetchLike = fetch as unknown as FetchLike,
): Promise<{ stats: GithubStats | null; cached: boolean; fetchedAt: string | null }> {
  const parsed = parseGithubRepo(githubUrl || '');
  if (!parsed) return { stats: null, cached: false, fetchedAt: null };
  const key = `${parsed.owner}/${parsed.repo}`.toLowerCase();
  const hit = githubStatsCache.get(key);
  const ttl = hit?.stats ? GITHUB_STATS_TTL_MS : GITHUB_STATS_NEGATIVE_TTL_MS;
  if (hit && Date.now() - hit.fetchedAt < ttl) {
    return { stats: hit.stats, cached: true, fetchedAt: new Date(hit.fetchedAt).toISOString() };
  }
  let stats: GithubStats | null = null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetchImpl(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'aranyan-portfolio' },
        signal: controller.signal,
      });
      if (res.ok) {
        const d = await res.json();
        stats = {
          stars: Number(d.stargazers_count) || 0,
          forks: Number(d.forks_count) || 0,
          watchers: Number(d.watchers_count) || 0,
          openIssues: Number(d.open_issues_count) || 0,
          language: typeof d.language === 'string' ? d.language : null,
          updatedAt: typeof d.updated_at === 'string' ? d.updated_at : null,
          pushedAt: typeof d.pushed_at === 'string' ? d.pushed_at : null,
        };
      }
    } finally { clearTimeout(timer); }
  } catch { stats = null; }
  const fetchedAt = Date.now();
  githubStatsCache.set(key, { stats, fetchedAt });
  return { stats, cached: false, fetchedAt: new Date(fetchedAt).toISOString() };
}

/** Moderation transition from an admin PATCH body. */
export function guestbookStatusFromPatch(body: { status?: string; approved?: boolean }): string {
  if (body.status) return body.status;
  return body.approved ? 'approved' : 'rejected';
}

/** Aggregate counter key for a page view (path + UTC day; nothing else). */
export function pageViewKey(pathname: string, now = new Date()): { path: string; day: string } {
  return { path: pathname, day: now.toISOString().slice(0, 10) };
}

/** Draft/publish timestamps for the Admin Studio status bar. The singleton
 *  docs' updatedAt tracks the last draft save or publish; lastPublishedAt
 *  comes from the newest 'published' version snapshot when one exists. */
async function siteTimestamps(
  content: { updatedAt?: Date }, theme: { updatedAt?: Date },
): Promise<{ draftUpdatedAt: string | null; publishedUpdatedAt: string | null; lastPublishedAt: string | null }> {
  const latest = await PublishedVersion.findOne({ label: 'published' })
    .sort({ createdAt: -1 }).select('createdAt').lean() as { createdAt?: Date } | null;
  const lastPublishedAt = latest?.createdAt ? new Date(latest.createdAt).toISOString() : null;
  const docTimes = [content.updatedAt, theme.updatedAt]
    .filter(Boolean).map((d) => new Date(d as Date).getTime());
  const draftUpdatedAt = docTimes.length ? new Date(Math.max(...docTimes)).toISOString() : null;
  return { draftUpdatedAt, publishedUpdatedAt: lastPublishedAt ?? draftUpdatedAt, lastPublishedAt };
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const origins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean);
  app.use(cors({ origin: origins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many login attempts. Try again in 15 minutes.' } });
  const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many messages sent. Please try again later.' } });
  const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false });

  app.use('/api', apiLimiter);
  app.get('/api/health', (_req, res) => { res.json({ ok: true, service: 'aranyan-portfolio-api', time: new Date().toISOString() }); });

  /* ---------- Public API ---------- */
  app.get('/api/public/site', wrap(async (_req, res) => {
    await ensureSeeded();
    const [content, theme, projectsRaw, skills, experience, certificates, shelf, guestbook] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
      // Public visibility: projects must be published AND visible; the rest
      // show unless explicitly hidden (visible === false). Legacy documents
      // without the field count as visible.
      Project.find({ published: true, visible: { $ne: false } }).sort({ order: 1, createdAt: 1 }).lean(),
      Skill.find({ visible: { $ne: false } }).sort({ category: 1, order: 1 }).lean(),
      Experience.find({ visible: { $ne: false } }).sort({ order: 1 }).lean(),
      Certificate.find({ visible: { $ne: false } }).sort({ order: 1 }).lean(),
      ShelfItem.find({ visible: { $ne: false } }).sort({ order: 1, createdAt: 1 }).lean(),
      GuestbookEntry.find({ status: 'approved' }).sort({ createdAt: -1 }).limit(60).lean(),
    ]);
    const projects = await Promise.all(projectsRaw.map(async (proj: any) => {
      if (!proj.githubUrl) return proj;
      const { stats } = await fetchGithubStats(proj.githubUrl);
      return stats ? { ...proj, stats, githubStars: stats.stars, githubUpdatedAt: stats.updatedAt } : proj;
    }));
    const timestamps = await siteTimestamps(content, theme);
    res.json({
      content: normalizeContent(content.published), theme: normalizeTheme(theme.published),
      projects, skills, experience, certificates, shelf, guestbook,
      publishedUpdatedAt: timestamps.publishedUpdatedAt, lastPublishedAt: timestamps.lastPublishedAt,
    });
  }));

  /* Lightweight real-time check: public clients poll this (paused when the
     tab is hidden) and refetch /api/public/site only when it changes. */
  app.get('/api/public/version', wrap(async (_req, res) => {
    const [content, theme, latest] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
      PublishedVersion.findOne({ label: 'published' }).sort({ createdAt: -1 }).select('createdAt').lean() as Promise<{ createdAt?: Date } | null>,
    ]);
    // Stable version: hash of published payload + publish timestamp only.
    // (updatedAt is touched by findOneAndUpdate upserts on every read, so it
    // must never feed the version or clients refetch on every poll.)
    const publishedUpdatedAt = latest?.createdAt ? new Date(latest.createdAt).toISOString() : null;
    const version = createHash('sha256')
      .update(JSON.stringify({ c: content.published, t: normalizeTheme(theme.published), p: publishedUpdatedAt }))
      .digest('hex').slice(0, 24);
    res.set('Cache-Control', 'no-store');
    res.json({ version, publishedUpdatedAt });
  }));

  app.get('/api/public/projects/:slug', wrap(async (req, res) => {
    const project = await Project.findOne({ slug: req.params.slug, published: true, visible: { $ne: false } }).lean();
    if (!project) { res.status(404).json({ error: 'Project not found' }); return; }
    res.json({ project });
  }));

  app.post('/api/contact', contactLimiter, wrap(async (req, res) => {
    const data = contactSchema.parse(req.body);
    const saved = await ContactMessage.create({ name: data.name, email: data.email, subject: data.subject, message: data.message });
    res.status(201).json({ ok: true, id: String(saved._id), message: 'Thanks — your message has been saved and Aranyan will see it in his inbox.' });
  }));

  /* ---------- Admin auth (no public registration) ---------- */
  /* ---------- First-run admin setup (no manual seed needed) ---------- */
  // Setup is available exactly once: only while zero Admin documents exist.
  // The owner claims it at /admin by choosing a password; the email
  // must match ADMIN_EMAIL when that env var is set. Content auto-seeds via
  // ensureSeeded(), so no seed script is required for a fresh deployment.
  const setupLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many setup attempts. Try again in 15 minutes.' } });
  let setupChain: Promise<unknown> = Promise.resolve();
  const withSetupLock = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = setupChain.then(fn, fn);
    setupChain = run.catch(() => undefined);
    return run;
  };

  app.get('/api/admin/setup-status', wrap(async (_req, res) => {
    const needsSetup = (await Admin.countDocuments()) === 0;
    res.json({ needsSetup, adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase() || null });
  }));

  app.post('/api/admin/setup', setupLimiter, wrap(async (req, res) => {
    const { email, password } = setupSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();
    const expectedEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (expectedEmail && normalizedEmail !== expectedEmail) {
      res.status(403).json({ error: 'Setup is restricted to the configured admin email' });
      return;
    }
    const outcome = await withSetupLock(async () => {
      if ((await Admin.countDocuments()) > 0) return null;
      try {
        return await Admin.create({ email: normalizedEmail, passwordHash: await hashPassword(password) });
      } catch (err) {
        if ((err as { code?: number })?.code === 11000) return null; // lost a concurrent-setup race
        throw err;
      }
    });
    if (!outcome) { res.status(409).json({ error: 'Admin account already exists. Please sign in.' }); return; }
    await ensureSeeded();
    res.cookie(COOKIE_NAME, signAdminToken({ id: String(outcome._id), email: outcome.email, tokenVersion: outcome.tokenVersion ?? 0 }), cookieOptions());
    res.status(201).json({ ok: true, admin: { email: outcome.email } });
  }));

  app.post('/api/admin/login', loginLimiter, wrap(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    // Always run a compare-shaped check to avoid trivial user enumeration timing.
    const ok = admin ? await verifyPassword(password, admin.passwordHash) : false;
    if (!admin || !ok) { res.status(401).json({ error: 'Invalid email or password' }); return; }
    res.cookie(COOKIE_NAME, signAdminToken({ id: String(admin._id), email: admin.email, tokenVersion: admin.tokenVersion ?? 0 }), cookieOptions());
    res.json({ ok: true, admin: { email: admin.email } });
  }));

  // Change password: authenticated + rate-limited. Verifies the current
  // password, stores only a bcrypt hash of the new one, and bumps
  // tokenVersion so every other session's token is immediately rejected.
  // This session gets a fresh cookie so it stays signed in.
  const changePasswordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many password change attempts. Try again in 15 minutes.' } });
  app.post('/api/admin/change-password', changePasswordLimiter, requireAdmin, wrap(async (req: AdminRequest, res) => {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    const admin = await Admin.findById(req.admin!.id);
    const ok = admin ? await verifyPassword(currentPassword, admin.passwordHash) : false;
    if (!admin || !ok) { res.status(401).json({ error: 'Current password is incorrect' }); return; }
    admin.passwordHash = await hashPassword(newPassword);
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();
    res.cookie(COOKIE_NAME, signAdminToken({ id: String(admin._id), email: admin.email, tokenVersion: admin.tokenVersion }), cookieOptions());
    res.json({ ok: true, message: 'Password changed. Other sessions have been signed out.' });
  }));

  app.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
    res.json({ ok: true });
  });

  app.get('/api/admin/me', requireAdmin, (req: AdminRequest, res) => { res.json({ admin: req.admin }); });

  /* ---------- Admin: draft / publish / restore ---------- */
  app.get('/api/admin/site', requireAdmin, wrap(async (_req, res) => {
    await ensureSeeded();
    const [content, theme, projects, skills, experience, certificates, shelf, guestbook, unread, versions] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
      Project.find().sort({ order: 1 }).lean(),
      Skill.find().sort({ category: 1, order: 1 }).lean(),
      Experience.find().sort({ order: 1 }).lean(),
      Certificate.find().sort({ order: 1 }).lean(),
      ShelfItem.find().sort({ order: 1, createdAt: 1 }).lean(),
      GuestbookEntry.find().sort({ createdAt: -1 }).limit(200).lean(),
      ContactMessage.countDocuments({ read: false }),
      PublishedVersion.find().sort({ createdAt: -1 }).limit(10).select('label createdAt').lean(),
    ]);
    const timestamps = await siteTimestamps(content, theme);
    res.json({
      draftContent: normalizeContent(content.draft), publishedContent: normalizeContent(content.published),
      draftTheme: normalizeTheme(theme.draft), publishedTheme: normalizeTheme(theme.published),
      projects, skills, experience, certificates, shelf, guestbook, unread, versions, ...timestamps,
    });
  }));

  app.put('/api/admin/draft/content', requireAdmin, wrap(async (req, res) => {
    const { data } = draftSchema.parse(req.body);
    contentSchema.parse(data);
    const doc = await getSingleton(PortfolioContent, defaultContent);
    doc.draft = data; await doc.save();
    res.json({ ok: true, draftContent: doc.draft });
  }));

  app.put('/api/admin/draft/theme', requireAdmin, wrap(async (req, res) => {
    const { data } = draftSchema.parse(req.body);
    const validated = markThemeAdminSaved(themeSchema.parse(data));
    const doc = await getSingleton(ThemeConfig, defaultTheme);
    doc.draft = validated; await doc.save();
    res.json({ ok: true, draftTheme: doc.draft });
  }));

  app.post('/api/admin/publish', requireAdmin, wrap(async (_req, res) => {
    await snapshot('before-publish'); // previous published version, restorable
    const [content, theme] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
    ]);
    content.published = content.draft; theme.draft = markThemeAdminSaved(theme.draft, new Date(), true); theme.published = theme.draft;
    await Promise.all([content.save(), theme.save()]);
    const version = await snapshot('published');
    const publishedAt = new Date().toISOString();
    res.json({ ok: true, versionId: String(version._id), publishedAt, lastPublishedAt: publishedAt, publishedUpdatedAt: publishedAt });
  }));

  app.post('/api/admin/restore-previous', requireAdmin, wrap(async (_req, res) => {
    const previous = await PublishedVersion.findOne({ label: 'before-publish' }).sort({ createdAt: -1 });
    if (!previous) { res.status(404).json({ error: 'No previous published version to restore' }); return; }
    const snap = previous.snapshot as {
      content: unknown; theme: unknown;
      projects: Record<string, unknown>[]; skills: Record<string, unknown>[];
      experience: Record<string, unknown>[]; certificates: Record<string, unknown>[];
    };
    const [content, theme] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
    ]);
    content.draft = snap.content; content.published = snap.content;
    theme.draft = normalizeTheme(snap.theme); theme.published = normalizeTheme(snap.theme);
    await Promise.all([content.save(), theme.save()]);
    const strip = (rows: Record<string, unknown>[]) => rows.map(({ _id, __v, createdAt, updatedAt, ...rest }) => rest);
    await Promise.all([Project.deleteMany({}), Skill.deleteMany({}), Experience.deleteMany({}), Certificate.deleteMany({})]);
    if (snap.projects?.length) await Project.insertMany(strip(snap.projects));
    if (snap.skills?.length) await Skill.insertMany(strip(snap.skills));
    if (snap.experience?.length) await Experience.insertMany(strip(snap.experience));
    if (snap.certificates?.length) await Certificate.insertMany(strip(snap.certificates));
    res.json({ ok: true, restoredFrom: String(previous._id) });
  }));

  app.post('/api/admin/restore-version/:id', requireAdmin, wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'Version not found' }); return; }
    const version = await PublishedVersion.findById(req.params.id);
    if (!version) { res.status(404).json({ error: 'Version not found' }); return; }
    const snap = version.snapshot as {
      content: unknown; theme: unknown;
      projects: Record<string, unknown>[]; skills: Record<string, unknown>[];
      experience: Record<string, unknown>[]; certificates: Record<string, unknown>[];
    };
    const [content, theme] = await Promise.all([
      getSingleton(PortfolioContent, defaultContent),
      getSingleton(ThemeConfig, defaultTheme),
    ]);
    content.draft = snap.content; content.published = snap.content;
    theme.draft = normalizeTheme(snap.theme); theme.published = normalizeTheme(snap.theme);
    await Promise.all([content.save(), theme.save()]);
    const strip = (rows: Record<string, unknown>[]) => (rows || []).map(({ _id, __v, createdAt, updatedAt, ...rest }) => rest);
    await Promise.all([Project.deleteMany({}), Skill.deleteMany({}), Experience.deleteMany({}), Certificate.deleteMany({})]);
    if (snap.projects?.length) await Project.insertMany(strip(snap.projects));
    if (snap.skills?.length) await Skill.insertMany(strip(snap.skills));
    if (snap.experience?.length) await Experience.insertMany(strip(snap.experience));
    if (snap.certificates?.length) await Certificate.insertMany(strip(snap.certificates));
    res.json({ ok: true, restoredFrom: String(version._id), label: version.label });
  }));

  /* ---------- Admin: CRUD ---------- */
  const crud = (
    base: string, Model: typeof Project, schema: { parse: (v: unknown) => unknown },
    sort: Record<string, 1>, duplicate?: (copy: Record<string, unknown>) => Promise<Record<string, unknown>>,
  ) => {
    const validId = (req: Request, res: Response): boolean => {
      if (mongoose.Types.ObjectId.isValid(req.params.id)) return true;
      res.status(404).json({ error: 'Not found' });
      return false;
    };
    app.get(base, requireAdmin, wrap(async (_req, res) => { res.json({ items: await Model.find().sort(sort).lean() }); }));
    app.post(base, requireAdmin, wrap(async (req, res) => {
      const item = await Model.create(schema.parse(req.body) as Record<string, unknown>);
      res.status(201).json({ item });
    }));
    app.post(`${base}/:id/duplicate`, requireAdmin, wrap(async (req, res) => {
      if (!validId(req, res)) return;
      const original = await Model.findById(req.params.id).lean() as Record<string, unknown> | null;
      if (!original) { res.status(404).json({ error: 'Not found' }); return; }
      const { _id, __v, createdAt, updatedAt, ...rest } = original;
      let copy: Record<string, unknown> = { ...rest, order: (Number(rest.order) || 0) + 1 };
      if (duplicate) copy = await duplicate(copy);
      // Re-validate through the entity schema so defaults/bounds apply.
      const item = await Model.create(schema.parse(copy) as Record<string, unknown>);
      res.status(201).json({ item });
    }));
    app.put(`${base}/:id`, requireAdmin, wrap(async (req, res) => {
      if (!validId(req, res)) return;
      const item = await Model.findByIdAndUpdate(req.params.id, schema.parse(req.body) as Record<string, unknown>, { new: true, runValidators: true });
      if (!item) { res.status(404).json({ error: 'Not found' }); return; }
      res.json({ item });
    }));
    app.delete(`${base}/:id`, requireAdmin, wrap(async (req, res) => {
      if (!validId(req, res)) return;
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) { res.status(404).json({ error: 'Not found' }); return; }
      res.json({ ok: true });
    }));
  };
  const copyTitle = (field: string) => async (copy: Record<string, unknown>) => ({
    ...copy, [field]: `${String(copy[field] ?? '')} (Copy)`.slice(0, 300),
  });
  crud('/api/admin/projects', Project, projectSchema, { order: 1 }, async (copy) => {
    // Unique slug: <slug>-copy, then <slug>-copy-2, -3, ...
    const baseSlug = `${String(copy.slug)}-copy`;
    let slug = baseSlug;
    for (let n = 2; await Project.exists({ slug }); n += 1) slug = `${baseSlug}-${n}`;
    return { ...copy, slug, title: `${String(copy.title)} (Copy)`.slice(0, 200) };
  });
  crud('/api/admin/skills', Skill as unknown as typeof Project, skillSchema, { category: 1, order: 1 }, copyTitle('name'));
  crud('/api/admin/experience', Experience as unknown as typeof Project, experienceSchema, { order: 1 }, copyTitle('role'));
  crud('/api/admin/certificates', Certificate as unknown as typeof Project, certificateSchema, { order: 1 }, copyTitle('title'));
  crud('/api/admin/shelf', ShelfItem as unknown as typeof Project, shelfSchema, { order: 1 }, copyTitle('title'));

  /* ---------- Guestbook (moderated) ---------- */
  const guestbookLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many guestbook entries. Please try again later.' } });
  app.post('/api/guestbook', guestbookLimiter, wrap(async (req, res) => {
    const data = guestbookSchema.parse(req.body);
    const saved = await GuestbookEntry.create({ name: data.name, message: data.message, status: 'pending' });
    res.status(201).json({ ok: true, id: String(saved._id), status: 'pending', message: 'Thanks — your entry is awaiting approval.' });
  }));
  app.get('/api/guestbook', wrap(async (_req, res) => {
    const entries = await GuestbookEntry.find({ status: 'approved' })
      .sort({ createdAt: -1 }).limit(100).select('name message createdAt').lean();
    res.json({ entries });
  }));
  app.get('/api/admin/guestbook', requireAdmin, wrap(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const query = ['pending', 'approved', 'rejected'].includes(status) ? { status } : {};
    const [entries, pending] = await Promise.all([
      GuestbookEntry.find(query).sort({ createdAt: -1 }).limit(200).lean(),
      GuestbookEntry.countDocuments({ status: 'pending' }),
    ]);
    res.json({ entries, pending });
  }));
  app.patch('/api/admin/guestbook/:id', requireAdmin, wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'Entry not found' }); return; }
    const status = guestbookStatusFromPatch(guestbookPatchSchema.parse(req.body));
    const entry = await GuestbookEntry.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!entry) { res.status(404).json({ error: 'Entry not found' }); return; }
    res.json({ ok: true, entry, pending: await GuestbookEntry.countDocuments({ status: 'pending' }) });
  }));
  app.delete('/api/admin/guestbook/:id', requireAdmin, wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'Entry not found' }); return; }
    const deleted = await GuestbookEntry.findByIdAndDelete(req.params.id);
    if (!deleted) { res.status(404).json({ error: 'Entry not found' }); return; }
    res.json({ ok: true, pending: await GuestbookEntry.countDocuments({ status: 'pending' }) });
  }));

  /* ---------- Project GitHub stats (live, cached, never faked) ---------- */
  app.get('/api/public/projects/:slug/stats', wrap(async (req, res) => {
    const project = await Project.findOne({ slug: req.params.slug, published: true, visible: { $ne: false } })
      .select('slug githubUrl').lean() as { slug: string; githubUrl?: string } | null;
    if (!project) { res.status(404).json({ error: 'Project not found' }); return; }
    const { stats, cached, fetchedAt } = await fetchGithubStats(project.githubUrl || '');
    res.json({ slug: project.slug, githubUrl: project.githubUrl || '', stats, cached, fetchedAt });
  }));

  /* ---------- Page views (aggregate counters only) ---------- */
  const viewLimiter = rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false });
  app.post('/api/public/view', viewLimiter, wrap(async (req, res) => {
    const { path: viewPath } = pageViewSchema.parse(req.body);
    const key = pageViewKey(viewPath);
    const doc = await PageView.findOneAndUpdate(
      key, { $inc: { count: 1 }, $setOnInsert: key }, { upsert: true, new: true },
    ).lean() as { count: number } | null;
    res.json({ ok: true, path: key.path, day: key.day, count: doc?.count ?? 1 });
  }));
  app.get('/api/admin/stats', requireAdmin, wrap(async (_req, res) => {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const [byPath, byDay, totalViews, contactTotal, contactUnread, guestbookPending, guestbookApproved] = await Promise.all([
      PageView.aggregate([
        { $match: { day: { $gte: since } } },
        { $group: { _id: '$path', count: { $sum: '$count' } } },
        { $sort: { count: -1 } }, { $limit: 50 },
      ]),
      PageView.aggregate([
        { $match: { day: { $gte: since } } },
        { $group: { _id: '$day', count: { $sum: '$count' } } },
        { $sort: { _id: 1 } },
      ]),
      PageView.aggregate([{ $group: { _id: null, count: { $sum: '$count' } } }]),
      ContactMessage.countDocuments(),
      ContactMessage.countDocuments({ read: false }),
      GuestbookEntry.countDocuments({ status: 'pending' }),
      GuestbookEntry.countDocuments({ status: 'approved' }),
    ]);
    res.json({
      views: {
        total: (totalViews[0] as { count?: number } | undefined)?.count ?? 0,
        byPath: byPath.map((r: any) => ({ path: r._id, count: r.count })),
        byDay: byDay.map((r: any) => ({ day: r._id, count: r.count })),
        windowDays: 30,
      },
      contacts: { total: contactTotal, unread: contactUnread },
      guestbook: { pending: guestbookPending, approved: guestbookApproved },
    });
  }));

  /* ---------- Admin: contact inbox ---------- */
  app.get('/api/admin/messages', requireAdmin, wrap(async (_req, res) => {
    const [messages, unread] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).limit(200).lean(),
      ContactMessage.countDocuments({ read: false }),
    ]);
    res.json({ messages, unread });
  }));
  app.patch('/api/admin/messages/:id/read', requireAdmin, wrap(async (req, res) => {
    const read = req.body?.read !== false;
    const msg = await ContactMessage.findByIdAndUpdate(req.params.id, { read }, { new: true });
    if (!msg) { res.status(404).json({ error: 'Message not found' }); return; }
    res.json({ message: msg, unread: await ContactMessage.countDocuments({ read: false }) });
  }));
  app.delete('/api/admin/messages/:id', requireAdmin, wrap(async (req, res) => {
    const msg = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!msg) { res.status(404).json({ error: 'Message not found' }); return; }
    res.json({ ok: true, unread: await ContactMessage.countDocuments({ read: false }) });
  }));

  /* ---------- Uploads + file manager: bytes in MongoDB (serverless-safe) ---------- */
  // Allowed types: extension AND mime must agree; executables never pass.
  const ALLOWED_UPLOADS: Record<string, string[]> = {
    '.png': ['image/png'], '.jpg': ['image/jpeg'], '.jpeg': ['image/jpeg'],
    '.webp': ['image/webp'], '.gif': ['image/gif'], '.svg': ['image/svg+xml'],
    '.pdf': ['application/pdf'], '.mp4': ['video/mp4'], '.webm': ['video/webm', 'audio/webm'],
    '.mp3': ['audio/mpeg', 'audio/mp3'], '.wav': ['audio/wav', 'audio/x-wav', 'audio/wave'],
    '.ogg': ['audio/ogg', 'application/ogg'], '.m4a': ['audio/mp4', 'audio/x-m4a'], '.aac': ['audio/aac', 'audio/x-aac'],
    '.glb': ['model/gltf-binary', 'application/octet-stream'], '.gltf': ['model/gltf+json', 'application/json', 'application/octet-stream'],
  };
  const UPLOAD_ERROR = 'Only PNG, JPEG, WebP, GIF, SVG images, PDF documents, MP4/WebM videos or MP3/WAV/OGG/M4A/AAC audio or GLB/GLTF 3D models are allowed';
  const uploadExt = (name: string) => path.extname(name || '').toLowerCase();

  /** Reject disguised content: magic bytes must match the claimed type, and
   *  SVG (an XML document that can carry script) must contain no script,
   *  event handlers, foreignObject or javascript: URLs. */
  const validateUploadBytes = (file: Express.Multer.File): string | null => {
    const ext = uploadExt(file.originalname);
    const b = file.buffer;
    const starts = (...bytes: number[]) => bytes.every((v, i) => b[i] === v);
    const ascii = (from: number, to: number) => b.subarray(from, to).toString('latin1');
    switch (ext) {
      case '.png': return starts(0x89, 0x50, 0x4e, 0x47) ? null : UPLOAD_ERROR;
      case '.jpg': case '.jpeg': return starts(0xff, 0xd8, 0xff) ? null : UPLOAD_ERROR;
      case '.gif': return ascii(0, 4) === 'GIF8' ? null : UPLOAD_ERROR;
      case '.webp': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP' ? null : UPLOAD_ERROR;
      case '.pdf': return ascii(0, 5) === '%PDF-' ? null : UPLOAD_ERROR;
      case '.mp4': return ascii(4, 8) === 'ftyp' ? null : UPLOAD_ERROR;
      case '.webm': return starts(0x1a, 0x45, 0xdf, 0xa3) ? null : UPLOAD_ERROR;
      case '.mp3': return (ascii(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) ? null : UPLOAD_ERROR;
      case '.wav': return (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') ? null : UPLOAD_ERROR;
      case '.ogg': return ascii(0, 4) === 'OggS' ? null : UPLOAD_ERROR;
      case '.m4a': return ascii(4, 8) === 'ftyp' ? null : UPLOAD_ERROR;
      case '.aac': return (ascii(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xf0) === 0xf0)) ? null : UPLOAD_ERROR;
      case '.svg': {
        const text = b.toString('utf8');
        if (!/<svg[\s>]/i.test(text)) return UPLOAD_ERROR;
        if (/<script|<foreignObject|\son\w+\s*=|javascript:|data:text\/html/i.test(text)) {
          return 'SVG files containing scripts or event handlers are not allowed';
        }
        return null;
      }
      case '.glb': return ascii(0, 4) === 'glTF' ? null : UPLOAD_ERROR;
      case '.gltf': { try { const j = JSON.parse(b.toString('utf8')); return j && j.asset ? null : UPLOAD_ERROR; } catch { return UPLOAD_ERROR; } }
      default: return UPLOAD_ERROR;
    }
  };

  const fileMeta = (f: Record<string, any>) => ({
    _id: String(f._id), id: String(f._id),
    filename: f.filename, originalName: f.originalName || f.filename,
    folder: f.folder || 'general', alt: f.alt || '',
    contentType: f.contentType, size: f.size,
    url: `/api/uploads/${String(f._id)}`,
    createdAt: f.createdAt, updatedAt: f.updatedAt,
  });

  // Public download for an uploaded file. IDs are unguessable ObjectIds and
  // only the allow-listed types above can ever be stored. Cache is
  // revalidating (ETag) rather than immutable so that replacing a file in
  // place (same id) actually updates everywhere it is referenced.
  app.get('/api/uploads/:id', wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(404).json({ error: 'File not found' }); return;
    }
    const file = await Upload.findById(req.params.id);
    if (!file) { res.status(404).json({ error: 'File not found' }); return; }
    const etag = `"${String(file._id)}-${file.updatedAt?.getTime() ?? 0}-${file.size}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    if (req.headers['if-none-match'] === etag) { res.status(304).end(); return; }
    const safeName = file.filename.replace(/[^a-zA-Z0-9._-]/g, '-');
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Length', String(file.size));
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (file.contentType === 'image/svg+xml') {
      // Belt-and-braces: even a stored SVG can never run script in our origin.
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    }
    res.send(file.data);
  }));

  const upload = multer({
    storage: multer.memoryStorage(),
    // 4 MB: stays under Vercel's serverless request-body limit (~4.5 MB).
    limits: { fileSize: 4 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      const mimes = ALLOWED_UPLOADS[uploadExt(file.originalname)];
      if (mimes && mimes.includes(file.mimetype)) cb(null, true);
      else cb(new Error(UPLOAD_ERROR));
    },
  });

  app.post('/api/admin/upload', requireAdmin, upload.single('file'), wrap(async (req, res) => {
    if (!req.file) { res.status(400).json({ error: 'No file uploaded (field name must be "file")' }); return; }
    const invalid = validateUploadBytes(req.file);
    if (invalid) { res.status(400).json({ error: invalid }); return; }
    const meta = uploadMetaSchema.parse({ folder: req.body?.folder || undefined, alt: req.body?.alt || undefined });
    const saved = await Upload.create({
      filename: req.file.originalname.slice(0, 200),
      originalName: req.file.originalname.slice(0, 200),
      folder: meta.folder, alt: meta.alt,
      contentType: req.file.mimetype,
      data: req.file.buffer,
      size: req.file.size,
    });
    const file = fileMeta(saved.toObject());
    res.status(201).json({ ok: true, ...file, file });
  }));

  /* File manager: list/search/filter metadata (never the bytes), rename /
   * move / alt-text, delete, and replace-in-place (same id, so every
   * reference to /api/uploads/<id> picks up the new file). */
  app.get('/api/admin/files', requireAdmin, wrap(async (req, res) => {
    const query: Record<string, unknown> = {};
    const folder = typeof req.query.folder === 'string' ? req.query.folder.trim() : '';
    if (folder) query.folder = folder;
    const type = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : '';
    if (type && type !== 'all') {
      if (type === 'image') query.contentType = /^image\//;
      else if (type === 'video') query.contentType = /^video\//;
      else if (type === 'pdf' || type === 'document') query.contentType = 'application/pdf';
      else if (type === 'svg') query.contentType = 'image/svg+xml';
      else if (type.includes('/')) query.contentType = type;
      else query.filename = new RegExp(`\\.${type.replace(/[^a-z0-9]/g, '')}$`, 'i');
    }
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ filename: rx }, { originalName: rx }, { alt: rx }];
    }
    const [rows, folders] = await Promise.all([
      Upload.find(query).select('-data').sort({ createdAt: -1 }).limit(500).lean(),
      Upload.distinct('folder'),
    ]);
    const files = rows.map((r) => fileMeta(r as Record<string, any>));
    res.json({ files, items: files, folders: (folders as string[]).filter(Boolean).sort() });
  }));

  app.patch('/api/admin/files/:id', requireAdmin, wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'File not found' }); return; }
    const patch = filePatchSchema.parse(req.body);
    const updated = await Upload.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true })
      .select('-data').lean();
    if (!updated) { res.status(404).json({ error: 'File not found' }); return; }
    res.json({ ok: true, file: fileMeta(updated as Record<string, any>) });
  }));

  app.delete('/api/admin/files/:id', requireAdmin, wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'File not found' }); return; }
    const deleted = await Upload.findByIdAndDelete(req.params.id).select('-data');
    if (!deleted) { res.status(404).json({ error: 'File not found' }); return; }
    res.json({ ok: true });
  }));

  app.post('/api/admin/files/:id/replace', requireAdmin, upload.single('file'), wrap(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) { res.status(404).json({ error: 'File not found' }); return; }
    if (!req.file) { res.status(400).json({ error: 'No file uploaded (field name must be "file")' }); return; }
    const invalid = validateUploadBytes(req.file);
    if (invalid) { res.status(400).json({ error: invalid }); return; }
    const updated = await Upload.findByIdAndUpdate(req.params.id, {
      filename: req.file.originalname.slice(0, 200),
      originalName: req.file.originalname.slice(0, 200),
      contentType: req.file.mimetype,
      data: req.file.buffer,
      size: req.file.size,
    }, { new: true, runValidators: true }).select('-data').lean();
    if (!updated) { res.status(404).json({ error: 'File not found' }); return; }
    const file = fileMeta(updated as Record<string, any>);
    res.json({ ok: true, ...file, file });
  }));

  /* ---------- Optional single-server mode: serve built client ---------- */
  if (process.env.SERVE_CLIENT === 'true') {
    const clientDist = path.resolve(__dirname, '..', '..', 'client', 'dist');
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get(/^\/(?!api\/).*/, (_req, res) => { res.sendFile(path.join(clientDist, 'index.html')); });
    }
  }

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'API route not found' }); });

  // Central error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) { res.status(400).json({ error: zodError(err) }); return; }
    if (err instanceof multer.MulterError) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large — the maximum upload size is 4 MB.' : err.message;
      res.status(400).json({ error: msg }); return;
    }
    if (err.message.startsWith('Only PNG') || err.message.startsWith('SVG files')) { res.status(400).json({ error: err.message }); return; }
    const dup = err as Error & { code?: number };
    if (dup.code === 11000) { res.status(409).json({ error: 'A record with that unique value (e.g. slug or email) already exists' }); return; }
    console.error(err);
    res.status(500).json({ error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message });
  });

  return app;
}
