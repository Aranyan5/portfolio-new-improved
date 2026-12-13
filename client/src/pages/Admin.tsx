import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, CheckCircle2, Copy, Download, Eye, EyeOff, FileText, FolderOpen, History, 
  KeyRound, LogOut, Mail, MailOpen, Monitor, MousePointer2, Plus,
  Redo2, RefreshCw, RotateCcw, Save, Search, Send, Smartphone, Tablet, Trash2, Undo2,
  Upload, X, Zap,
} from 'lucide-react';
import type { Certificate, ContactMessage, Content, Experience, Project, Skill, Theme } from '../lib/types';
import {
  apiFetch, assetUrl, deleteAdminFile, duplicateEntity, fileId, fileKind, fileName, fileUrl,
  listAdminFiles, patchAdminFile, replaceAdminFile, uploadFile, uploadFileRecord, type AdminFile,
  listGuestbook, moderateGuestbook, deleteGuestbookEntry, listShelf, getAdminStats,
  type GuestbookEntry, type ShelfItem, type AdminStats,
} from '../lib/api';
import { BarChart3D, themeVars } from '../components/ui';
import { SiteView } from './Home';
import TemplateLibrary from './TemplateLibrary';
import { ANIMATION_PRESET_LIST, ANIMATION_PRESETS, COLOR_PRESETS, DESIGN_PRESETS, TYPOGRAPHY_PRESETS } from '../lib/presets';

/* Complete Admin Studio.
 * Draft content/theme are free-form validated JSON on the server, so the
 * studio writes both the long-standing flat theme tokens (which the public
 * site already renders) and the newer nested studio objects
 * (threeD/cursor/layout/seo/settings/resume/palettes/sectionColors/…).
 * Every control below writes one of those, an entity, or a file record. */

type AnyObj = Record<string, any>;

interface AdminSite {
  draftContent: Content; publishedContent: Content; draftTheme: Theme; publishedTheme: Theme;
  projects: Project[]; skills: Skill[]; experience: Experience[]; certificates: Certificate[];
  unread: number; versions: { _id: string; label: string; createdAt: string }[];
  [key: string]: unknown;
}

type ModuleId =
  | 'dashboard' | 'pages' | 'sections' | 'appearance' | 'colours' | 'typography' | 'animation'
  | 'threed' | 'templates' | 'sound' | 'cursor' | 'photo' | 'customize' | 'graphs' | 'projects' | 'skills' | 'experience' | 'certificates' | 'education'
  | 'events' | 'shelf' | 'files' | 'seo' | 'website' | 'publish' | 'versions' | 'inbox' | 'guestbook' | 'settings';

const MODULE_GROUPS: { group: string; items: { id: ModuleId; label: string }[] }[] = [
  { group: 'Content', items: [
    { id: 'dashboard', label: 'Dashboard' }, { id: 'pages', label: 'Pages' },
    { id: 'sections', label: 'Sections & Layout' }, { id: 'projects', label: 'Projects' },
    { id: 'skills', label: 'Skills' }, { id: 'experience', label: 'Experience' },
    { id: 'certificates', label: 'Certificates' }, { id: 'education', label: 'Education' },
    { id: 'events', label: 'Event Organisation' }, { id: 'shelf', label: 'Shelf' },
  ] },
  { group: 'Design', items: [
    { id: 'appearance', label: 'Appearance' }, { id: 'photo', label: 'Photo' }, { id: 'colours', label: 'Colour Palette' },
    { id: 'typography', label: 'Typography' }, { id: 'animation', label: 'Animation Studio' },
    { id: 'customize', label: 'Customise Everything' }, { id: 'graphs', label: 'Graphs' },
    { id: 'threed', label: '3D Studio' }, { id: 'templates', label: '3D Template Library' }, { id: 'sound', label: 'Sound' }, { id: 'cursor', label: 'Cursor' },
  ] },
  { group: 'Manage', items: [
    { id: 'files', label: 'File Manager' }, { id: 'seo', label: 'SEO' },
    { id: 'website', label: 'Website Settings' }, { id: 'publish', label: 'Preview & Publish' },
    { id: 'versions', label: 'Version History' }, { id: 'inbox', label: 'Inbox' }, { id: 'guestbook', label: 'Guestbook' },
    { id: 'settings', label: 'Settings' },
  ] },
];
const MODULE_LABEL: Record<ModuleId, string> = Object.fromEntries(
  MODULE_GROUPS.flatMap((g) => g.items.map((i) => [i.id, i.label])),
) as Record<ModuleId, string>;

const BUILTIN_SECTIONS = ['hero', 'about', 'now', 'skills', 'projects', 'experience', 'certifications', 'shelf', 'guestbook', 'contact'];
const SECTION_DEFAULT_TITLE: Record<string, string> = {
  hero: 'Hero', about: 'About', now: 'Currently exploring', skills: 'Skills', projects: 'Projects',
  experience: 'Experience', certifications: 'Certificates', shelf: 'Shelf', guestbook: 'Guestbook', contact: 'Contact',
};

const FONTS: [string, string][] = [
  ["'Space Grotesk', 'Inter', system-ui, sans-serif", 'Space Grotesk'],
  ["'Sora', 'Inter', system-ui, sans-serif", 'Sora'],
  ["'Manrope', 'Inter', system-ui, sans-serif", 'Manrope'],
  ["'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif", 'Inter'],
  ["'DM Sans', 'Inter', system-ui, sans-serif", 'DM Sans'],
  ["'Fraunces', Georgia, 'Times New Roman', serif", 'Fraunces (serif)'],
  ["Georgia, 'Times New Roman', serif", 'Georgia (serif)'],
  ["'Times New Roman', Times, serif", 'Times New Roman'],
  ['system-ui, sans-serif', 'System UI'],
];

const ANIMATION_TYPES: [string, string][] = [
  ['fade-up', 'Fade up'], ['fade-down', 'Fade down'], ['fade', 'Fade'],
  ['slide-left', 'Slide from left'], ['slide-right', 'Slide from right'],
  ['zoom', 'Zoom'], ['scale', 'Scale'], ['blur', 'Blur in'], ['none', 'None'],
];

/* ---------- 3D Studio scene + sound defaults (theme.scene3d / theme.sound) ----------
 * Mirrors the server theme defaults; used whenever a stored draft theme has
 * no scene3d/sound yet. Every studio edit writes the whole merged object
 * back through setT, so the draft always carries the complete shape. */
const DEFAULT_SCENE_OBJECT = {
  id: 'object-1', type: 'sphere', material: 'metal', color: '#B6C2CE',
  scale: 1, rotation: 0, speed: 0.6, positionX: 0, positionY: 0, positionZ: 0, hover: true,
};
const DEFAULT_SCENE = {
  enabled: false, background: '#0B0E12', lighting: 'studio',
  cameraX: 0, cameraY: 0, cameraZ: 9, cameraMovement: 1, depth: 1,
  objects: [
    { id: 'scene-sphere', type: 'sphere', material: 'metal', color: '#B6C2CE', scale: 1.2, rotation: 0, speed: 0.6, positionX: -3.2, positionY: 1.4, positionZ: -1, hover: true },
    { id: 'scene-torus', type: 'torus', material: 'glass', color: '#728CA5', scale: 1, rotation: 45, speed: 0.4, positionX: 3.4, positionY: 1.8, positionZ: -2, hover: true },
    { id: 'scene-icosahedron', type: 'icosahedron', material: 'wireframe', color: '#B6C2CE', scale: 0.9, rotation: 20, speed: 0.8, positionX: 2.6, positionY: -1.6, positionZ: -0.5, hover: true },
    { id: 'scene-box', type: 'box', material: 'matte', color: '#3A4656', scale: 0.8, rotation: -25, speed: 0.5, positionX: -2.8, positionY: -1.8, positionZ: -1.5, hover: true },
    { id: 'scene-ring', type: 'ring', material: 'metal', color: '#B18C68', scale: 1.1, rotation: 70, speed: 0.35, positionX: 0.4, positionY: 2.4, positionZ: -3, hover: true },
    { id: 'scene-panel', type: 'panel', material: 'glass', color: '#728CA5', scale: 1.3, rotation: -15, speed: 0.3, positionX: -0.6, positionY: -2.2, positionZ: -2.5, hover: true },
  ],
  ambientLight: 0.55, directionalLight: 1.4, pointLight: 1,
  lightIntensity: 1, shadowIntensity: 0.4, reflection: 0.6,
  mouseSensitivity: 1, scrollSensitivity: 1, hoverEffects: true, clickInteractions: true,
  rotationIntensity: 1, parallaxIntensity: 1,
  duration: 1, speed: 1, easing: 'ease-out', scrollTriggers: true,
  objectMovement: true, cameraAnimation: true, quality: 'auto',
};
const DEFAULT_SOUND = { enabled: true, theme: 'minecraft', defaultVolume: 0.4, ambient: false, uiSounds: true, customUrls: { click: '', hover: '', transition: '', success: '', ambient: '' }, volumes: { click: 1, hover: 1, transition: 1, success: 1, ambient: 1 } };

const SCENE_OBJECT_TYPES: [string, string][] = [['sphere','Sphere'],['torus','Torus'],['icosahedron','Icosahedron'],['box','Box'],['ring','Ring'],['panel','Glass panel']];
const SCENE_MATERIALS: [string, string][] = [['metal','Metal'],['glass','Glass'],['matte','Matte'],['wireframe','Wireframe']];

/* ---------- path helpers over draft content/theme ---------- */
function getPath(obj: unknown, path: string, fallback?: any): any {
  let cur: any = obj;
  for (const part of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return fallback;
    cur = cur[part];
  }
  return cur === undefined ? fallback : cur;
}
function setPath(obj: AnyObj, path: string, value: unknown): void {
  const parts = path.split('.');
  let cur: AnyObj = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (cur[parts[i]] == null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}
function withPaths<T extends object>(obj: T, entries: [string, unknown][]): T {
  const clone = structuredClone(obj) as AnyObj;
  for (const [path, value] of entries) setPath(clone, path, value);
  return clone as T;
}

/* ---------- colour conversion (picker / HEX / RGB / HSL) ---------- */
function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100; h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function contrastRatio(a: string, b: string): number | null {
  const lum = (hex: string) => {
    const rgb = hexToRgb(hex); if (!rgb) return null;
    const [r, g, bl] = rgb.map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = lum(a); const lb = lum(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function fmtBytes(n?: number): string {
  if (!n && n !== 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
function fmtDate(v?: unknown): string {
  if (!v) return '—';
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}
function stripEntity<T extends AnyObj>(item: T): AnyObj {
  const { _id, __v, createdAt, updatedAt, ...rest } = item as AnyObj;
  void _id; void __v; void createdAt; void updatedAt;
  return rest;
}

/** Flattened draft-vs-published difference summary (paths only, capped). */
function diffPaths(a: unknown, b: unknown, prefix: string, out: string[]): void {
  if (out.length >= 120) return;
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  const bothObjects = a && b && typeof a === 'object' && typeof b === 'object'
    && !Array.isArray(a) && !Array.isArray(b);
  if (!bothObjects) { out.push(prefix); return; }
  const keys = new Set([...Object.keys(a as AnyObj), ...Object.keys(b as AnyObj)]);
  for (const k of keys) diffPaths((a as AnyObj)[k], (b as AnyObj)[k], prefix ? `${prefix}.${k}` : k, out);
}

/* ---------- generic controls ---------- */
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-[13px] font-medium" style={{ color: 'var(--muted)' }}>
      {label}
      <span className="mt-1.5 block">{children}</span>
      {hint && <span className="mt-1 block text-xs font-normal">{hint}</span>}
    </label>
  );
}
function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="input" />;
}
function Area(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className="input resize-y" />;
}
function Card({ title, desc, children, id }: { title: string; desc?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="card p-6">
      <h2 className="font-heading font-semibold">{title}</h2>
      {desc && <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{desc}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
function Slider({ label, value, min, max, step = 1, unit = '', onChange, title }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string;
  onChange: (v: number) => void; title?: string;
}) {
  const shown = Number.isFinite(value) ? value : min;
  return (
    <Field label={`${label}: ${shown}${unit}`}>
      <span className="flex items-center gap-3">
        <input type="range" title={title || label} min={min} max={max} step={step} value={shown}
          onChange={(e) => onChange(Number(e.target.value))} className="flex-1" />
        <input type="number" aria-label={`${label} value`} title={title || label} min={min} max={max} step={step}
          value={shown} onChange={(e) => onChange(Number(e.target.value))}
          className="input" style={{ width: 84 }} />
      </span>
    </Field>
  );
}
function Toggle({ label, checked, onChange, title }: {
  label: string; checked: boolean; onChange: (v: boolean) => void; title?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm font-medium" title={title || label}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0" style={{ accentColor: 'var(--accent)' }} />
      {label}
    </label>
  );
}
function SelectField({ label, value, options, onChange, title }: {
  label: string; value: string; options: [string, string][]; onChange: (v: string) => void; title?: string;
}) {
  const opts = options.some(([v]) => v === value) ? options : [[value, value || '(empty)'] as [string, string], ...options];
  return (
    <Field label={label}>
      <select className="input" title={title || label} value={value} onChange={(e) => onChange(e.target.value)}>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
  );
}

/** Colour picker + HEX + RGB + HSL inputs, all converting to a hex token. */
function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const rgb = hexToRgb(value);
  const hsl = rgb ? rgbToHsl(...rgb) : null;
  const num = (v: string, max: number) => Math.max(0, Math.min(max, Number(v) || 0));
  return (
    <div className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>
      <span className="flex items-center gap-2">
        <span aria-hidden className="inline-block h-4 w-4 shrink-0 rounded border" style={{ background: value, borderColor: 'var(--border)' }} />
        {label}
      </span>
      <span className="mt-1.5 flex items-center gap-2">
        <input type="color" aria-label={`${label} picker`} title={`${label} picker`} className="input shrink-0"
          style={{ width: 52 }} value={rgb ? rgbToHex(...rgb) : '#888888'} onChange={(e) => onChange(e.target.value.toUpperCase())} />
        <input aria-label={`${label} hex`} title="HEX" className="input" value={value}
          onChange={(e) => onChange(e.target.value)} placeholder="#RRGGBB" />
      </span>
      {rgb && hsl && (
        <span className="mt-2 grid grid-cols-6 gap-1.5">
          {(['R', 'G', 'B'] as const).map((ch, i) => (
            <input key={ch} type="number" min={0} max={255} aria-label={`${label} ${ch}`} title={`RGB ${ch}`}
              className="input px-1.5 text-center" value={rgb[i]}
              onChange={(e) => { const next = [...rgb] as [number, number, number]; next[i] = num(e.target.value, 255); onChange(rgbToHex(...next)); }} />
          ))}
          {(['H', 'S', 'L'] as const).map((ch, i) => (
            <input key={ch} type="number" min={0} max={i === 0 ? 360 : 100} aria-label={`${label} ${ch}`} title={`HSL ${ch}`}
              className="input px-1.5 text-center" value={hsl[i]}
              onChange={(e) => { const next = [...hsl] as [number, number, number]; next[i] = num(e.target.value, i === 0 ? 360 : 100); onChange(hslToHex(...next)); }} />
          ))}
          <span className="col-span-6 text-[11px] font-normal">RGB {rgb.join(', ')} · HSL {hsl[0]}°, {hsl[1]}%, {hsl[2]}%</span>
        </span>
      )}
    </div>
  );
}

/** Textarea with a small markdown toolbar (bold / italic / link / list). */
function RichArea({ label, value, rows = 4, onChange, hint }: {
  label: string; value: string; rows?: number; onChange: (v: string) => void; hint?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const wrap = (before: string, after: string, placeholder: string) => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || placeholder;
    onChange(value.slice(0, start) + before + selected + after + value.slice(end));
    requestAnimationFrame(() => el?.focus());
  };
  const btn = 'btn-ghost px-2.5 py-1 text-xs font-semibold';
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[13px] font-medium" style={{ color: 'var(--muted)' }}>{label}</span>
        <button type="button" className={btn} title="Bold (**text**)" onClick={() => wrap('**', '**', 'bold text')}>B</button>
        <button type="button" className={btn} title="Italic (*text*)" onClick={() => wrap('*', '*', 'italic text')}><em>I</em></button>
        <button type="button" className={btn} title="Link ([text](url))" onClick={() => wrap('[', '](https://)', 'link text')}>Link</button>
        <button type="button" className={btn} title="Bullet list item" onClick={() => wrap('\n- ', '', 'list item')}>• List</button>
        <span className="text-[11px]" style={{ color: 'var(--muted)' }}>Markdown supported</span>
      </div>
      <textarea ref={ref} rows={rows} className="input resize-y" value={value} aria-label={label}
        onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>{hint}</p>}
    </div>
  );
}

function UploadButton({ label, accept, folder, onDone, onError }: {
  label: string; accept: string; folder?: string;
  onDone: (url: string) => void; onError: (m: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept={accept} className="hidden" aria-label={label}
        onChange={async (e) => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (!file) return;
          if (file.size > 4 * 1024 * 1024) { onError('File is too large — the maximum upload size is 4 MB.'); return; }
          setBusy(true);
          try { onDone(await uploadFile(file, folder)); }
          catch (err) { onError(err instanceof Error ? err.message : 'Upload failed'); }
          setBusy(false);
        }} />
      <button type="button" disabled={busy} title={`${label} (max 4 MB)`} onClick={() => ref.current?.click()}
        className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium disabled:opacity-60">
        <Upload size={14} /> {busy ? 'Uploading…' : label}
      </button>
    </>
  );
}

function PasswordField({ label, value, onChange, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; autoComplete: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label}>
      <span className="relative block">
        <TextInput type={show ? 'text' : 'password'} required autoComplete={autoComplete}
          value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••••••" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5" style={{ color: 'var(--muted)' }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </Field>
  );
}

function ChangePasswordPanel({ onSuccess, onError }: { onSuccess: (m: string) => void; onError: (m: string) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError('');
    if (next.length < 10) { setLocalError('New password must be at least 10 characters.'); return; }
    if (next !== confirm) { setLocalError('New password and confirmation do not match.'); return; }
    if (next === current) { setLocalError('New password must be different from the current password.'); return; }
    setBusy(true);
    try {
      const r = await apiFetch<{ message?: string }>('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next, confirmPassword: confirm }),
      });
      setCurrent(''); setNext(''); setConfirm('');
      onSuccess(r.message || 'Password changed. Other sessions have been signed out.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Password change failed');
    }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="card max-w-xl p-6" aria-label="Change admin password">
      <h2 className="font-heading flex items-center gap-2 font-semibold"><KeyRound size={17} style={{ color: 'var(--accent)' }} /> Change password</h2>
      <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
        At least 10 characters. Changing it signs out every other session; this one stays signed in.
        The password is stored only as a secure hash — never in the website code.
      </p>
      <div className="mt-5 space-y-4">
        <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" />
        <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </div>
      {localError && <p role="alert" className="mt-4 text-sm text-red-300">{localError}</p>}
      <button disabled={busy || !current || !next || !confirm} className="btn-primary mt-6 px-6 py-3 text-sm disabled:opacity-60">
        {busy ? 'Changing…' : 'Change password'}
      </button>
    </form>
  );
}

function SetupForm({ adminEmail, onDone, onAlreadyExists }: {
  adminEmail: string; onDone: (email: string) => void; onAlreadyExists: () => void;
}) {
  const [setupEmail, setSetupEmail] = useState(adminEmail);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const strength = password.length >= 16 ? 'Strong' : password.length >= 12 ? 'Good' : password.length >= 10 ? 'Minimum met — longer is better' : 'At least 10 characters';
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError('');
    if (password.length < 10) { setError('Password must be at least 10 characters.'); return; }
    if (password !== confirm) { setError('Password and confirmation do not match.'); return; }
    setBusy(true);
    try {
      const r = await apiFetch<{ admin: { email: string } }>('/api/admin/setup', {
        method: 'POST',
        body: JSON.stringify({ email: setupEmail, password, confirmPassword: confirm }),
      });
      setPassword(''); setConfirm('');
      onDone(r.admin.email);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Setup failed';
      if (message.includes('already exists')) onAlreadyExists();
      else setError(message);
    }
    setBusy(false);
  };
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-5">
      <form onSubmit={submit} className="relative w-full max-w-md border p-8 sm:p-10" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }} aria-label="Set up your admin portal">
        <p className="eyebrow">Private · /admin</p>
        <h1 className="font-heading mt-3 text-3xl font-bold">Set up your admin portal</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          First run: create your admin password. This works only once — afterwards this page becomes the normal sign-in.
          Save the password in your password manager.
        </p>
        <div className="mt-7 space-y-4">
          <Field label="Admin ID (email)">
            <TextInput type="email" required autoComplete="username" value={setupEmail}
              onChange={(e) => setSetupEmail(e.target.value)} placeholder="aranyan098@gmail.com" />
          </Field>
          <PasswordField label="Create password" value={password} onChange={setPassword} autoComplete="new-password" />
          <p className="text-xs" style={{ color: 'var(--muted)' }} role="status">{strength}</p>
          <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        <button disabled={busy || !setupEmail || !password || !confirm} className="btn-primary mt-7 w-full px-6 py-3.5 text-sm disabled:opacity-60">
          {busy ? 'Creating…' : 'Create admin account'}
        </button>
        <Link to="/" className="mt-5 block text-center text-sm hover:underline" style={{ color: 'var(--muted)' }}>← Back to portfolio</Link>
      </form>
    </main>
  );
}

/* ---------- entity list editor (search / filter / duplicate / reorder) ---------- */
function EntityEditor<T extends { _id?: string }>({
  title, items, empty, label, render, onSave, onDelete, onDuplicate, onMove, busy,
  searchText, filterLabel, filterValue, note,
}: {
  title: string; items: T[]; empty: T; label: (item: T) => string;
  render: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
  onSave: (item: T) => void; onDelete: (item: T) => void;
  onDuplicate?: (item: T) => void; onMove?: (item: T, dir: -1 | 1) => void;
  busy: boolean; searchText?: (item: T) => string;
  filterLabel?: string; filterValue?: (item: T) => string; note?: string;
}) {
  const [drafts, setDrafts] = useState<Record<string, T>>({});
  const [adding, setAdding] = useState<T | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => { setDrafts({}); }, [items]);
  const get = (item: T) => drafts[item._id || ''] || item;
  const set = (item: T, patch: Partial<T>) =>
    setDrafts((d) => ({ ...d, [item._id || '']: { ...(d[item._id || ''] || item), ...patch } }));
  const filterOptions = useMemo(
    () => (filterValue ? [...new Set(items.map(filterValue).filter(Boolean))].sort() : []),
    [items, filterValue],
  );
  const visible = items.filter((item) => {
    if (filterValue && filter !== 'all' && filterValue(item) !== filter) return false;
    if (!query.trim()) return true;
    const hay = (searchText ? searchText(item) : label(item)).toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  });

  return (
    <section>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="font-heading text-3xl font-bold">{title}</h1>
        <span className="tag">{visible.length} of {items.length}</span>
        <button onClick={() => setAdding(structuredClone(empty))} title={`Add a new ${title.toLowerCase()} item`}
          className="btn-primary ml-auto inline-flex items-center gap-2 px-4 py-2.5 text-sm"><Plus size={15} /> Add new</button>
      </div>
      {note && <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>{note}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <span className="relative min-w-56 flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} aria-hidden />
          <input className="input" style={{ paddingLeft: 36 }} placeholder={`Search ${title.toLowerCase()}…`}
            aria-label={`Search ${title}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        </span>
        {filterValue && (
          <select className="input" style={{ width: 220 }} aria-label={filterLabel || 'Filter'} title={filterLabel || 'Filter'}
            value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">{filterLabel || 'All'}</option>
            {filterOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
      </div>
      <div className="mt-6 space-y-4">
        {adding && (
          <div className="card p-6" style={{ borderColor: 'var(--accent)' }}>
            <h2 className="font-heading mb-5 font-semibold">New item</h2>
            {render(adding, (patch) => setAdding({ ...adding, ...patch }))}
            <div className="mt-6 flex gap-3">
              <button disabled={busy} onClick={() => { onSave(adding); setAdding(null); }} className="btn-primary px-5 py-2.5 text-sm disabled:opacity-60">Create</button>
              <button onClick={() => setAdding(null)} className="btn-ghost px-5 py-2.5 text-sm font-medium">Cancel</button>
            </div>
          </div>
        )}
        {visible.map((item) => {
          const current = get(item);
          const changed = JSON.stringify(current) !== JSON.stringify(item);
          const anyItem = item as AnyObj;
          const isOpen = openId === item._id;
          return (
            <div key={item._id} className="card">
              <div className="flex flex-wrap items-center gap-2 px-5 py-4">
                <button type="button" className="min-w-0 flex-1 text-left font-medium" aria-expanded={isOpen}
                  title={isOpen ? 'Collapse editor' : 'Open editor'}
                  onClick={() => setOpenId(isOpen ? null : item._id || null)}>
                  <span className="block truncate">{label(item)}</span>
                </button>
                {anyItem.visible === false && <span className="tag">hidden</span>}
                {anyItem.published === false && <span className="tag">unpublished</span>}
                {anyItem.featured && <span className="tag">featured</span>}
                {changed && <span className="tag" style={{ color: '#fbbf24' }}>unsaved</span>}
                {onMove && (
                  <>
                    <button aria-label={`Move ${label(item)} up`} title="Move up" className="btn-ghost p-2" disabled={busy}
                      onClick={() => onMove(item, -1)}><ArrowUp size={14} /></button>
                    <button aria-label={`Move ${label(item)} down`} title="Move down" className="btn-ghost p-2" disabled={busy}
                      onClick={() => onMove(item, 1)}><ArrowDown size={14} /></button>
                  </>
                )}
                {onDuplicate && (
                  <button aria-label={`Duplicate ${label(item)}`} title="Duplicate" className="btn-ghost p-2" disabled={busy}
                    onClick={() => onDuplicate(item)}><Copy size={14} /></button>
                )}
              </div>
              {isOpen && (
                <div className="border-t px-6 pb-6 pt-5" style={{ borderColor: 'var(--border)' }}>
                  {render(current, (patch) => set(item, patch))}
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button disabled={busy || !changed} onClick={() => onSave(current)} className="btn-primary px-5 py-2.5 text-sm disabled:opacity-50">Save changes</button>
                    {onDuplicate && (
                      <button disabled={busy} onClick={() => onDuplicate(item)} className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium"><Copy size={15} /> Duplicate</button>
                    )}
                    <button disabled={busy} onClick={() => onDelete(item)} className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-red-300"><Trash2 size={15} /> Delete</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {visible.length === 0 && !adding && (
          <p className="card p-8 text-center" style={{ color: 'var(--muted)' }}>
            {items.length === 0 ? 'Nothing here yet — add your first item.' : 'No items match your search/filter.'}
          </p>
        )}
      </div>
    </section>
  );
}

/* ---------- file preview + picker ---------- */
function FileThumb({ file, height = 120 }: { file: AdminFile; height?: number }) {
  const kind = fileKind(file);
  const url = assetUrl(fileUrl(file));
  if ((kind === 'image' || kind === 'svg') && url) {
    return <img src={url} alt={String(file.alt || file.altText || fileName(file))} loading="lazy"
      className="w-full rounded-lg object-cover" style={{ height, background: 'var(--bg-2)' }} />;
  }
  if (kind === 'audio' && url) {
    return <audio src={url} controls preload="metadata" className="w-full" aria-label={`Preview of ${fileName(file)}`} />;
  }
  if (kind === 'video' && url) {
    return <video src={url} controls preload="metadata" className="w-full rounded-lg" style={{ height, background: '#000' }} />;
  }
  if (kind === 'pdf' && url) {
    return <iframe src={url} title={`Preview of ${fileName(file)}`} className="w-full rounded-lg border"
      style={{ height, borderColor: 'var(--border)', background: '#fff' }} />;
  }
  return (
    <div className="grid w-full place-items-center rounded-lg border" style={{ height, borderColor: 'var(--border)', color: 'var(--muted)' }}>
      <span className="flex flex-col items-center gap-2 text-xs uppercase tracking-wide"><FileText size={26} /> {kind}</span>
    </div>
  );
}

function FilePickerModal({ title, files, loading, initialKind, onClose, onPick, onUpload }: {
  title: string; files: AdminFile[]; loading: boolean; initialKind?: string;
  onClose: () => void; onPick: (file: AdminFile) => void;
  onUpload: (file: File) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState(initialKind || 'all');
  const [folder, setFolder] = useState('all');
  const folders = [...new Set(files.map((f) => String(f.folder || '')).filter(Boolean))].sort();
  const visible = files.filter((f) => {
    if (kind !== 'all' && fileKind(f) !== kind) return false;
    if (folder !== 'all' && String(f.folder || '') !== folder) return false;
    return fileName(f).toLowerCase().includes(query.trim().toLowerCase());
  });
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 px-4 py-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="card flex max-h-full w-full max-w-3xl flex-col p-6" style={{ background: 'var(--bg-2)' }}>
        <div className="flex items-center gap-3">
          <h2 className="font-heading text-xl font-bold">{title}</h2>
          <button className="btn-ghost ml-auto p-2" aria-label="Close file picker" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <input className="input min-w-48 flex-1" placeholder="Search files…" aria-label="Search files"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className="input" style={{ width: 150 }} aria-label="File type" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="all">All types</option><option value="image">Images</option>
            <option value="svg">SVG</option><option value="pdf">PDF</option><option value="video">Video</option><option value="audio">Audio</option>
          </select>
          <select className="input" style={{ width: 170 }} aria-label="Folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
            <option value="all">All folders</option>
            {folders.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
          <label className="btn-ghost inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 text-[13px] font-medium" title="Upload a new file and use it">
            <Upload size={14} /> Upload new
            <input type="file" className="hidden" aria-label="Upload new file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,application/pdf,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,.mp3,.wav,.ogg,.m4a,.aac"
              onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) await onUpload(f); }} />
          </label>
        </div>
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
          {loading && <p role="status" className="py-10 text-center" style={{ color: 'var(--muted)' }}>Loading files…</p>}
          {!loading && visible.length === 0 && (
            <p className="py-10 text-center" style={{ color: 'var(--muted)' }}>No files match. Upload one above, or add files in the File Manager.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((f) => (
              <button key={fileId(f) || fileUrl(f)} type="button" onClick={() => onPick(f)}
                title={`Use ${fileName(f)}`} className="project-card p-3 text-left">
                <FileThumb file={f} height={96} />
                <span className="mt-2 block truncate text-sm font-medium">{fileName(f)}</span>
                <span className="block text-xs" style={{ color: 'var(--muted)' }}>
                  {fileKind(f)} · {fmtBytes(f.size)}{f.folder ? ` · ${f.folder}` : ''}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const PreviewSiteView = SiteView as React.ComponentType<AnyObj>;
/* Identity-stable cache for the filtered event list (keeps EntityEditor
   drafts from resetting on every render). */
let eventItemsCache: { source: unknown; items: Experience[] } = { source: null, items: [] };

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [setupEmail, setSetupEmail] = useState('');
  const [email, setEmail] = useState('');
  const [data, setData] = useState<AdminSite | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [theme, setTheme] = useState<Theme | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [module, setModule] = useState<ModuleId>('dashboard');
  const [moduleSearch, setModuleSearch] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [toasts, setToasts] = useState<{ id: number; kind: 'ok' | 'error'; text: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; label: string; action: () => void | Promise<void> }>(null);
  const [selectedSection, setSelectedSection] = useState('hero');
  const [selectedElement, setSelectedElement] = useState('');
  const [dragSection, setDragSection] = useState<string | null>(null);
  const [autosaveEnabled, setAutosaveEnabled] = useState(true);
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string>('');
  const [files, setFiles] = useState<AdminFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState('');
  const [picker, setPicker] = useState<null | { title: string; kind?: string }>(null);
  const pickerCb = useRef<((url: string, file: AdminFile) => void) | null>(null);
  /* preview panel */
  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewWidth, setPreviewWidth] = useState(560);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewSource, setPreviewSource] = useState<'draft' | 'published'>('draft');
  const [compare, setCompare] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  /* module-local UI state */
  const [paletteName, setPaletteName] = useState('');
  const [animPresetName, setAnimPresetName] = useState('');
  const [animReplay, setAnimReplay] = useState(0);
  const [customTemplate, setCustomTemplate] = useState('text');
  const [pageTab, setPageTab] = useState<'home' | 'project' | 'chrome'>('home');
  const [fileQuery, setFileQuery] = useState('');
  const [fileKindFilter, setFileKindFilter] = useState('all');
  const [fileFolderFilter, setFileFolderFilter] = useState('all');
  const [uploadFolder, setUploadFolder] = useState('');
  const [selectedFileId, setSelectedFileId] = useState('');
  const [fileEdit, setFileEdit] = useState<{ name: string; folder: string; alt: string }>({ name: '', folder: '', alt: '' });
  const [inboxQuery, setInboxQuery] = useState('');
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; trail: { x: number; y: number }[] }>({ x: 120, y: 80, trail: [] });
  const [cursorClick, setCursorClick] = useState(0);
  const [cursorHover, setCursorHover] = useState(false);
  const [guestbook, setGuestbook] = useState<GuestbookEntry[]>([]);
  const [guestbookError, setGuestbookError] = useState('');
  const [guestbookFilter, setGuestbookFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [shelfItems, setShelfItems] = useState<ShelfItem[]>([]);
  const [shelfError, setShelfError] = useState('');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsError, setStatsError] = useState('');

  const notify = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-4), { id, kind: 'ok' as const, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const fail = useCallback((err: unknown) => {
    const text = err instanceof Error ? err.message : 'Something went wrong';
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-4), { id, kind: 'error' as const, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6500);
  }, []);

  const dirty = useMemo(
    () => Boolean(content && theme && JSON.stringify({ c: content, t: theme }) !== savedSnapshot),
    [content, theme, savedSnapshot],
  );
  const dirtyRef = useRef(false);
  useEffect(() => { dirtyRef.current = dirty; }, [dirty]);

  const loadFiles = useCallback(async () => {
    setFilesLoading(true);
    try {
      setFiles(await listAdminFiles());
      setFilesError('');
    } catch (err) {
      setFilesError(err instanceof Error ? err.message : 'Could not load files');
    }
    setFilesLoading(false);
  }, []);

  const loadExtras = useCallback(async () => {
    // Guestbook / shelf / stats are newer endpoints: fail gracefully so the
    // rest of the studio keeps working if they are unavailable.
    try { setGuestbook(await listGuestbook()); setGuestbookError(''); }
    catch (err) { setGuestbookError(err instanceof Error ? err.message : 'Guestbook unavailable'); }
    try { setShelfItems(await listShelf()); setShelfError(''); }
    catch (err) { setShelfError(err instanceof Error ? err.message : 'Shelf unavailable'); }
    try { setStats(await getAdminStats()); setStatsError(''); }
    catch (err) { setStats(null); setStatsError(err instanceof Error ? err.message : 'Stats unavailable'); }
  }, []);

  const loadAll = useCallback(async (force = false) => {
    const site = await apiFetch<AdminSite>('/api/admin/site');
    setData(site);
    setUnread(site.unread);
    if (force || !dirtyRef.current) {
      setContent(structuredClone(site.draftContent));
      setTheme(structuredClone(site.draftTheme));
      setSavedSnapshot(JSON.stringify({ c: site.draftContent, t: site.draftTheme }));
    }
    const inbox = await apiFetch<{ messages: ContactMessage[]; unread: number }>('/api/admin/messages');
    setMessages(inbox.messages); setUnread(inbox.unread);
    void loadFiles();
    void loadExtras();
  }, [loadFiles, loadExtras]);

  useEffect(() => {
    apiFetch<{ admin: { email: string } }>('/api/admin/me')
      .then(async (r) => { setEmail(r.admin.email); setAuthed(true); await loadAll(true); })
      .catch(async () => {
        try {
          const status = await apiFetch<{ needsSetup: boolean; adminEmail: string | null }>('/api/admin/setup-status');
          setNeedsSetup(status.needsSetup);
          if (status.adminEmail) setSetupEmail(status.adminEmail);
        } catch { setNeedsSetup(false); }
        setAuthed(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Live inbox + guestbook + stats polling (paused when tab hidden).
     Preview itself is instant: it renders draft state directly, no save
     needed; autosave persists the draft 2.5s after edits. */
  useEffect(() => {
    if (!authed) return;
    const tick = () => {
      if (document.hidden) return;
      apiFetch<{ messages: ContactMessage[]; unread: number }>('/api/admin/messages')
        .then((r) => { setMessages(r.messages); setUnread(r.unread); })
        .catch(() => undefined);
      listGuestbook().then(setGuestbook).catch(() => undefined);
      getAdminStats().then(setStats).catch(() => undefined);
    };
    const id = setInterval(tick, 15000);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [authed]);

  /* Undo/redo over draft content+theme snapshots (debounced). */
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const lastSnapshot = useRef('');
  const applyingHistory = useRef(false);
  const [, setHistoryTick] = useState(0);
  useEffect(() => {
    if (!content || !theme) return;
    const snap = JSON.stringify({ c: content, t: theme });
    if (!lastSnapshot.current) { lastSnapshot.current = snap; return; }
    if (applyingHistory.current) { applyingHistory.current = false; lastSnapshot.current = snap; return; }
    if (snap === lastSnapshot.current) return;
    const prev = lastSnapshot.current;
    const id = setTimeout(() => {
      undoStack.current = [...undoStack.current.slice(-49), prev];
      redoStack.current = [];
      lastSnapshot.current = snap;
      setHistoryTick((n) => n + 1);
    }, 700);
    return () => clearTimeout(id);
  }, [content, theme]);

  const applySnapshot = useCallback((snap: string) => {
    const parsed = JSON.parse(snap) as { c: Content; t: Theme };
    applyingHistory.current = true;
    setContent(structuredClone(parsed.c));
    setTheme(structuredClone(parsed.t));
  }, []);
  const undo = useCallback(() => {
    const prev = undoStack.current.pop();
    if (!prev || !content || !theme) return;
    redoStack.current.push(JSON.stringify({ c: content, t: theme }));
    applySnapshot(prev);
    setHistoryTick((n) => n + 1);
  }, [content, theme, applySnapshot]);
  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next || !content || !theme) return;
    undoStack.current.push(JSON.stringify({ c: content, t: theme }));
    applySnapshot(next);
    setHistoryTick((n) => n + 1);
  }, [content, theme, applySnapshot]);

  /* Draft save / autosave / publish */
  const savingRef = useRef(false);
  const failedSnapshot = useRef('');
  const saveDraft = useCallback(async (silent = false): Promise<boolean> => {
    if (!content || !theme || savingRef.current) return false;
    const snapshot = JSON.stringify({ c: content, t: theme });
    const contentPayload = structuredClone(content) as AnyObj;
    const themePayload = structuredClone(theme) as AnyObj;
    // Mirror studio objects between content and theme (both are read by
    // different parts of the public site / server validation).
    if (themePayload.seo) contentPayload.seo = themePayload.seo;
    if (themePayload.settings) contentPayload.settings = themePayload.settings;
    if (themePayload.resume) contentPayload.resume = themePayload.resume;
    if (Array.isArray(contentPayload.customSections)) {
      themePayload.layout = { ...(themePayload.layout || {}), customSections: contentPayload.customSections };
    }
    savingRef.current = true;
    setAutosaveStatus('saving');
    if (!silent) setBusy(true);
    try {
      await apiFetch('/api/admin/draft/content', { method: 'PUT', body: JSON.stringify({ data: contentPayload }) });
      await apiFetch('/api/admin/draft/theme', { method: 'PUT', body: JSON.stringify({ data: themePayload }) });
      setSavedSnapshot(snapshot);
      failedSnapshot.current = '';
      setAutosaveStatus('saved');
      setLastSavedAt(new Date().toISOString());
      if (!silent) notify('Draft saved. Publish to make it live on the public site.');
      return true;
    } catch (err) {
      failedSnapshot.current = snapshot;
      setAutosaveStatus('error');
      fail(err);
      return false;
    } finally {
      savingRef.current = false;
      if (!silent) setBusy(false);
    }
  }, [content, theme, notify, fail]);
  const saveDraftRef = useRef(saveDraft);
  useEffect(() => { saveDraftRef.current = saveDraft; }, [saveDraft]);

  useEffect(() => {
    if (!authed || !autosaveEnabled || !dirty || !content || !theme) return;
    const snapshot = JSON.stringify({ c: content, t: theme });
    if (snapshot === failedSnapshot.current) return; // don't retry-loop a rejected draft
    const id = setTimeout(() => { void saveDraftRef.current(true); }, 2500);
    return () => clearTimeout(id);
  }, [authed, autosaveEnabled, dirty, content, theme]);

  const publish = useCallback(async () => {
    setBusy(true);
    try {
      if (dirtyRef.current) {
        const ok = await saveDraftRef.current(true);
        if (!ok) { setBusy(false); return; }
      }
      const r = await apiFetch<{ publishedAt: string }>('/api/admin/publish', { method: 'POST' });
      undoStack.current = []; redoStack.current = []; lastSnapshot.current = '';
      await loadAll(true);
      notify(`Published at ${new Date(r.publishedAt).toLocaleString()}. The public site now serves this version.`);
    } catch (err) { fail(err); }
    setBusy(false);
  }, [loadAll, notify, fail]);

  const restorePrevious = useCallback(async () => {
    setBusy(true);
    try {
      await apiFetch('/api/admin/restore-previous', { method: 'POST' });
      undoStack.current = []; redoStack.current = []; lastSnapshot.current = '';
      await loadAll(true);
      notify('Previous published version restored.');
    } catch (err) { fail(err); }
    setBusy(false);
  }, [loadAll, notify, fail]);

  const restoreVersion = useCallback(async (id: string, label: string) => {
    setBusy(true);
    try {
      await apiFetch(`/api/admin/restore-version/${id}`, { method: 'POST' });
      undoStack.current = []; redoStack.current = []; lastSnapshot.current = '';
      await loadAll(true);
      notify(`Version "${label}" restored and live.`);
    } catch (err) { fail(err); }
    setBusy(false);
  }, [loadAll, notify, fail]);

  const cancelChanges = useCallback(() => {
    if (!savedSnapshot) return;
    applySnapshot(savedSnapshot);
    notify('Unsaved changes discarded — back to the last saved draft.');
  }, [savedSnapshot, applySnapshot, notify]);

  /* Keyboard shortcuts: Ctrl+S save, Ctrl+Shift+P publish, Ctrl+Z/Y undo/redo. */
  useEffect(() => {
    if (!authed) return;
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 's') { e.preventDefault(); void saveDraftRef.current(false); return; }
      if (key === 'p' && e.shiftKey) {
        e.preventDefault();
        setConfirm({
          title: 'Publish to the public site?',
          body: 'Your draft content and theme will become live immediately, without redeploying. The current published version is snapshotted first.',
          label: 'Yes, publish', action: publish,
        });
        return;
      }
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable]')) return;
      if (key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if (key === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authed, undo, redo, publish]);

  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setNotice(null);
    const form = new FormData(e.currentTarget);
    try {
      const r = await apiFetch<{ admin: { email: string } }>('/api/admin/login', {
        method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      setEmail(r.admin.email); setAuthed(true); await loadAll(true); notify('Welcome back, Aranyan.');
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Sign-in failed' });
    }
    setBusy(false);
  };

  const logout = async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    setAuthed(false); setData(null);
  };

  /* Generic entity CRUD (preserves any unsaved draft edits). */
  const crudSave = async (path: string, item: { _id?: string }) => {
    setBusy(true);
    try {
      const payload = stripEntity(item as AnyObj);
      for (const key of ['responsibilities', 'tags']) {
        if (Array.isArray(payload[key])) payload[key] = payload[key].map((x: unknown) => String(x).trim()).filter(Boolean);
      }
      if (Array.isArray(payload.gallery)) payload.gallery = payload.gallery.filter((x: unknown) => String(x).trim());
      if (item._id) await apiFetch(`${path}/${item._id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await apiFetch(path, { method: 'POST', body: JSON.stringify(payload) });
      await loadAll();
      notify('Saved. Published/visible items update on the public site straight away; Publish snapshots a version.');
    } catch (err) { fail(err); }
    setBusy(false);
  };
  const crudDelete = (path: string, item: { _id?: string }, label: string) => {
    if (!item._id) return;
    setConfirm({
      title: `Delete "${label}"?`, body: 'This permanently deletes the item. This cannot be undone from here (a published version snapshot may still contain it).',
      label: 'Delete',
      action: async () => {
        setBusy(true);
        try { await apiFetch(`${path}/${item._id}`, { method: 'DELETE' }); await loadAll(); notify('Deleted.'); }
        catch (err) { fail(err); }
        setBusy(false);
      },
    });
  };
  const crudDuplicate = async (collection: string, item: { _id?: string }, label: string) => {
    if (!item._id) return;
    setBusy(true);
    try {
      await duplicateEntity(collection, item._id);
      await loadAll();
      notify(`Duplicated "${label}". Edit the copy, then save it.`);
    } catch (err) { fail(err); }
    setBusy(false);
  };
  const crudMove = async (path: string, items: { _id?: string; order?: number }[], item: { _id?: string }, dir: -1 | 1) => {
    const idx = items.findIndex((x) => x._id === item._id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= items.length) return;
    const a = items[idx]; const b = items[j];
    setBusy(true);
    try {
      await apiFetch(`${path}/${a._id}`, { method: 'PUT', body: JSON.stringify({ ...stripEntity(a as AnyObj), order: j + 1 }) });
      await apiFetch(`${path}/${b._id}`, { method: 'PUT', body: JSON.stringify({ ...stripEntity(b as AnyObj), order: idx + 1 }) });
      await loadAll();
      notify('Order updated.');
    } catch (err) { fail(err); }
    setBusy(false);
  };

  const openPicker = (title: string, cb: (url: string, file: AdminFile) => void, kind?: string) => {
    pickerCb.current = cb;
    setPicker({ title, kind });
    void loadFiles();
  };

  if (authed === null) return <div className="grid min-h-screen place-items-center" role="status">Checking session…</div>;

  if (!authed && needsSetup) {
    return (
      <SetupForm
        adminEmail={setupEmail}
        onDone={async (adminEmail) => {
          setNeedsSetup(false); setEmail(adminEmail); setAuthed(true);
          await loadAll(true); notify('Admin portal ready — welcome, Aranyan.');
        }}
        onAlreadyExists={() => {
          setNeedsSetup(false);
          setNotice({ kind: 'error', text: 'Admin account already exists. Please sign in.' });
        }}
      />
    );
  }

  if (!authed) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden px-5">
        <form onSubmit={login} className="relative w-full max-w-md border p-8 sm:p-10" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }} aria-label="Admin login">
          <p className="eyebrow">Private · /admin</p>
          <h1 className="font-heading mt-3 text-3xl font-bold">Admin login</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>No public registration. Sign in with your Admin ID and password.</p>
          <div className="mt-7 space-y-4">
            <Field label="Email"><TextInput name="email" type="email" required autoComplete="username" placeholder="aranyan098@gmail.com" /></Field>
            <Field label="Password"><TextInput name="password" type="password" required autoComplete="current-password" placeholder="••••••••••••" /></Field>
          </div>
          {notice && <p role="alert" className="mt-4 text-sm text-red-300">{notice.text}</p>}
          <button disabled={busy} className="btn-primary mt-7 w-full px-6 py-3.5 text-sm disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
          <Link to="/" className="mt-5 block text-center text-sm hover:underline" style={{ color: 'var(--muted)' }}>← Back to portfolio</Link>
        </form>
      </main>
    );
  }

  if (!data || !content || !theme) return <div className="grid min-h-screen place-items-center" role="status">Loading Admin Studio…</div>;

  /* ----- draft accessors ----- */
  const C = content as AnyObj;
  const T = theme as AnyObj;
  const getC = (path: string, fallback?: any) => getPath(C, path, fallback);
  const getT = (path: string, fallback?: any) => getPath(T, path, fallback);
  const setC = (path: string, value: unknown) => setContent((prev) => (prev ? withPaths(prev, [[path, value]]) : prev));
  const setCMany = (entries: [string, unknown][]) => setContent((prev) => (prev ? withPaths(prev, entries) : prev));
  const setT = (path: string, value: unknown) => setTheme((prev) => (prev ? withPaths(prev, [[path, value]]) : prev));
  const setTMany = (entries: [string, unknown][]) => setTheme((prev) => (prev ? withPaths(prev, entries) : prev));
  const setHero = (patch: AnyObj) => setContent({ ...content, hero: { ...content.hero, ...patch } });
  const setAbout = (patch: AnyObj) => setContent({ ...content, about: { ...content.about, ...patch } });

  const sectionsOrder: string[] = Array.isArray(C.sectionsOrder) && C.sectionsOrder.length ? C.sectionsOrder : [...BUILTIN_SECTIONS];
  const hiddenSections: string[] = Array.isArray(C.hiddenSections) ? C.hiddenSections : [];
  const customSections: AnyObj[] = Array.isArray(C.customSections) ? C.customSections : [];
  const sectionTitle = (sec: string): string => {
    const custom = customSections.find((s) => s.id === sec);
    return String(getC(`sectionTitles.${sec}`, '') || custom?.title || SECTION_DEFAULT_TITLE[sec] || sec);
  };
  const isCustomSection = (sec: string) => customSections.some((s) => s.id === sec);

  const visibleEntities = {
    projects: data.projects.filter((p: AnyObj) => p.published && p.visible !== false),
    skills: data.skills.filter((s: AnyObj) => s.visible !== false),
    experience: data.experience.filter((e: AnyObj) => e.visible !== false),
    certificates: data.certificates.filter((c: AnyObj) => c.visible !== false),
  };
  const previewExtras = {
    shelf: shelfItems.filter((x) => x.visible !== false),
    guestbook: guestbook.filter((g) => g.status === 'approved' || g.approved),
  };
  const previewSite = previewSource === 'draft'
    ? { content, theme, ...visibleEntities, ...previewExtras, fromApi: true }
    : { content: data.publishedContent, theme: data.publishedTheme, ...visibleEntities, ...previewExtras, fromApi: true };
  const previewTheme = (previewSource === 'draft' ? theme : data.publishedTheme) as Theme;

  const diffs: string[] = [];
  diffPaths(content, data.publishedContent, 'content', diffs);
  diffPaths(theme, data.publishedTheme, 'theme', diffs);

  const timestamps = {
    draft: data.draftUpdatedAt || data.draftContentUpdatedAt || getPath(data, 'timestamps.draftUpdatedAt'),
    published: data.lastPublishedAt || data.publishedUpdatedAt || data.publishedAt || getPath(data, 'timestamps.publishedAt'),
    content: data.contentUpdatedAt || getPath(data, 'timestamps.contentUpdatedAt'),
    theme: data.themeUpdatedAt || getPath(data, 'timestamps.themeUpdatedAt'),
  };

  const askPublish = () => setConfirm({
    title: 'Publish to the public site?',
    body: `Your draft content and theme (${diffs.length} change${diffs.length === 1 ? '' : 's'} vs published) will become live immediately, without redeploying. The current published version is snapshotted first so you can restore it.`,
    label: 'Yes, publish', action: publish,
  });

  /* Click-to-edit: from SiteView callbacks, with a DOM fallback so it works
     even where the public components don't emit selection events yet. */
  const openEditorFor = (section?: string, element?: string) => {
    let sec = section && (sectionsOrder.includes(section) || BUILTIN_SECTIONS.includes(section)) ? section : '';
    const el = (element || '').toLowerCase();
    // Element ids from the public site look like "hero.headline",
    // "about.education", "skills.title", "custom.<id>.title".
    if (!sec && el.includes('.')) {
      const [head, second] = el.split('.');
      if (head === 'custom' && second) sec = second;
      else if (BUILTIN_SECTIONS.includes(head) || sectionsOrder.includes(head)) sec = head;
    }
    if (sec) setSelectedSection(sec);
    setSelectedElement(element || sec);
    if (el.includes('headline') || el.includes('hero') || sec === 'hero') setModule('pages');
    else if (sec === 'about' || sec === 'now' || sec === 'contact') setModule('pages');
    else if (sec === 'skills') setModule('skills');
    else if (sec === 'projects') setModule('projects');
    else if (sec === 'experience') setModule('experience');
    else if (sec === 'certifications') setModule('certificates');
    else if (sec === 'shelf') setModule('shelf');
    else if (sec === 'guestbook') setModule('guestbook');
    else if (el.includes('education')) setModule('education');
    else if (sec) setModule('sections');
    notify(`Editing ${element || (sec ? sectionTitle(sec) : 'selection')} — changes preview live on the right.`);
  };
  const normaliseSelection = (raw: unknown, kind: 'element' | 'section') => {
    if (typeof raw === 'string') {
      if (kind === 'section') openEditorFor(raw, '');
      else openEditorFor(BUILTIN_SECTIONS.includes(raw) ? raw : '', raw);
      return;
    }
    const o = (raw || {}) as AnyObj;
    openEditorFor(String(o.section || o.sectionId || o.id || ''), String(o.element || o.elementId || o.field || o.label || ''));
  };
  const onPreviewClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) e.preventDefault();
    const text = (target.textContent || '').trim();
    if (text && (text === content.hero.headline || text === content.hero.subheadline)) { openEditorFor('hero', 'hero headline'); return; }
    if (text && text === content.about.heading) { openEditorFor('about', 'about heading'); return; }
    let node: HTMLElement | null = target;
    while (node) {
      if (node.id && (BUILTIN_SECTIONS.includes(node.id) || sectionsOrder.includes(node.id))) {
        const heading = target.closest('h1, h2, h3');
        openEditorFor(node.id, heading ? `${sectionTitle(node.id)} title` : '');
        return;
      }
      node = node.parentElement;
    }
  };

  const startPreviewDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = previewWidth;
    const onMove = (ev: MouseEvent) => setPreviewWidth(Math.max(320, Math.min(960, startWidth + (startX - ev.clientX))));
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  /* ================= module renderers ================= */
  const goModule = (m: ModuleId) => setModule(m);

  const renderDashboard = () => {
    const statsAny = (stats || {}) as AnyObj;
    const visitors = statsAny.views?.total ?? stats?.visitors ?? stats?.visitorCount ?? stats?.totalVisitors ?? stats?.pageViews;
    const contactTotal = statsAny.contacts?.total ?? stats?.contactCount ?? stats?.messages ?? messages.length;
    const seriesRaw = statsAny.views?.byDay || stats?.contactsByDay || stats?.messagesByDay || stats?.daily || stats?.chart || [];
    let series = (seriesRaw as AnyObj[]).map((d: AnyObj) => ({
      label: String(d.label || d.date || d.day || ''),
      value: Number(d.count ?? d.value ?? (d as AnyObj).contacts ?? 0),
    })).filter((d: { label: string }) => d.label);
    if (!series.length && messages.length) {
      // Fall back to real inbox data grouped by day.
      const byDay = new Map<string, number>();
      for (const m of messages) {
        const day = new Date(m.createdAt).toISOString().slice(0, 10);
        byDay.set(day, (byDay.get(day) || 0) + 1);
      }
      series = [...byDay.entries()].sort().slice(-14).map(([label, value]) => ({ label, value }));
    }
    const pendingGuestbook = guestbook.filter((g) => !(g.approved || g.status === 'approved') && g.status !== 'rejected').length;
    const statCards: [string, ReactNode, string, ModuleId][] = [
      ['Visitors', visitors === undefined ? '—' : visitors, statsError ? 'Stats endpoint unavailable yet' : 'From /api/admin/stats', 'dashboard'],
      ['Contact messages', contactTotal, `${unread} unread`, 'inbox'],
      ['Projects', data.projects.length, `${visibleEntities.projects.length} visible/published`, 'projects'],
      ['Guestbook pending', pendingGuestbook, guestbookError ? 'Guestbook endpoint unavailable yet' : 'Awaiting moderation', 'guestbook'],
      ['Skills', data.skills.length, `${new Set(data.skills.map((s) => s.category)).size} categories`, 'skills'],
      ['Certificates', data.certificates.length, 'In the public gallery', 'certificates'],
      ['Files', files.length, filesError ? 'File manager unavailable yet' : 'In the file manager', 'files'],
      ['Draft changes', diffs.length, dirty ? 'Unsaved draft edits' : 'Draft saved', 'publish'],
    ];
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Dashboard</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Welcome back, Aranyan. Edit anything on the left — the live preview on the right updates instantly.
            Draft autosaves{autosaveEnabled ? ' on' : ' off'} · {dirty ? 'unsaved changes' : 'all changes saved'}
            {lastSavedAt ? ` · last saved ${fmtDate(lastSavedAt)}` : ''}
            {timestamps.published ? ` · last published ${fmtDate(timestamps.published)}` : ''}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map(([label, value, sub, target]) => (
            <button key={label} onClick={() => goModule(target)} title={`Open ${MODULE_LABEL[target]}`} className="card hover-lift p-5 text-left">
              <p className="text-sm" style={{ color: 'var(--muted)' }}>{label}</p>
              <p className="grad-text font-heading mt-2 text-4xl font-extrabold">{value}</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>{sub}</p>
            </button>
          ))}
        </div>
        <Card title={statsAny.views?.byDay?.length ? 'Visitors per day (last 30 days)' : 'Contact messages over time'}
          desc={statsError ? `Stats endpoint not available yet (${statsError}) — charting your real inbox instead.` : `From /api/admin/stats · ${contactTotal} contact message(s), ${unread} unread · guestbook ${statsAny.guestbook?.pending ?? 0} pending / ${statsAny.guestbook?.approved ?? 0} approved.`}>
          {series.length === 0
            ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No contact submissions yet. They will appear here when someone uses the public contact form.</p>
            : (
              <>
                <BarChart3D theme={theme} title="Visitors and messages over time"
                  data={series.map((d) => ({ label: d.label.slice(5), value: d.value }))} />
                <div className="mt-14">
                  <BarChart3D theme={theme} title="Totals"
                    data={[
                      { label: 'Page views', value: Number(visitors) || 0 },
                      { label: 'Messages', value: Number(contactTotal) || 0 },
                      { label: 'Guestbook pending', value: pendingGuestbook },
                      { label: 'Guestbook approved', value: guestbook.filter((g) => g.approved || g.status === 'approved').length },
                    ]} />
                </div>
              </>
            )}
        </Card>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Recent messages">
            {messages.length === 0
              ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No contact submissions yet.</p>
              : <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {messages.slice(0, 5).map((m) => (
                    <li key={m._id} className="flex items-center gap-3 py-3 text-sm">
                      {m.read ? <MailOpen size={16} style={{ color: 'var(--muted)' }} /> : <Mail size={16} style={{ color: 'var(--accent-2)' }} />}
                      <span className="font-medium">{m.name}</span>
                      <span className="truncate" style={{ color: 'var(--muted)' }}>{m.subject || m.message}</span>
                      <span className="ml-auto shrink-0 text-xs" style={{ color: 'var(--muted)' }}>{new Date(m.createdAt).toLocaleDateString()}</span>
                    </li>
                  ))}
                </ul>}
            <button onClick={() => goModule('inbox')} className="btn-ghost mt-4 px-4 py-2 text-sm font-medium">Open inbox</button>
          </Card>
          <Card title="Quick actions & shortcuts">
            <div className="flex flex-wrap gap-2">
              {(['pages', 'colours', 'typography', 'animation', 'files', 'publish'] as ModuleId[]).map((m) => (
                <button key={m} onClick={() => goModule(m)} className="btn-ghost px-4 py-2 text-sm font-medium">{MODULE_LABEL[m]}</button>
              ))}
            </div>
            <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
              Keyboard: <strong>Ctrl+S</strong> save draft · <strong>Ctrl+Shift+P</strong> publish ·
              <strong> Ctrl+Z</strong> undo · <strong>Ctrl+Shift+Z / Ctrl+Y</strong> redo.
              Click any element in the live preview to jump to its editor.
            </p>
            <div className="mt-4">
              <Toggle label="Availability badge on public site"
                checked={Boolean(getC('hero.availability.enabled', getC('availability.enabled', false)))}
                onChange={(v) => setCMany([['hero.availability.enabled', v], ['availability.enabled', v], ['availability.available', v]])} />
              <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
                Text: “{String(getC('hero.availability.text', getC('availability.text', 'Open to opportunities')))}” — edit it in Pages → Hero.
              </p>
            </div>
          </Card>
        </div>
        <Card title="Publish history">
          {data.versions.length === 0
            ? <p className="text-sm" style={{ color: 'var(--muted)' }}>Nothing published from the CMS yet.</p>
            : <ul className="space-y-2 text-sm" style={{ color: 'var(--muted)' }}>
                {data.versions.slice(0, 5).map((v) => (
                  <li key={v._id} className="flex items-center gap-3">
                    <History size={14} aria-hidden /> {v.label} — {fmtDate(v.createdAt)}
                    <button disabled={busy} title={`Restore version ${v.label}`}
                      onClick={() => setConfirm({ title: `Restore "${v.label}"?`, body: 'Content, theme and entities revert to that snapshot and go live.', label: 'Restore', action: () => restoreVersion(v._id, v.label) })}
                      className="btn-ghost ml-auto px-3 py-1.5 text-[13px] font-medium disabled:opacity-50">Restore</button>
                  </li>
                ))}
              </ul>}
        </Card>
      </section>
    );
  };

  const renderPages = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Pages</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>All public copy lives here. Changes go to the draft, preview live, and publish without redeploying.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Page">
        {([['home', 'Home page'], ['project', 'Project detail page'], ['chrome', 'Nav, footer & social']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={pageTab === id} onClick={() => setPageTab(id)}
            className={pageTab === id ? 'btn-primary px-4 py-2 text-sm' : 'btn-ghost px-4 py-2 text-sm font-medium'}>{label}</button>
        ))}
      </div>

      {pageTab === 'home' && (
        <>
          <Card title="Hero" desc="Typography-led hero — your name is the main visual focus. No personal photograph is used.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Eyebrow"><TextInput value={content.hero.eyebrow} onChange={(e) => setHero({ eyebrow: e.target.value })} /></Field>
              <Field label="Headline (name shown in hero)"><TextInput value={content.hero.headline} onChange={(e) => setHero({ headline: e.target.value })} /></Field>
              <div className="sm:col-span-2"><Field label="Sub-headline"><TextInput value={content.hero.subheadline} onChange={(e) => setHero({ subheadline: e.target.value })} /></Field></div>
              <div className="sm:col-span-2">
                <RichArea label="Introduction" rows={4} value={content.hero.intro} onChange={(v) => setHero({ intro: v })} />
              </div>
              <Field label="Location"><TextInput value={content.hero.location} onChange={(e) => setHero({ location: e.target.value })} /></Field>
              <Field label="Email"><TextInput value={content.hero.email} onChange={(e) => setHero({ email: e.target.value })} /></Field>
              <Field label="GitHub URL"><TextInput value={content.hero.github} onChange={(e) => setHero({ github: e.target.value })} /></Field>
              <Field label="LinkedIn URL"><TextInput value={content.hero.linkedin} onChange={(e) => setHero({ linkedin: e.target.value })} /></Field>
              <div className="rounded-xl border p-4 sm:col-span-2" style={{ borderColor: 'var(--border)' }}>
                <Toggle label="Show availability badge"
                  checked={Boolean(getC('hero.availability.enabled', getC('availability.enabled', false)))}
                  onChange={(v) => setCMany([['hero.availability.enabled', v], ['availability.enabled', v], ['availability.available', v]])} />
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field label="Badge text">
                    <TextInput value={String(getC('hero.availability.text', getC('availability.text', 'Open to opportunities')))}
                      onChange={(e) => setCMany([['hero.availability.text', e.target.value], ['availability.text', e.target.value], ['availability.label', e.target.value]])} />
                  </Field>
                  <SelectField label="Badge status" value={String(getC('availability.status', 'open'))}
                    options={[['open', 'Open'], ['busy', 'Busy'], ['closed', 'Closed']]}
                    onChange={(v) => setC('availability.status', v)} />
                </div>
              </div>
            </div>
          </Card>

          <Card title="About">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Heading"><TextInput value={content.about.heading} onChange={(e) => setAbout({ heading: e.target.value })} /></Field>
              <Field label="Career interests (one per line)">
                <Area rows={3} value={content.about.interests.join('\n')}
                  onChange={(e) => setAbout({ interests: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })} />
              </Field>
              <div className="sm:col-span-2">
                <RichArea label="About text" rows={6} value={content.about.body} onChange={(v) => setAbout({ body: v })} />
              </div>
            </div>
            <button onClick={() => goModule('education')} className="btn-ghost mt-4 px-4 py-2 text-sm font-medium">Edit education →</button>
          </Card>

          <Card title="Now / currently exploring">
            <div className="grid gap-5">
              <Field label="Heading"><TextInput value={content.now?.heading || ''} onChange={(e) => setC('now.heading', e.target.value)} /></Field>
              <RichArea label="Currently exploring…" rows={3} value={content.now?.body || ''} onChange={(v) => setC('now.body', v)} />
            </div>
          </Card>

          <Card title="Contact section">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Heading"><TextInput value={content.contact.heading} onChange={(e) => setC('contact.heading', e.target.value)} /></Field>
              <Field label="Button text"><TextInput value={String(getC('contact.buttonText', 'Send message'))} onChange={(e) => setC('contact.buttonText', e.target.value)} /></Field>
              <div className="sm:col-span-2">
                <RichArea label="Text" rows={3} value={content.contact.body} onChange={(v) => setC('contact.body', v)} />
              </div>
            </div>
          </Card>
        </>
      )}

      {pageTab === 'project' && (
        <Card title="Project detail page" desc="Labels shown on /projects/:slug pages. Project data itself is edited in Projects.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Back link text"><TextInput value={String(getC('projectPage.backLabel', '← All projects'))} onChange={(e) => setC('projectPage.backLabel', e.target.value)} /></Field>
            <Field label="Gallery heading"><TextInput value={String(getC('projectPage.galleryHeading', 'Gallery'))} onChange={(e) => setC('projectPage.galleryHeading', e.target.value)} /></Field>
            <Field label="GitHub button text"><TextInput value={String(getC('projectPage.githubLabel', 'View code'))} onChange={(e) => setC('projectPage.githubLabel', e.target.value)} /></Field>
            <Field label="Live demo button text"><TextInput value={String(getC('projectPage.liveLabel', 'Live demo'))} onChange={(e) => setC('projectPage.liveLabel', e.target.value)} /></Field>
            <div className="sm:col-span-2">
              <RichArea label="Empty / not-found text" rows={2} value={String(getC('projectPage.emptyText', ''))} onChange={(v) => setC('projectPage.emptyText', v)} />
            </div>
          </div>
          <button onClick={() => goModule('projects')} className="btn-ghost mt-4 px-4 py-2 text-sm font-medium">Edit projects →</button>
        </Card>
      )}

      {pageTab === 'chrome' && (
        <>
          <Card title="Navigation">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Site name (nav / footer)"><TextInput value={String(getT('settings.siteName', getC('nav.siteName', 'Aranyan T.')))}
                onChange={(e) => { setTMany([['settings.siteName', e.target.value], ['settings.siteTitle', e.target.value]]); setC('nav.siteName', e.target.value); }} /></Field>
              <Field label="Contact button text"><TextInput value={String(getC('nav.contactLabel', 'Contact Me'))} onChange={(e) => setC('nav.contactLabel', e.target.value)} /></Field>
              <Toggle label="Show navigation bar" checked={Boolean(getT('settings.showNav', true))} onChange={(v) => setT('settings.showNav', v)} />
              <Toggle label="Show contact button in nav" checked={Boolean(getC('nav.showContact', true))} onChange={(v) => setC('nav.showContact', v)} />
            </div>
          </Card>
          <Card title="Footer">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Footer text"><TextInput value={String(getC('footer.text', getT('settings.footerText', '')))}
                onChange={(e) => { setC('footer.text', e.target.value); setT('settings.footerText', e.target.value); }} /></Field>
              <Field label="Copyright line"><TextInput value={String(getC('footer.copyright', ''))} onChange={(e) => setC('footer.copyright', e.target.value)} /></Field>
              <div className="sm:col-span-2">
                <RichArea label="Footer note" rows={2} value={String(getC('footer.note', ''))} onChange={(v) => setC('footer.note', v)} />
              </div>
              <Toggle label="Show footer" checked={Boolean(getT('settings.showFooter', true))} onChange={(v) => setT('settings.showFooter', v)} />
            </div>
          </Card>
          <Card title="Social links">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="GitHub URL"><TextInput value={String(getC('social.github', content.hero.github))}
                onChange={(e) => { setC('social.github', e.target.value); setHero({ github: e.target.value }); }} /></Field>
              <Field label="LinkedIn URL"><TextInput value={String(getC('social.linkedin', content.hero.linkedin))}
                onChange={(e) => { setC('social.linkedin', e.target.value); setHero({ linkedin: e.target.value }); }} /></Field>
              <Field label="Email"><TextInput value={String(getC('social.email', content.hero.email))}
                onChange={(e) => { setC('social.email', e.target.value); setHero({ email: e.target.value }); }} /></Field>
              <Field label="Other link (label)"><TextInput value={String(getC('social.otherLabel', ''))} onChange={(e) => setC('social.otherLabel', e.target.value)} /></Field>
              <Field label="Other link (URL)"><TextInput value={String(getC('social.otherUrl', ''))} onChange={(e) => setC('social.otherUrl', e.target.value)} /></Field>
              <Toggle label="Show social links" checked={Boolean(getT('settings.showSocial', true))} onChange={(v) => setT('settings.showSocial', v)} />
            </div>
          </Card>
        </>
      )}
    </section>
  );

  const moveSection = (sec: string, dir: -1 | 1) => {
    const order = [...sectionsOrder];
    const i = order.indexOf(sec); const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setC('sectionsOrder', order);
  };
  const toggleSectionHidden = (sec: string) => {
    setC('hiddenSections', hiddenSections.includes(sec)
      ? hiddenSections.filter((x) => x !== sec)
      : [...hiddenSections, sec]);
  };
  const renameSection = (sec: string, title: string) => {
    const entries: [string, unknown][] = [[`sectionTitles.${sec}`, title]];
    setCMany(entries);
    const custom = customSections.find((s) => s.id === sec);
    if (custom) setC('customSections', customSections.map((s) => (s.id === sec ? { ...s, title } : s)));
    if (sec === 'about') setAbout({ heading: title });
    if (sec === 'now') setC('now.heading', title);
    if (sec === 'contact') setC('contact.heading', title);
  };
  const addCustomSection = (template: string, after?: string, copyFrom?: string) => {
    const id = `custom-${Date.now().toString(36)}`;
    const sourceBody = copyFrom === 'about' ? content.about.body
      : copyFrom === 'now' ? (content.now?.body || '')
      : copyFrom === 'contact' ? content.contact.body
      : copyFrom === 'hero' ? content.hero.intro : '';
    const cards = template === 'cards' ? [{ title: 'Card one', body: '' }, { title: 'Card two', body: '' }] : [];
    const title = copyFrom ? `${sectionTitle(copyFrom)} copy` : template === 'cards' ? 'New cards section' : template === 'cta' ? 'New call to action' : 'New section';
    const section: AnyObj = {
      id, type: template === 'cards' ? 'list' : template, visible: true, layout: template === 'cards' ? 'card' : 'standard',
      title, heading: title,
      body: sourceBody,
      cards, items: cards,
      ctaLabel: template === 'cta' ? 'Get in touch' : '',
      ctaUrl: template === 'cta' ? '/#contact' : '',
      buttonText: template === 'cta' ? 'Get in touch' : '',
      buttonUrl: template === 'cta' ? '/#contact' : '',
    };
    const order = [...sectionsOrder];
    const at = after ? order.indexOf(after) + 1 : order.length;
    order.splice(at < 0 ? order.length : at, 0, id);
    setCMany([['customSections', [...customSections, section]], ['sectionsOrder', order]]);
    setSelectedSection(id);
    notify(`Custom section "${section.title}" added to the draft.`);
  };
  const removeCustomSection = (sec: string) => {
    setConfirm({
      title: `Remove "${sectionTitle(sec)}"?`,
      body: 'This custom section and its content will be removed from the draft.',
      label: 'Remove section',
      action: () => {
        setCMany([
          ['customSections', customSections.filter((s) => s.id !== sec)],
          ['sectionsOrder', sectionsOrder.filter((x) => x !== sec)],
          ['hiddenSections', hiddenSections.filter((x) => x !== sec)],
        ]);
        notify('Custom section removed.');
      },
    });
  };
  const updateCustomSection = (sec: string, patch: AnyObj) =>
    setC('customSections', customSections.map((s) => (s.id === sec ? { ...s, ...patch } : s)));

  const renderSections = () => {
    const sec = selectedSection;
    const layoutPath = `layout.sections.${sec}`;
    const custom = customSections.find((s) => s.id === sec);
    const orphanCustom = customSections.filter((s) => !sectionsOrder.includes(s.id));
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Sections & Layout</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Drag rows to reorder, hide/show, rename, duplicate, or add custom sections.
            Select a section to edit its layout, colours and animation.
          </p>
        </div>
        <Card title="Page sections" desc="The published order is what visitors see. Click a section in the preview to select it here.">
          <ul className="space-y-2">
            {sectionsOrder.map((s, i) => {
              const hidden = hiddenSections.includes(s);
              return (
                <li key={s} draggable
                  onDragStart={() => setDragSection(s)}
                  onDragEnd={() => setDragSection(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!dragSection || dragSection === s) return;
                    const order = sectionsOrder.filter((x) => x !== dragSection);
                    order.splice(order.indexOf(s), 0, dragSection);
                    setC('sectionsOrder', order);
                    setDragSection(null);
                  }}
                  className="flex cursor-grab flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 active:cursor-grabbing"
                  style={{
                    borderColor: sec === s ? 'var(--accent)' : 'var(--border)',
                    opacity: hidden ? 0.55 : 1,
                    background: sec === s ? 'color-mix(in srgb, var(--accent) 8%, transparent)' : undefined,
                  }}>
                  <span className="font-heading font-semibold" style={{ color: 'var(--accent-2)' }}>{String(i + 1).padStart(2, '0')}</span>
                  <button type="button" className="min-w-28 flex-1 text-left font-medium" title={`Edit ${sectionTitle(s)} layout`}
                    onClick={() => setSelectedSection(s)}>
                    {sectionTitle(s)} <span className="text-xs font-normal" style={{ color: 'var(--muted)' }}>({s})</span>
                  </button>
                  {hidden && <span className="tag">hidden</span>}
                  {isCustomSection(s) && <span className="tag">custom</span>}
                  <span className="flex gap-1.5">
                    <button aria-label={`Move ${s} up`} title="Move up" className="btn-ghost p-2" onClick={() => moveSection(s, -1)}><ArrowUp size={14} /></button>
                    <button aria-label={`Move ${s} down`} title="Move down" className="btn-ghost p-2" onClick={() => moveSection(s, 1)}><ArrowDown size={14} /></button>
                    <button className="btn-ghost px-3 py-2 text-[13px] font-medium" title={hidden ? 'Show section' : 'Hide section'}
                      onClick={() => toggleSectionHidden(s)}>{hidden ? 'Show' : 'Hide'}</button>
                    <button className="btn-ghost px-3 py-2 text-[13px] font-medium" title="Duplicate as an editable custom section"
                      onClick={() => addCustomSection('text', s, s)}>Duplicate</button>
                    {isCustomSection(s) && (
                      <button aria-label={`Remove ${s}`} title="Remove custom section" className="btn-ghost p-2 text-red-300"
                        onClick={() => removeCustomSection(s)}><Trash2 size={14} /></button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {(['shelf', 'guestbook'] as const).filter((s) => !sectionsOrder.includes(s)).length > 0 && (
            <div className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
              Built-in sections not in the page order (they still show by default):{' '}
              {(['shelf', 'guestbook'] as const).filter((s) => !sectionsOrder.includes(s)).map((s) => (
                <button key={s} className="btn-ghost mr-2 px-3 py-1.5 text-[13px] font-medium"
                  onClick={() => setC('sectionsOrder', [...sectionsOrder, s])}>
                  Add {SECTION_DEFAULT_TITLE[s]} to order
                </button>
              ))}
            </div>
          )}
          {orphanCustom.length > 0 && (
            <div className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
              Custom sections not in the page order:{' '}
              {orphanCustom.map((s) => (
                <button key={s.id} className="btn-ghost mr-2 px-3 py-1.5 text-[13px] font-medium"
                  onClick={() => setC('sectionsOrder', [...sectionsOrder, s.id])}>
                  Add “{s.title}”
                </button>
              ))}
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div className="min-w-48">
              <SelectField label="New custom section template" value={customTemplate}
                options={[['text', 'Text section'], ['cards', 'Cards section'], ['cta', 'Call to action']]}
                onChange={setCustomTemplate} />
            </div>
            <button className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              onClick={() => addCustomSection(customTemplate)}><Plus size={15} /> Add custom section</button>
          </div>
        </Card>

        <Card title={`Selected section: ${sectionTitle(sec)}`} desc="Rename, layout and responsive controls for this section only.">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Field label="Section title (rename)">
              <TextInput value={sectionTitle(sec)} onChange={(e) => renameSection(sec, e.target.value)} />
            </Field>
            <SelectField label="Content alignment" value={String(getT(`${layoutPath}.alignment`, 'left'))}
              options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right']]}
              onChange={(v) => setT(`${layoutPath}.alignment`, v)} />
            <SelectField label="Card layout" value={String(getT(`${layoutPath}.cardLayout`, 'grid'))}
              options={[['grid', 'Grid'], ['list', 'List'], ['masonry', 'Masonry'], ['carousel', 'Carousel']]}
              onChange={(v) => setT(`${layoutPath}.cardLayout`, v)} />
            <Slider label="Section width (px, 0 = full)" min={0} max={1600} step={20}
              value={Number(getT(`${layoutPath}.width`, 0))} onChange={(v) => setT(`${layoutPath}.width`, v)} />
            <Slider label="Min height (px, 0 = auto)" min={0} max={1200} step={20}
              value={Number(getT(`${layoutPath}.minHeight`, 0))} onChange={(v) => setT(`${layoutPath}.minHeight`, v)} />
            <Slider label="Padding (px)" min={0} max={220} step={4}
              value={Number(getT(`${layoutPath}.padding`, getT('sectionSpacing', 112)))} onChange={(v) => setT(`${layoutPath}.padding`, v)} />
            <Slider label="Margin (px)" min={0} max={160} step={4}
              value={Number(getT(`${layoutPath}.margin`, 0))} onChange={(v) => setT(`${layoutPath}.margin`, v)} />
            <Slider label="Grid columns" min={1} max={4} step={1}
              value={Number(getT(`${layoutPath}.gridColumns`, getT('gridColumns', 2)))} onChange={(v) => setT(`${layoutPath}.gridColumns`, v)} />
            <Slider label="Card radius (px)" min={0} max={48} step={1}
              value={Number(getT(`${layoutPath}.cardRadius`, getT('cardRadius', 16)))} onChange={(v) => setT(`${layoutPath}.cardRadius`, v)} />
            <Slider label="Shadow intensity" min={0} max={1} step={0.05}
              value={Number(getT(`${layoutPath}.shadowIntensity`, getT('shadowIntensity', 0.35)))} onChange={(v) => setT(`${layoutPath}.shadowIntensity`, v)} />
            <Slider label="Inner spacing / gap (px)" min={0} max={96} step={2}
              value={Number(getT(`${layoutPath}.spacing`, 24))} onChange={(v) => setT(`${layoutPath}.spacing`, v)} />
            <Slider label="Tablet padding (px)" min={0} max={160} step={4}
              value={Number(getT(`${layoutPath}.responsive.tabletPadding`, 72))} onChange={(v) => setT(`${layoutPath}.responsive.tabletPadding`, v)} />
            <Slider label="Mobile padding (px)" min={0} max={120} step={4}
              value={Number(getT(`${layoutPath}.responsive.mobilePadding`, 48))} onChange={(v) => setT(`${layoutPath}.responsive.mobilePadding`, v)} />
            <Slider label="Mobile grid columns" min={1} max={2} step={1}
              value={Number(getT(`${layoutPath}.responsive.mobileColumns`, 1))} onChange={(v) => setT(`${layoutPath}.responsive.mobileColumns`, v)} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn-ghost px-4 py-2 text-sm font-medium" onClick={() => goModule('colours')}>Section colours →</button>
            <button className="btn-ghost px-4 py-2 text-sm font-medium" onClick={() => goModule('animation')}>Section animation →</button>
            <button className="btn-ghost px-4 py-2 text-sm font-medium" onClick={() => openEditorFor(sec)}>Edit section content →</button>
          </div>
          {custom && (
            <div className="mt-6 space-y-5 border-t pt-6" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-heading font-semibold">Custom section content ({custom.type})</h3>
              <RichArea label="Body text" rows={4} value={String(custom.body || '')}
                onChange={(v) => updateCustomSection(sec, { body: v })} />
              {(custom.type === 'cards' || custom.type === 'list') && (
                <div className="space-y-4">
                  {(custom.cards || []).map((card: AnyObj, i: number) => (
                    <div key={i} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
                      <Field label={`Card ${i + 1} title`}>
                        <TextInput value={String(card.title || '')} onChange={(e) => {
                          const cards = [...(custom.cards || [])]; cards[i] = { ...card, title: e.target.value };
                          updateCustomSection(sec, { cards, items: cards });
                        }} />
                      </Field>
                      <Field label={`Card ${i + 1} text`}>
                        <TextInput value={String(card.body || '')} onChange={(e) => {
                          const cards = [...(custom.cards || [])]; cards[i] = { ...card, body: e.target.value };
                          updateCustomSection(sec, { cards, items: cards });
                        }} />
                      </Field>
                      <button className="btn-ghost justify-self-start px-3 py-1.5 text-[13px] font-medium text-red-300"
                        onClick={() => { const cards = (custom.cards || []).filter((_: AnyObj, j: number) => j !== i); updateCustomSection(sec, { cards, items: cards }); }}>
                        Remove card
                      </button>
                    </div>
                  ))}
                  <button className="btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
                    onClick={() => { const cards = [...(custom.cards || []), { title: 'New card', body: '' }]; updateCustomSection(sec, { cards, items: cards }); }}>
                    <Plus size={15} /> Add card
                  </button>
                </div>
              )}
              {custom.type === 'cta' && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Button text"><TextInput value={String(custom.ctaLabel || '')} onChange={(e) => updateCustomSection(sec, { ctaLabel: e.target.value, buttonText: e.target.value })} /></Field>
                  <Field label="Button link"><TextInput value={String(custom.ctaUrl || '')} onChange={(e) => updateCustomSection(sec, { ctaUrl: e.target.value, buttonUrl: e.target.value })} /></Field>
                </div>
              )}
            </div>
          )}
        </Card>

        <Card title="Global layout" desc="Applies across the whole site unless a section overrides it above.">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Slider label="Section spacing (px)" min={24} max={220} step={4} value={Number(getT('sectionSpacing', 112))}
              onChange={(v) => setTMany([['sectionSpacing', v], ['layout.sectionSpacing', v], ['layout.sectionPadding', v]])} />
            <Slider label="Container width (px)" min={720} max={1600} step={20} value={Number(getT('containerWidth', 1400))}
              onChange={(v) => setTMany([['containerWidth', v], ['layout.containerWidth', v], ['layout.width', v], ['layout.sectionWidth', v]])} />
            <Slider label="Card radius (px)" min={0} max={48} step={1} value={Number(getT('cardRadius', 16))}
              onChange={(v) => setTMany([['cardRadius', v], ['layout.cardRadius', v]])} />
            <Slider label="Project grid columns" min={1} max={4} step={1} value={Number(getT('gridColumns', 2))}
              onChange={(v) => setTMany([['gridColumns', v], ['layout.gridColumns', v]])} />
            <Slider label="Button radius (px)" min={0} max={40} step={1} value={Number(getT('buttonRadius', 10))}
              onChange={(v) => setT('buttonRadius', v)} />
            <Slider label="Border width (px)" min={0} max={4} step={0.5} value={Number(getT('borderWidth', 1))}
              onChange={(v) => setT('borderWidth', v)} />
            <SelectField label="Button style" value={String(getT('buttonStyle', 'solid'))}
              options={[['solid', 'Solid'], ['outline', 'Outline'], ['pill', 'Pill']]}
              onChange={(v) => setT('buttonStyle', v)} />
            <Slider label="Tablet container (px)" min={560} max={1100} step={20}
              value={Number(getT('layout.responsive.tabletContainer', 860))} onChange={(v) => setT('layout.responsive.tabletContainer', v)} />
            <Slider label="Mobile container (px)" min={300} max={640} step={10}
              value={Number(getT('layout.responsive.mobileContainer', 420))} onChange={(v) => setT('layout.responsive.mobileContainer', v)} />
            <Slider label="Tablet section spacing (px)" min={24} max={160} step={4}
              value={Number(getT('layout.responsive.tabletSpacing', 80))} onChange={(v) => setT('layout.responsive.tabletSpacing', v)} />
            <Slider label="Mobile section spacing (px)" min={16} max={120} step={4}
              value={Number(getT('layout.responsive.mobileSpacing', 56))} onChange={(v) => setT('layout.responsive.mobileSpacing', v)} />
            <Toggle label="Stack cards on mobile" checked={Boolean(getT('layout.responsive.stackCards', true))}
              onChange={(v) => setT('layout.responsive.stackCards', v)} />
          </div>
          <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
            Responsive note: use the preview device switch (desktop / tablet / mobile) on the right to check each breakpoint before publishing.
          </p>
        </Card>
      </section>
    );
  };

  const COLOUR_VARS: [string, string][] = [
    ['bg', 'Background'], ['bgSecondary', 'Secondary background'], ['sectionBg', 'Section background'],
    ['accent', 'Accent'], ['accent2', 'Accent 2'], ['accent3', 'Accent 3'],
    ['text', 'Text'], ['muted', 'Muted text'], ['card', 'Card background'],
    ['buttonBg', 'Button background'], ['buttonText', 'Button text'], ['hoverColor', 'Hover colour'],
    ['shadowColor', 'Shadow colour'], ['gradientFrom', 'Gradient from'], ['gradientTo', 'Gradient to'],
  ];
  const colourValue = (key: string): string => {
    const v = getT(key);
    if (typeof v === 'string' && v) return v;
    const fallbacks: Record<string, string> = {
      sectionBg: String(getT('bgSecondary', '#171F1A')), buttonBg: String(getT('accent', '#E08A63')),
      buttonText: '#FFFFFF', hoverColor: String(getT('accent2', '#A9C29A')), shadowColor: '#000000',
      accent3: '#D6B47C',
    };
    return fallbacks[key] || '#888888';
  };

  const renderAppearance = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Appearance</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Presets, surfaces and decorative effects. Every control writes the draft theme; preview instantly, publish when ready.</p>
      </div>
      <Card title="Design presets" desc="Applying a preset writes its whole token set into the draft (undoable).">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {DESIGN_PRESETS.map((preset) => (
            <button key={preset.id} type="button" className="project-card p-5 text-left" title={`Apply ${preset.name}`}
              onClick={() => { setTheme({ ...theme, ...preset.theme } as Theme); notify(`Preset "${preset.name}" applied to the draft — save/publish to go live.`); }}>
              <span className="flex gap-1.5" aria-hidden>
                {[preset.theme.bg, preset.theme.accent, preset.theme.accent2, preset.theme.accent3 || preset.theme.card].map((c, i) => (
                  <span key={i} className="h-6 w-6 rounded-full border" style={{ background: String(c), borderColor: 'var(--border)' }} />
                ))}
              </span>
              <span className="font-heading mt-3 block font-semibold">{preset.name}</span>
              <span className="mt-1 block text-[13px]" style={{ color: 'var(--muted)' }}>{preset.blurb}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Surfaces, shadow & gradient">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <Slider label="Glass opacity" min={0} max={1} step={0.05} value={Number(getT('glassOpacity', 0.9))} onChange={(v) => setT('glassOpacity', v)} />
          <Slider label="Backdrop blur (px)" min={0} max={40} step={1} value={Number(getT('blurIntensity', 8))} onChange={(v) => setT('blurIntensity', v)} />
          <Slider label="Glow intensity" min={0} max={1} step={0.05} value={Number(getT('glowIntensity', 0.1))} onChange={(v) => setT('glowIntensity', v)} />
          <Slider label="Shadow intensity" min={0} max={1} step={0.05} value={Number(getT('shadowIntensity', 0.35))} onChange={(v) => setT('shadowIntensity', v)} />
          <Slider label="Gradient angle (°)" min={0} max={360} step={5} value={Number(getT('gradientAngle', 135))} onChange={(v) => setT('gradientAngle', v)} />
          <Slider label="Transition speed (ms)" min={0} max={1500} step={25} value={Number(getT('transitionSpeed', 350))} onChange={(v) => setT('transitionSpeed', v)} />
          <Slider label="Particle density" min={0} max={2} step={0.1} value={Number(getT('particleDensity', 0.35))} onChange={(v) => setT('particleDensity', v)} />
          <Field label="Border colour (CSS colour, e.g. #35443A or rgba(…))">
            <TextInput value={String(getT('border', ''))} onChange={(e) => setT('border', e.target.value)} />
          </Field>
        </div>
        <div aria-hidden className="mt-5 h-14 rounded-xl border" style={{
          borderColor: 'var(--border)',
          background: `linear-gradient(${Number(getT('gradientAngle', 135))}deg, ${colourValue('gradientFrom')}, ${colourValue('gradientTo')})`,
        }} />
      </Card>
      <Card title="Decorative effects" desc="Visitors with prefers-reduced-motion always get a still site, whatever these say.">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {([
            ['meshEnabled', 'Gradient mesh'], ['particlesEnabled', 'Particles'], ['shapesEnabled', 'Floating shapes'],
            ['tiltEnabled', '3D card tilt'], ['glowEnabled', 'Glow effects'], ['terminalEnabled', 'Terminal intro'],
            ['marqueeEnabled', 'Marquee strip'], ['magneticEnabled', 'Magnetic buttons'],
            ['scrollProgressEnabled', 'Scroll progress line'], ['skillsWheelEnabled', 'Rotating skills wheel'],
            ['idCardEnabled', 'ID card in hero'], ['imageBlendEnabled', 'Blended hero image'],
          ] as [string, string][]).map(([key, label]) => (
            <Toggle key={key} label={label} checked={Boolean(getT(key, true))} onChange={(v) => setT(key, v)} />
          ))}
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <Slider label="Marquee speed" min={0.1} max={3} step={0.1} value={Number(getT('marqueeSpeed', 1))} onChange={(v) => setT('marqueeSpeed', v)} />
          <Slider label="Skills wheel speed" min={0} max={3} step={0.1} value={Number(getT('skillsWheelSpeed', 1))} onChange={(v) => setT('skillsWheelSpeed', v)} />
          <SelectField label="Skills wheel direction" value={String(getT('skillsWheelDirection', 'clockwise'))}
            options={[['clockwise', 'Clockwise'], ['counterclockwise', 'Counter-clockwise']]}
            onChange={(v) => setT('skillsWheelDirection', v)} />
          <Slider label="ID card tilt (°)" min={0} max={16} step={1} value={Number(getT('idCardTilt', 6))} onChange={(v) => setT('idCardTilt', v)} />
          <Slider label="Hero image blend opacity" min={0} max={0.85} step={0.01} value={Number(getT('imageBlendOpacity', 0.12))} onChange={(v) => setT('imageBlendOpacity', v)} />
          <Slider label="Hero image blend position (% across)" min={0} max={100} step={1} value={Number(getT('imageBlendPosition', 86))} onChange={(v) => setT('imageBlendPosition', v)} />
          <Slider label="Hero image blend size (% width)" min={25} max={110} step={1} value={Number(getT('imageBlendSize', 46))} onChange={(v) => setT('imageBlendSize', v)} />
        </div>
      </Card>
      <Card title="Floating aura" desc="Soft drifting aura glows behind the site — reacts to mouse and scroll. No floating objects.">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <Toggle label="Aura enabled" checked={Boolean(getT('aura.enabled', true))} onChange={(v) => setT('aura.enabled', v)} />
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <Slider label="Aura intensity" min={0} max={1.5} step={0.05} value={Number(getT('aura.intensity', 0.65))} onChange={(v) => setT('aura.intensity', v)} />
          <Slider label="Aura drift speed" min={0} max={3} step={0.1} value={Number(getT('aura.speed', 1))} onChange={(v) => setT('aura.speed', v)} />
          <ColourField label="Aura colour 1 (silver)" value={String(getT('aura.color1', '#B6C2CE'))} onChange={(v) => setT('aura.color1', v)} />
          <ColourField label="Aura colour 2 (steel)" value={String(getT('aura.color2', '#728CA5'))} onChange={(v) => setT('aura.color2', v)} />
          <ColourField label="Aura colour 3 (warm)" value={String(getT('aura.color3', '#B18C68'))} onChange={(v) => setT('aura.color3', v)} />
        </div>
      </Card>
    </section>
  );


  const renderPhoto = () => {
    const photoUrl = String(getT('photoUrl', '') || '');
    const shown = assetUrl(photoUrl || '/profile.png');
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Photo</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Your hero photo — used on the ID card and blended into the hero background. Changes go to the draft;
            preview on the right, then publish. It is never used in link-preview/social metadata.
          </p>
        </div>
        <Card title="Photo" desc={photoUrl ? 'Custom photo selected.' : 'Using the default photo (/profile.png).'}>
          <div className="flex flex-wrap items-start gap-6">
            <span className="block overflow-hidden rounded-xl border" style={{ width: 220, aspectRatio: '4 / 3.4', borderColor: 'var(--border)' }}>
              <img src={shown} alt="Current portfolio photo" className="h-full w-full object-cover"
                style={{
                  objectPosition: `${Number(getT('photoFocalX', 50))}% ${Number(getT('photoFocalY', 20))}%`,
                  transform: `scale(${Number(getT('photoZoom', 1))}) rotate(${Number(getT('photoRotate', 0))}deg)`,
                  filter: `grayscale(${Number(getT('photoGrayscale', 0))}) brightness(${Number(getT('photoBrightness', 1))}) contrast(${Number(getT('photoContrast', 1))}) saturate(${Number(getT('photoSaturation', 1))})`,
                }} />
            </span>
            <div className="flex min-w-56 flex-col gap-3">
              <UploadButton label="Upload new photo" accept="image/png,image/jpeg,image/webp,image/gif" folder="photo"
                onDone={(url) => { setT('photoUrl', url); notify('Photo uploaded into the draft — publish to go live.'); }}
                onError={(m) => notify(m)} />
              <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium"
                onClick={() => openPicker('Choose photo', (url) => { setT('photoUrl', url); notify('Photo selected from File Manager.'); }, 'image')}>
                <FolderOpen size={14} /> Choose from File Manager
              </button>
              <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium"
                disabled={!photoUrl}
                onClick={() => { setT('photoUrl', ''); notify('Photo reset to the default /profile.png.'); }}>
                <RotateCcw size={14} /> Remove / reset to default photo
              </button>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>PNG, JPG, WebP or GIF, max 4 MB. Uploading replaces the photo everywhere it appears.</p>
            </div>
          </div>
        </Card>
        <Card title="Crop & framing" desc="Zoom and focal point apply to the ID card and the blended background.">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Slider label="Photo zoom" min={1} max={3} step={0.05} value={Number(getT('photoZoom', 1))} onChange={(v) => setT('photoZoom', v)} />
            <Slider label="Focal position X (%)" min={0} max={100} step={1} value={Number(getT('photoFocalX', 50))} onChange={(v) => setT('photoFocalX', v)} />
            <Slider label="Focal position Y (%)" min={0} max={100} step={1} value={Number(getT('photoFocalY', 20))} onChange={(v) => setT('photoFocalY', v)} />
            <Slider label="Grayscale / duotone intensity" min={0} max={1} step={0.05} value={Number(getT('photoGrayscale', 0))} onChange={(v) => setT('photoGrayscale', v)} />
            <Slider label="Rotate (°)" min={-180} max={180} step={1} value={Number(getT('photoRotate', 0))} onChange={(v) => setT('photoRotate', v)} />
            <Slider label="Brightness" min={0.5} max={1.5} step={0.05} value={Number(getT('photoBrightness', 1))} onChange={(v) => setT('photoBrightness', v)} />
            <Slider label="Contrast" min={0.5} max={1.5} step={0.05} value={Number(getT('photoContrast', 1))} onChange={(v) => setT('photoContrast', v)} />
            <Slider label="Saturation" min={0} max={2} step={0.05} value={Number(getT('photoSaturation', 1))} onChange={(v) => setT('photoSaturation', v)} />
          </div>
        </Card>
        <Card title="Where the photo appears">
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <Toggle label="ID card in hero" checked={Boolean(getT('idCardEnabled', true))} onChange={(v) => setT('idCardEnabled', v)} />
            <Toggle label="Blended hero background" checked={Boolean(getT('imageBlendEnabled', true))} onChange={(v) => setT('imageBlendEnabled', v)} />
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Slider label="ID card tilt (°)" min={0} max={16} step={1} value={Number(getT('idCardTilt', 6))} onChange={(v) => setT('idCardTilt', v)} />
            <Slider label="Blend opacity" min={0} max={0.85} step={0.01} value={Number(getT('imageBlendOpacity', 0.12))} onChange={(v) => setT('imageBlendOpacity', v)} />
            <Slider label="Blend position (% across)" min={0} max={100} step={1} value={Number(getT('imageBlendPosition', 86))} onChange={(v) => setT('imageBlendPosition', v)} />
            <Slider label="Blend size (% width)" min={25} max={110} step={1} value={Number(getT('imageBlendSize', 46))} onChange={(v) => setT('imageBlendSize', v)} />
          </div>
        </Card>
      </section>
    );
  };

  const palettes: AnyObj[] = Array.isArray(T.palettes) ? T.palettes : [];
  const currentPaletteColours = (): AnyObj => Object.fromEntries(COLOUR_VARS.map(([k]) => [k, colourValue(k)]));
  const applyPaletteGlobal = (palette: AnyObj) => {
    const colours = (palette.colors || palette.colours || {}) as AnyObj;
    const entries: [string, unknown][] = Object.entries(colours)
      .filter(([k, v]) => typeof v === 'string' && COLOUR_VARS.some(([key]) => key === k))
      .map(([k, v]) => [k, v] as [string, unknown]);
    if (colours.border) entries.push(['border', colours.border]);
    setTMany(entries);
    notify(`Palette "${palette.name}" applied globally to the draft.`);
  };
  const applyPaletteToSection = (palette: AnyObj) => {
    setTMany([
      [`sectionColors.${selectedSection}`, { ...(palette.colors || {}) }],
      [`sectionPalettes.${selectedSection}`, palette.id || palette.name],
    ]);
    notify(`Palette "${palette.name}" applied to the ${sectionTitle(selectedSection)} section.`);
  };

  const renderColours = () => {
    const stops: AnyObj[] = Array.isArray(T.gradientStops) ? T.gradientStops : [];
    const sectionColours = (getT(`sectionColors.${selectedSection}`, {}) || {}) as AnyObj;
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Colour Palette</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Picker, HEX, RGB and HSL inputs for every colour variable — they all stay in sync.</p>
        </div>
        <Card title="Global colours">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {COLOUR_VARS.map(([key, label]) => (
              <ColourField key={key} label={label} value={colourValue(key)} onChange={(v) => setT(key, v)} />
            ))}
            <Field label="Border (CSS colour)">
              <TextInput value={String(getT('border', ''))} onChange={(e) => setT('border', e.target.value)} />
            </Field>
          </div>
        </Card>

        
        <Card title="Contrast check (WCAG AA)" desc="Live check of your main text combinations. Aim for 4.5:1 or higher for body text.">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {([['text', 'bg', 'Body text on background'], ['muted', 'bg', 'Muted text on background'],
               ['text', 'card', 'Text on cards'], ['buttonText', 'buttonBg', 'Button text'],
               ['accent', 'bg', 'Accent on background'], ['accent2', 'bg', 'Second accent on background']] as [string, string, string][])
              .map(([fg, bg, label]) => {
                const ratio = contrastRatio(colourValue(fg), colourValue(bg));
                const pass = ratio !== null && ratio >= 4.5;
                return (
                  <p key={label} className="rounded-xl border px-4 py-3 text-sm" style={{ borderColor: pass ? 'var(--border)' : '#B63A1F' }}>
                    <span className="font-medium">{label}</span><br />
                    <span style={{ color: pass ? 'var(--muted)' : '#B63A1F' }}>
                      {ratio === null ? 'Pick hex colours to check' : `${ratio.toFixed(2)}:1 — ${pass ? 'passes AA ✓' : 'below AA ⚠ consider darkening/lightening'}`}
                    </span>
                  </p>
                );
              })}
          </div>
        </Card>
        <Card title="Gradient editor" desc="From/to colours, angle, and optional extra stops.">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            <ColourField label="Gradient from" value={colourValue('gradientFrom')} onChange={(v) => setT('gradientFrom', v)} />
            <ColourField label="Gradient to" value={colourValue('gradientTo')} onChange={(v) => setT('gradientTo', v)} />
            <Slider label="Angle (°)" min={0} max={360} step={5} value={Number(getT('gradientAngle', 135))} onChange={(v) => setT('gradientAngle', v)} />
          </div>
          <div aria-hidden className="mt-5 h-14 rounded-xl border" style={{
            borderColor: 'var(--border)',
            background: stops.length
              ? `linear-gradient(${Number(getT('gradientAngle', 135))}deg, ${stops.map((s) => `${s.color} ${s.position}%`).join(', ')})`
              : `linear-gradient(${Number(getT('gradientAngle', 135))}deg, ${colourValue('gradientFrom')}, ${colourValue('gradientTo')})`,
          }} />
          <div className="mt-5 space-y-3">
            {stops.map((stop, i) => (
              <div key={i} className="flex flex-wrap items-end gap-4">
                <div className="min-w-56 flex-1">
                  <ColourField label={`Stop ${i + 1}`} value={String(stop.color || '#888888')}
                    onChange={(v) => { const next = [...stops]; next[i] = { ...stop, color: v }; setT('gradientStops', next); }} />
                </div>
                <div className="w-44">
                  <Slider label="Position (%)" min={0} max={100} step={1} value={Number(stop.position ?? 50)}
                    onChange={(v) => { const next = [...stops]; next[i] = { ...stop, position: v }; setT('gradientStops', next); }} />
                </div>
                <button className="btn-ghost px-3 py-2 text-[13px] font-medium text-red-300"
                  onClick={() => setT('gradientStops', stops.filter((_, j) => j !== i))}>Remove stop</button>
              </div>
            ))}
            <button className="btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
              onClick={() => setT('gradientStops', [...stops, { color: colourValue('accent'), position: 50 }])}>
              <Plus size={15} /> Add gradient stop
            </button>
          </div>
        </Card>

        <Card title={`Per-section colours — ${sectionTitle(selectedSection)}`}
          desc="Overrides for one section. Pick the section in Sections & Layout or by clicking it in the preview.">
          <div className="mb-5 flex flex-wrap items-end gap-3">
            <div className="min-w-52">
              <SelectField label="Section" value={selectedSection}
                options={sectionsOrder.map((s) => [s, sectionTitle(s)] as [string, string])}
                onChange={setSelectedSection} />
            </div>
            <button className="btn-ghost px-4 py-2.5 text-sm font-medium"
              onClick={() => { setT(`sectionColors.${selectedSection}`, {}); setT(`sectionPalettes.${selectedSection}`, ''); notify('Section colours cleared — global colours apply again.'); }}>
              Clear section colours
            </button>
            {getT(`sectionPalettes.${selectedSection}`) && (
              <span className="tag">palette: {String(getT(`sectionPalettes.${selectedSection}`))}</span>
            )}
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {([['bg', 'Section background'], ['text', 'Text'], ['muted', 'Muted text'], ['accent', 'Accent'], ['card', 'Card'], ['border', 'Border']] as [string, string][]).map(([key, label]) => (
              <ColourField key={key} label={label}
                value={String(sectionColours[key] || colourValue(key === 'bg' ? 'sectionBg' : key))}
                onChange={(v) => setT(`sectionColors.${selectedSection}.${key}`, v)} />
            ))}
          </div>
        </Card>

        <Card title="Saved palettes" desc="Save the current global colours as a palette, then apply it globally or to one section.">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <Field label="New palette name">
                <TextInput value={paletteName} onChange={(e) => setPaletteName(e.target.value)} placeholder="e.g. Paper & Ink" />
              </Field>
            </div>
            <button className="btn-primary px-4 py-2.5 text-sm" title="Save current colours as a palette"
              onClick={() => {
                const name = paletteName.trim() || `Palette ${palettes.length + 1}`;
                setT('palettes', [...palettes, { id: `palette-${Date.now().toString(36)}`, name, colors: currentPaletteColours() }]);
                setPaletteName('');
                notify(`Palette "${name}" saved in the draft.`);
              }}>Save current colours</button>
            <button className="btn-ghost px-4 py-2.5 text-sm font-medium" title="Restore the default preset colours and clear section overrides"
              onClick={() => setConfirm({
                title: 'Restore default colours?',
                body: 'Global colours return to the default design preset and per-section colour overrides are cleared (draft only, undoable).',
                label: 'Restore defaults',
                action: () => {
                  const preset = DESIGN_PRESETS[0];
                  const entries: [string, unknown][] = Object.entries(preset.theme)
                    .filter(([k]) => COLOUR_VARS.some(([key]) => key === k) || k === 'border')
                    .map(([k, v]) => [k, v] as [string, unknown]);
                  entries.push(['sectionColors', {}], ['sectionPalettes', {}]);
                  setTMany(entries);
                  notify('Default colours restored in the draft.');
                },
              })}>Restore default</button>
          </div>
          <div className="mt-6 space-y-4">
            {palettes.length === 0 && <p className="text-sm" style={{ color: 'var(--muted)' }}>No saved palettes yet.</p>}
            {palettes.map((palette, i) => (
              <div key={palette.id || i} className="rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex gap-1" aria-hidden>
                    {Object.values(palette.colors || {}).slice(0, 6).map((c, j) => (
                      <span key={j} className="h-6 w-6 rounded-full border" style={{ background: String(c), borderColor: 'var(--border)' }} />
                    ))}
                  </span>
                  <span className="min-w-44 flex-1">
                    <TextInput aria-label="Palette name" value={String(palette.name || '')}
                      onChange={(e) => { const next = [...palettes]; next[i] = { ...palette, name: e.target.value }; setT('palettes', next); }} />
                  </span>
                  <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => applyPaletteGlobal(palette)}>Apply global</button>
                  <button className="btn-ghost px-3 py-2 text-[13px] font-medium" title={`Apply to ${sectionTitle(selectedSection)} section`}
                    onClick={() => applyPaletteToSection(palette)}>Apply to section</button>
                  <button className="btn-ghost px-3 py-2 text-[13px] font-medium"
                    onClick={() => setT('palettes', [...palettes, { ...structuredClone(palette), id: `palette-${Date.now().toString(36)}`, name: `${palette.name} copy` }])}>Duplicate</button>
                  <button className="btn-ghost px-3 py-2 text-[13px] font-medium text-red-300"
                    onClick={() => setConfirm({
                      title: `Delete palette "${palette.name}"?`, body: 'The saved palette is removed from the draft. Colours already applied stay as they are.',
                      label: 'Delete palette',
                      action: () => setT('palettes', palettes.filter((_, j) => j !== i)),
                    })}>Delete</button>
                </div>
              </div>
            ))}
          </div>
          <h3 className="font-heading mt-8 font-semibold">Colour presets</h3>
          <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>From the design presets — applying one here changes colours only, not fonts or layout.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {COLOR_PRESETS.filter((preset) => preset.theme.bg).map((preset) => (
              <button key={preset.id} type="button" className="project-card p-4 text-left" title={`Apply ${preset.name} colours`}
                onClick={() => applyPaletteGlobal({ name: preset.name, colors: preset.theme })}>
                <span className="flex gap-1.5" aria-hidden>
                  {[preset.theme.bg, preset.theme.accent, preset.theme.accent2, preset.theme.accent3 || preset.theme.card, preset.theme.text].map((c, i) => (
                    <span key={i} className="h-6 w-6 rounded-full border" style={{ background: String(c), borderColor: 'var(--border)' }} />
                  ))}
                </span>
                <span className="font-heading mt-3 block font-semibold">{preset.name}</span>
              </button>
            ))}
          </div>
        </Card>
      </section>
    );
  };

  const renderTypography = () => {
    const fontFields: [string, string, string][] = [
      ['headingFont', 'Heading font', String(getT('headingFont', FONTS[0][0]))],
      ['fontFamily', 'Body font', String(getT('fontFamily', FONTS[3][0]))],
      ['navFont', 'Navigation font', String(getT('navFont', getT('fontFamily', FONTS[3][0])))],
      ['buttonFont', 'Button font', String(getT('buttonFont', getT('fontFamily', FONTS[3][0])))],
      ['displayFont', 'Display / hero font', String(getT('displayFont', getT('headingFont', FONTS[0][0])))],
    ];
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Typography</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Fonts with live previews, sizes, weights, spacing and responsive sizes.</p>
        </div>
        <Card title="Typography presets">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {TYPOGRAPHY_PRESETS.map((preset) => (
              <button key={preset.id} type="button" className="project-card p-5 text-left" title={`Apply ${preset.name}`}
                onClick={() => {
                  const entries: [string, unknown][] = Object.entries(preset.theme)
                    .flatMap(([k, v]) => [[k, v], [`typography.${k}`, v]] as [string, unknown][]);
                  setTMany(entries);
                  notify(`Typography preset "${preset.name}" applied to the draft.`);
                }}>
                <span className="block text-2xl" style={{ fontFamily: String(preset.theme.headingFont || '') }}>Aa</span>
                <span className="font-heading mt-2 block font-semibold">{preset.name}</span>
                <span className="mt-1 block text-[13px]" style={{ color: 'var(--muted)' }}>{preset.blurb}</span>
              </button>
            ))}
          </div>
        </Card>
        <Card title="Fonts">
          <div className="grid gap-6 sm:grid-cols-2">
            {fontFields.map(([key, label, value]) => (
              <div key={key}>
                <SelectField label={label} value={value} options={FONTS}
                  onChange={(v) => setTMany([[key, v], [`typography.${key}`, v]])} />
                <p className="mt-2 truncate text-xl" style={{ fontFamily: value }} aria-hidden>
                  Building Intelligent Systems
                </p>
                <p className="truncate text-sm" style={{ fontFamily: value, color: 'var(--muted)' }} aria-hidden>
                  The quick brown fox · 0123456789
                </p>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Size, weight & spacing">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Slider label="Body font size (px)" min={12} max={24} step={1} value={Number(getT('baseFontSize', 16))}
              onChange={(v) => setTMany([['baseFontSize', v], ['typography.baseFontSize', v]])} />
            <Slider label="Heading size (px)" min={24} max={96} step={2} value={Number(getT('headingSize', 52))}
              onChange={(v) => setTMany([['headingSize', v], ['typography.headingSize', v]])} />
            <Slider label="Hero name size (px)" min={60} max={220} step={5} value={Number(getT('heroSize', 125))}
              onChange={(v) => setTMany([['heroSize', v], ['typography.heroSize', v]])} />
            <Slider label="Body font weight" min={100} max={900} step={100} value={Number(getT('fontWeight', 400))}
              onChange={(v) => setTMany([['fontWeight', v], ['typography.fontWeight', v]])} />
            <Slider label="Heading font weight" min={100} max={900} step={100} value={Number(getT('headingFontWeight', 600))}
              onChange={(v) => setTMany([['headingFontWeight', v], ['typography.headingFontWeight', v]])} />
            <Slider label="Line height" min={1} max={2.4} step={0.05} value={Number(getT('lineHeight', 1.65))}
              onChange={(v) => setTMany([['lineHeight', v], ['typography.lineHeight', v]])} />
            <Slider label="Letter spacing (px)" min={-3} max={6} step={0.1} value={Number(getT('letterSpacing', -0.2))}
              onChange={(v) => setTMany([['letterSpacing', v], ['typography.letterSpacing', v]])} />
            <Slider label="Word spacing (px)" min={-2} max={12} step={0.5} value={Number(getT('wordSpacing', getT('typography.wordSpacing', 0)))}
              onChange={(v) => setTMany([['wordSpacing', v], ['typography.wordSpacing', v]])} />
            <SelectField label="Font style" value={String(getT('fontStyle', 'normal'))}
              options={[['normal', 'Normal'], ['italic', 'Italic']]}
              onChange={(v) => setTMany([['fontStyle', v], ['typography.fontStyle', v]])} />
            <SelectField label="Text alignment" value={String(getT('textAlign', 'left'))}
              options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['justify', 'Justify']]}
              onChange={(v) => setTMany([['textAlign', v], ['typography.textAlign', v]])} />
            <SelectField label="Text transform" value={String(getT('textTransform', 'none'))}
              options={[['none', 'None'], ['uppercase', 'UPPERCASE'], ['lowercase', 'lowercase'], ['capitalize', 'Capitalize']]}
              onChange={(v) => setTMany([['textTransform', v], ['typography.textTransform', v]])} />
            <SelectField label="Text decoration" value={String(getT('textDecoration', 'none'))}
              options={[['none', 'None'], ['underline', 'Underline'], ['line-through', 'Line through']]}
              onChange={(v) => setTMany([['textDecoration', v], ['typography.textDecoration', v]])} />
            <Slider label="Text opacity" min={0.2} max={1} step={0.05} value={Number(getT('textOpacity', 1))}
              onChange={(v) => setTMany([['textOpacity', v], ['typography.textOpacity', v]])} />
            <ColourField label="Text colour" value={colourValue('text')} onChange={(v) => setT('text', v)} />
            <ColourField label="Muted text colour" value={colourValue('muted')} onChange={(v) => setT('muted', v)} />
          </div>
          <p className="mt-6 border-t pt-5" style={{
            borderColor: 'var(--border)', fontFamily: String(getT('headingFont', '')),
            fontSize: Math.min(44, Number(getT('headingSize', 52))), fontWeight: Number(getT('headingFontWeight', 600)),
            textAlign: String(getT('textAlign', 'left')) as React.CSSProperties['textAlign'],
            textTransform: String(getT('textTransform', 'none')) as React.CSSProperties['textTransform'],
            textDecoration: String(getT('textDecoration', 'none')),
            opacity: Number(getT('textOpacity', 1)),
          }}>Building Intelligent Systems.</p>
          <p className="mt-2" style={{
            fontFamily: String(getT('fontFamily', '')), fontSize: Number(getT('baseFontSize', 16)),
            lineHeight: Number(getT('lineHeight', 1.65)), color: 'var(--muted)',
          }}>Creating meaningful digital experiences — body text preview at the current size, weight and line height.</p>
        </Card>
        <Card title="Responsive sizes" desc="Heading, hero and body sizes on tablet and mobile. Check them with the preview device switch.">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {([
              ['tabletHeadingSize', 'Tablet heading (px)', 24, 80, 40], ['mobileHeadingSize', 'Mobile heading (px)', 20, 64, 32],
              ['tabletHeroSize', 'Tablet hero (px)', 48, 180, 96], ['mobileHeroSize', 'Mobile hero (px)', 36, 140, 64],
              ['tabletBodySize', 'Tablet body (px)', 12, 22, 15], ['mobileBodySize', 'Mobile body (px)', 12, 20, 15],
            ] as [string, string, number, number, number][]).map(([key, label, min, max, dflt]) => (
              <Slider key={key} label={label} min={min} max={max} step={1}
                value={Number(getT(key, getT(`responsiveSizes.${key}`, dflt)))}
                onChange={(v) => setTMany([[key, v], [`responsiveSizes.${key}`, v], [`typography.responsive.${key}`, v],
                  ...(key === 'mobileBodySize' ? [['mobileBaseFontSize', v] as [string, unknown]] : []),
                  ...(key === 'tabletBodySize' ? [['tabletBaseFontSize', v] as [string, unknown]] : [])])} />
            ))}
          </div>
        </Card>
      </section>
    );
  };

  const animationSettings = (): AnyObj => ({
    animationsEnabled: Boolean(getT('animationsEnabled', true)),
    scrollAnimation: String(getT('scrollAnimation', 'fade-up')),
    animationDuration: Number(getT('animationDuration', 0.6)),
    animationSpeed: Number(getT('animationSpeed', 1)),
    animationDelay: Number(getT('animationDelay', 0)),
    animationDistance: Number(getT('animationDistance', 26)),
    animationStagger: Number(getT('staggerInterval', getT('animationStagger', 0.08))),
    animationThreshold: Number(getT('scrollThreshold', getT('animationThreshold', 0.2))),
    animationOnce: Boolean(getT('animationOnce', true)),
    animationIntensity: Number(getT('animationIntensity', 1)),
    animationEasing: String(getT('animationEasing', getT('transitionStyle', 'ease-out'))),
    animationDirection: String(getT('animationDirection', 'up')),
    animationTrigger: String(getT('animationTrigger', 'scroll')),
    heroAnimation: String(getT('heroAnimation', 'chars')),
    hoverAnimation: String(getT('hoverAnimation', 'lift')),
    pageTransitionStyle: String(getT('pageTransitionStyle', 'mask')),
  });
  const applyAnimationSettings = (values: AnyObj) => {
    const entries: [string, unknown][] = [];
    for (const [k, v] of Object.entries(values)) {
      entries.push([k, v], [`animation.${k}`, v]);
      if (k === 'animationStagger') entries.push(['staggerInterval', v]);
      if (k === 'animationThreshold') entries.push(['scrollThreshold', v]);
    }
    setTMany(entries);
  };

  const renderAnimation = () => {
    const savedPresets: AnyObj[] = Array.isArray(T.animationPresets) ? T.animationPresets : [];
    const perSection = (getT(`perSectionAnimation.${selectedSection}`, {}) || {}) as AnyObj;
    const elementAnims = (getT('elementAnimations', {}) || {}) as AnyObj;
    const elements: [string, string][] = [
      ['hero', 'Hero'], ['headline', 'Headlines'], ['projects', 'Projects'], ['cards', 'Cards'],
      ['buttons', 'Buttons'], ['nav', 'Navigation'], ['images', 'Images'], ['footer', 'Footer'],
    ];
    const anim = animationSettings();
    return (
      <section className="space-y-6">
        <style>{`
          @keyframes admin-anim-preview { from { opacity: 0; transform: translateY(${anim.animationDistance}px) scale(.97); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
        `}</style>
        <div>
          <h1 className="font-heading text-3xl font-bold">Animation Studio</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Global motion, per-section overrides and per-element assignments. Reduced-motion visitors always get a still site.</p>
        </div>
        <Card title="Presets">
          <div className="flex flex-wrap gap-2">
            {ANIMATION_PRESET_LIST.map((preset) => (
              <button key={preset.id} className={String(getT('animationPreset', 'cinematic')) === preset.id ? 'btn-primary px-4 py-2 text-sm' : 'btn-ghost px-4 py-2 text-sm font-medium'}
                title={`Apply the ${preset.name} animation preset — ${preset.blurb}`}
                onClick={() => { setTheme({ ...theme, ...preset.theme } as Theme); notify(`Animation preset "${preset.name}" applied to the draft.`); }}>
                {preset.name}
              </button>
            ))}
            <button className="btn-ghost px-4 py-2 text-sm font-medium" title="Reset animation settings to the cinematic preset"
              onClick={() => { applyAnimationSettings({ ...ANIMATION_PRESETS.cinematic, animationDelay: 0, animationDistance: 26, animationStagger: 0.08, animationThreshold: 0.2, animationOnce: true, animationIntensity: 1 }); notify('Animation settings reset.'); }}>
              Reset
            </button>
          </div>
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <Field label="Save current settings as preset">
                <TextInput value={animPresetName} onChange={(e) => setAnimPresetName(e.target.value)} placeholder="Preset name" />
              </Field>
            </div>
            <button className="btn-primary px-4 py-2.5 text-sm"
              onClick={() => {
                const name = animPresetName.trim() || `Preset ${savedPresets.length + 1}`;
                setT('animationPresets', [...savedPresets, { id: `anim-${Date.now().toString(36)}`, name, settings: anim }]);
                setAnimPresetName('');
                notify(`Animation preset "${name}" saved in the draft.`);
              }}>Save preset</button>
          </div>
          {savedPresets.length > 0 && (
            <ul className="mt-4 space-y-2">
              {savedPresets.map((preset, i) => (
                <li key={preset.id || i} className="flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                  <span className="font-medium">{preset.name}</span>
                  <span className="ml-auto flex gap-2">
                    <button className="btn-ghost px-3 py-1.5 text-[13px] font-medium"
                      onClick={() => { applyAnimationSettings(preset.settings || {}); notify(`Animation preset "${preset.name}" applied.`); }}>Apply</button>
                    <button className="btn-ghost px-3 py-1.5 text-[13px] font-medium text-red-300"
                      onClick={() => setT('animationPresets', savedPresets.filter((_, j) => j !== i))}>Delete</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Global animation">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Toggle label="Enable animations" checked={anim.animationsEnabled}
              onChange={(v) => applyAnimationSettings({ animationsEnabled: v })} />
            <Toggle label="Play once (off = repeat on re-entry)" checked={anim.animationOnce}
              onChange={(v) => applyAnimationSettings({ animationOnce: v })} />
            <SelectField label="Scroll animation type" value={anim.scrollAnimation} options={ANIMATION_TYPES}
              onChange={(v) => applyAnimationSettings({ scrollAnimation: v })} />
            <SelectField label="Hero name animation" value={anim.heroAnimation}
              options={[['chars', 'Character reveal'], ['words', 'Rise in'], ['fade', 'Fade'], ['none', 'None']]}
              onChange={(v) => applyAnimationSettings({ heroAnimation: v })} />
            <SelectField label="Hover animation" value={anim.hoverAnimation}
              options={[['lift', 'Gentle lift'], ['none', 'None (subtle)'], ['glow', 'Glow'], ['scale', 'Scale'], ['tilt', 'Tilt'], ['underline', 'Underline']]}
              onChange={(v) => applyAnimationSettings({ hoverAnimation: v })} />
            <SelectField label="Page change animation" value={anim.pageTransitionStyle}
              options={[['mask', 'Mask reveal'], ['slide', 'Slide'], ['fade', 'Fade']]}
              onChange={(v) => applyAnimationSettings({ pageTransitionStyle: v })} />
            <SelectField label="Easing" value={anim.animationEasing}
              options={[['ease-out', 'Ease out'], ['ease-in-out', 'Ease in-out'], ['linear', 'Linear'], ['cubic-bezier(.22,1,.36,1)', 'Cinematic curve'], ['cubic-bezier(.34,1.56,.64,1)', 'Springy']]}
              onChange={(v) => { applyAnimationSettings({ animationEasing: v }); if (['ease-out', 'ease-in-out', 'linear'].includes(v)) setT('transitionStyle', v); }} />
            <SelectField label="Direction" value={anim.animationDirection}
              options={[['up', 'Up'], ['down', 'Down'], ['left', 'From left'], ['right', 'From right']]}
              onChange={(v) => applyAnimationSettings({ animationDirection: v })} />
            <SelectField label="Trigger" value={anim.animationTrigger}
              options={[['scroll', 'On scroll into view'], ['load', 'On page load'], ['hover', 'On hover'], ['click', 'On click']]}
              onChange={(v) => applyAnimationSettings({ animationTrigger: v })} />
            <Slider label="Duration (s)" min={0.05} max={3} step={0.05} value={anim.animationDuration}
              onChange={(v) => applyAnimationSettings({ animationDuration: v })} />
            <Slider label="Speed" min={0.1} max={4} step={0.1} value={anim.animationSpeed}
              onChange={(v) => applyAnimationSettings({ animationSpeed: v })} />
            <Slider label="Delay (s)" min={0} max={2} step={0.05} value={anim.animationDelay}
              onChange={(v) => applyAnimationSettings({ animationDelay: v })} />
            <Slider label="Distance (px)" min={0} max={120} step={2} value={anim.animationDistance}
              onChange={(v) => applyAnimationSettings({ animationDistance: v })} />
            <Slider label="Stagger between items (s)" min={0} max={0.6} step={0.01} value={anim.animationStagger}
              onChange={(v) => applyAnimationSettings({ animationStagger: v })} />
            <Slider label="Scroll threshold (0–1)" min={0} max={1} step={0.05} value={anim.animationThreshold}
              onChange={(v) => applyAnimationSettings({ animationThreshold: v })} />
            <Slider label="Intensity" min={0} max={2} step={0.1} value={anim.animationIntensity}
              onChange={(v) => applyAnimationSettings({ animationIntensity: v })} />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm" title="Replay the preview animation"
              onClick={() => setAnimReplay((n) => n + 1)}><Zap size={15} /> Preview animation</button>
            <div key={animReplay} className="card px-6 py-4" style={{
              animation: anim.animationsEnabled
                ? `admin-anim-preview ${Math.max(0.1, anim.animationDuration / Math.max(anim.animationSpeed, 0.1))}s ${['ease-out', 'ease-in-out', 'linear'].includes(anim.animationEasing) ? anim.animationEasing : 'ease-out'} ${anim.animationDelay}s both`
                : undefined,
            }}>
              <span className="font-heading font-semibold">Preview card</span>
              <span className="block text-sm" style={{ color: 'var(--muted)' }}>{anim.scrollAnimation} · {anim.animationDuration}s · delay {anim.animationDelay}s</span>
            </div>
          </div>
        </Card>

        <Card title={`Per-section animation — ${sectionTitle(selectedSection)}`}>
          <div className="mb-5 max-w-xs">
            <SelectField label="Section" value={selectedSection}
              options={sectionsOrder.map((s) => [s, sectionTitle(s)] as [string, string])}
              onChange={setSelectedSection} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Toggle label="Enable for this section" checked={perSection.enabled !== false}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.enabled`, v)} />
            <Toggle label="Play once" checked={perSection.once !== false}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.once`, v)} />
            <SelectField label="Animation type" value={String(perSection.type || anim.scrollAnimation)} options={ANIMATION_TYPES}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.type`, v)} />
            <SelectField label="Trigger" value={String(perSection.trigger || 'scroll')}
              options={[['scroll', 'On scroll'], ['load', 'On load'], ['hover', 'On hover']]}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.trigger`, v)} />
            <Slider label="Duration (s)" min={0.05} max={3} step={0.05} value={Number(perSection.duration ?? anim.animationDuration)}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.duration`, v)} />
            <Slider label="Delay (s)" min={0} max={2} step={0.05} value={Number(perSection.delay ?? 0)}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.delay`, v)} />
            <Slider label="Distance (px)" min={0} max={120} step={2} value={Number(perSection.distance ?? anim.animationDistance)}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.distance`, v)} />
            <Slider label="Stagger (s)" min={0} max={0.6} step={0.01} value={Number(perSection.stagger ?? anim.animationStagger)}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.stagger`, v)} />
            <Slider label="Threshold (0–1)" min={0} max={1} step={0.05} value={Number(perSection.threshold ?? anim.animationThreshold)}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.threshold`, v)} />
            <Slider label="Intensity" min={0} max={2} step={0.1} value={Number(perSection.intensity ?? 1)}
              onChange={(v) => setT(`perSectionAnimation.${selectedSection}.intensity`, v)} />
          </div>
        </Card>

        <Card title="Element assignments" desc="Give hero, cards, buttons and other elements their own animation.">
          <div className="space-y-3">
            {elements.map(([key, label]) => {
              const el = (elementAnims[key] || {}) as AnyObj;
              return (
                <div key={key} className="grid items-end gap-4 rounded-xl border p-4 sm:grid-cols-2 xl:grid-cols-5" style={{ borderColor: 'var(--border)' }}>
                  <Toggle label={label} checked={el.enabled !== false}
                    onChange={(v) => setT(`elementAnimations.${key}.enabled`, v)} />
                  <SelectField label="Type" value={String(el.type || anim.scrollAnimation)} options={ANIMATION_TYPES}
                    onChange={(v) => setT(`elementAnimations.${key}.type`, v)} />
                  <Slider label="Duration (s)" min={0.05} max={3} step={0.05} value={Number(el.duration ?? anim.animationDuration)}
                    onChange={(v) => setT(`elementAnimations.${key}.duration`, v)} />
                  <Slider label="Delay (s)" min={0} max={2} step={0.05} value={Number(el.delay ?? 0)}
                    onChange={(v) => setT(`elementAnimations.${key}.delay`, v)} />
                  <SelectField label="Trigger" value={String(el.trigger || 'scroll')}
                    options={[['scroll', 'On scroll'], ['load', 'On load'], ['hover', 'On hover'], ['click', 'On click']]}
                    onChange={(v) => setT(`elementAnimations.${key}.trigger`, v)} />
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    );
  };

  const renderThreeD = () => {
    const td = (getT('threeD', {}) || {}) as AnyObj;
    const set3 = (key: string, value: unknown, flat?: [string, unknown]) =>
      setTMany(flat ? [[`threeD.${key}`, value], flat] : [[`threeD.${key}`, value]]);
    const rotateX = Number(td.rotateX ?? 6); const rotateY = Number(td.rotateY ?? -8);
    const scale = Number(td.scale ?? 1); const perspective = Number(td.perspective ?? 1100);
    /* 3D Studio scene + sound: merge stored values over the defaults, and
     * always write the complete object back so autosave/draft/publish and
     * the live preview all see the full theme.scene3d / theme.sound shape. */
    const storedScene = (getT('scene3d', undefined) || {}) as AnyObj;
    const scene: AnyObj = {
      ...structuredClone(DEFAULT_SCENE), ...storedScene,
      objects: Array.isArray(storedScene.objects)
        ? storedScene.objects : structuredClone(DEFAULT_SCENE.objects),
    };
    const sceneObjects: AnyObj[] = scene.objects;
    const setScene = (patch: AnyObj) => setT('scene3d', { ...scene, ...patch });
    const setSceneObject = (i: number, patch: AnyObj) =>
      setScene({ objects: sceneObjects.map((o, j) => (j === i ? { ...DEFAULT_SCENE_OBJECT, ...o, ...patch } : o)) });
    const newSceneObject = (): AnyObj => ({
      ...DEFAULT_SCENE_OBJECT,
      id: `object-${Date.now().toString(36)}-${sceneObjects.length + 1}`,
      color: colourValue('accent'),
    });
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">3D Studio</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Tilt, depth, parallax and glare, plus the full 3D scene (camera, objects, lighting,
            interaction, animation) and sound design — all saved to the draft theme.
          </p>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Controls">
            <div className="grid gap-5 sm:grid-cols-2">
              <Toggle label="Enable 3D effects" checked={td.enabled !== false} onChange={(v) => set3('enabled', v)} />
              <Toggle label="Card tilt on hover" checked={Boolean(getT('tiltEnabled', td.tiltEnabled ?? true))}
                onChange={(v) => set3('tiltEnabled', v, ['tiltEnabled', v])} />
              <Toggle label="Floating elements" checked={Boolean(td.floating)} onChange={(v) => set3('floating', v)} />
              <Toggle label="Glare / sheen" checked={Boolean(td.glare ?? true)} onChange={(v) => set3('glare', v)} />
              <Toggle label="Parallax layers" checked={Boolean(td.parallaxEnabled)} onChange={(v) => set3('parallaxEnabled', v)} />
              <Toggle label="ID card 3D" checked={Boolean(getT('idCardEnabled', true))}
                onChange={(v) => set3('idCardEnabled', v, ['idCardEnabled', v])} />
              <Toggle label="Playful 3D (master)" checked={td.playfulEnabled !== false} onChange={(v) => set3('playfulEnabled', v)} />
              <Toggle label="ID card flip" checked={td.idCardFlip !== false} onChange={(v) => set3('idCardFlip', v)} />
              <Toggle label="Floating 3D shapes" checked={td.floatingShapes !== false} onChange={(v) => set3('floatingShapes', v, ['shapesEnabled', v])} />
              <Toggle label="Project cards fan" checked={td.projectFan !== false} onChange={(v) => set3('projectFan', v)} />
              <Toggle label="Skills wheel depth" checked={td.wheelDepth !== false} onChange={(v) => set3('wheelDepth', v)} />
              <Toggle label="Certificate lift" checked={td.certLift !== false} onChange={(v) => set3('certLift', v)} />
              <Toggle label="Button 3D press" checked={td.buttonPress !== false} onChange={(v) => set3('buttonPress', v)} />
              <Toggle label="Scroll 3D reveal" checked={td.scrollReveal3d !== false} onChange={(v) => set3('scrollReveal3d', v)} />
              <Toggle label="Mouse parallax" checked={td.mouseParallax !== false} onChange={(v) => set3('mouseParallax', v, ['parallaxEnabled', v])} />
              <Toggle label="Confetti on success" checked={td.confetti !== false} onChange={(v) => set3('confetti', v)} />
              <Toggle label="3D skill cube" checked={td.cube3d !== false} onChange={(v) => set3('cube3d', v)} />
              <Toggle label="Paper-stack dividers" checked={td.paperStack !== false} onChange={(v) => set3('paperStack', v)} />
              <Toggle label="Timeline card flip" checked={td.timelineFlip !== false} onChange={(v) => set3('timelineFlip', v)} />
              <Toggle label="Contact ticket fold" checked={td.ticketFold !== false} onChange={(v) => set3('ticketFold', v)} />
              <Toggle label="Footer 3D monogram" checked={td.footerMonogram !== false} onChange={(v) => set3('footerMonogram', v)} />
              <Toggle label="Scroll rotating ring" checked={td.scrollRing !== false} onChange={(v) => set3('scrollRing', v)} />
              <Toggle label="Project gallery 3D carousel" checked={td.galleryCarousel === true} onChange={(v) => set3('galleryCarousel', v)} />
              <Toggle label="3D graphs" checked={getT('customize.graphs.enabled', td.graphEnabled !== false) !== false}
                onChange={(v) => setTMany([['threeD.graphEnabled', v], ['customize.graphs.enabled', v], ['customize.widgets.graphEnabled', v]])} />
              <SelectField label="Graph style" value={String(td.graphStyle || 'paper')}
                options={[['paper', 'Paper 3D'], ['flat', 'Flat'], ['outline', 'Outline']]}
                onChange={(v) => setTMany([['threeD.graphStyle', v], ['customize.graphs.type', v === 'paper' ? 'bar3d' : 'bar']])} />
              <SelectField label="Graph colours" value={String(td.graphColourMode || 'palette')}
                options={[['palette', 'Palette'], ['accent', 'Accent only'], ['mono', 'Mono']]}
                onChange={(v) => setTMany([['threeD.graphColourMode', v], ['customize.graphs.colourMode', v]])} />
              <Slider label="Graph height (px)" min={100} max={420} step={10} value={Number(getT('customize.graphs.height', td.graphHeight ?? 200))}
                onChange={(v) => setTMany([['threeD.graphHeight', v], ['customize.graphs.height', v]])} />
              <Slider label="Graph rotation (°)" min={-30} max={30} step={1} value={Number(getT('customize.graphs.rotation', td.graphRotation ?? 0))}
                onChange={(v) => setTMany([['threeD.graphRotation', v], ['customize.graphs.rotation', v]])} />
              <Slider label="Playful intensity" min={0} max={2} step={0.1} value={Number(td.playfulIntensity ?? 1)} onChange={(v) => set3('playfulIntensity', v)} />
              <Slider label="Tilt intensity (°)" min={0} max={24} step={1} value={Number(td.tiltIntensity ?? 8)} onChange={(v) => setTMany([['threeD.tiltIntensity', v], ['threeD.rotationIntensity', Math.min(3, v / 8)]])} />
              <Slider label="Perspective (px)" min={400} max={2400} step={50} value={perspective} onChange={(v) => set3('perspective', v)} />
              <Slider label="Rotate X (°)" min={-30} max={30} step={1} value={rotateX} onChange={(v) => set3('rotateX', v)} />
              <Slider label="Rotate Y (°)" min={-30} max={30} step={1} value={rotateY} onChange={(v) => set3('rotateY', v)} />
              <Slider label="Scale" min={0.8} max={1.3} step={0.01} value={scale} onChange={(v) => set3('scale', v)} />
              <Slider label="Depth (px)" min={0} max={120} step={2} value={Number(td.depth ?? 24)} onChange={(v) => set3('depth', v)} />
              <Slider label="Parallax amount" min={0} max={2} step={0.1} value={Number(td.parallax ?? 0.4)} onChange={(v) => set3('parallax', v)} />
              <Slider label="Shadow depth" min={0} max={1} step={0.05} value={Number(td.shadowDepth ?? getT('shadowIntensity', 0.35))}
                onChange={(v) => set3('shadowDepth', v, ['shadowIntensity', v])} />
              <Slider label="Glare opacity" min={0} max={0.8} step={0.05} value={Number(td.glareOpacity ?? 0.18)} onChange={(v) => set3('glareOpacity', v)} />
              <Slider label="Hero tilt (°)" min={0} max={20} step={1} value={Number(td.heroTilt ?? getT('idCardTilt', 6))}
                onChange={(v) => set3('heroTilt', v, ['idCardTilt', v])} />
              <Slider label="Animation speed" min={0.2} max={3} step={0.1} value={Number(td.speed ?? 1)} onChange={(v) => set3('speed', v)} />
              <Slider label="Rotate Z (°)" min={-30} max={30} step={1} value={Number(td.rotateZ ?? 0)} onChange={(v) => set3('rotateZ', v)} />
              <Slider label="Floating intensity" min={0} max={3} step={0.1} value={Number(td.floatingIntensity ?? 0)} onChange={(v) => set3('floatingIntensity', v)} />
              <Slider label="Mouse sensitivity" min={0} max={3} step={0.1} value={Number(td.mouseSensitivity ?? 1)} onChange={(v) => set3('mouseSensitivity', v)} />
              <Slider label="3D duration (s)" min={0} max={5} step={0.1} value={Number(td.duration ?? 0.6)} onChange={(v) => set3('duration', v)} />
              <SelectField label="Lighting direction" value={String(td.lightingDirection || 'top-left')}
                options={[['top-left', 'Top left'], ['top', 'Top'], ['top-right', 'Top right'], ['left', 'Left'], ['right', 'Right'], ['bottom-left', 'Bottom left'], ['bottom', 'Bottom'], ['bottom-right', 'Bottom right'], ['none', 'None']]}
                onChange={(v) => set3('lightingDirection', v)} />
              <SelectField label="Performance" value={String(td.performance || 'auto')}
                options={[['auto', 'Auto'], ['low', 'Low'], ['balanced', 'Balanced'], ['high', 'High']]}
                onChange={(v) => set3('performance', v)} />
              <SelectField label="Apply tilt to" value={String(td.target || 'cards')}
                options={[['cards', 'Cards'], ['projects', 'Project cards'], ['hero', 'Hero / ID card'], ['all', 'Everything']]}
                onChange={(v) => set3('target', v)} />
            </div>
          </Card>
          <Card title="Live 3D preview">
            <div className="grid place-items-center py-10" style={{ perspective }}>
              <div className="card relative w-64 p-6" style={{
                transform: td.enabled === false ? undefined
                  : `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`,
                transformStyle: 'preserve-3d',
                boxShadow: `0 ${Math.round(10 + Number(td.shadowDepth ?? 0.35) * 40)}px ${Math.round(24 + Number(td.depth ?? 24))}px rgba(0,0,0,${0.15 + Number(td.shadowDepth ?? 0.35) * 0.4})`,
                transition: `transform ${0.45 / Math.max(Number(td.speed ?? 1), 0.1)}s ease`,
              }}>
                {(td.glare ?? true) && (
                  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]"
                    style={{ background: `linear-gradient(115deg, rgba(255,255,255,${Number(td.glareOpacity ?? 0.18)}) 0%, transparent 45%)` }} />
                )}
                <p className="eyebrow">3D preview</p>
                <p className="font-heading mt-2 text-xl font-semibold" style={{ transform: `translateZ(${Number(td.depth ?? 24)}px)` }}>
                  Aranyan T.
                </p>
                <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                  rotateX {rotateX}° · rotateY {rotateY}° · scale {scale}
                </p>
              </div>
            </div>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              The preview applies the same transform values stored in the draft theme (threeD). Publish to apply them on the public site.
            </p>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Scene" desc="The WebGL scene behind the hero (theme.scene3d). Changes preview live and publish with the draft.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Toggle label="Enable 3D scene" checked={Boolean(scene.enabled)}
                onChange={(v) => setScene({ enabled: v })} />
              <ColourField label="Scene background" value={String(scene.background || DEFAULT_SCENE.background)}
                onChange={(v) => setScene({ background: v })} />
              <SelectField label="Lighting preset" value={String(scene.lighting || DEFAULT_SCENE.lighting)}
                options={[['studio', 'Studio'], ['soft', 'Soft'], ['dramatic', 'Dramatic'], ['natural', 'Natural'], ['warm', 'Warm'], ['cool', 'Cool'], ['none', 'None']]}
                onChange={(v) => setScene({ lighting: v })} />
              <Slider label="Camera movement" min={0} max={3} step={0.1} value={Number(scene.cameraMovement ?? DEFAULT_SCENE.cameraMovement)}
                onChange={(v) => setScene({ cameraMovement: v })} />
              <Slider label="Camera X" min={-10} max={10} step={0.1} value={Number(scene.cameraX ?? DEFAULT_SCENE.cameraX)}
                onChange={(v) => setScene({ cameraX: v })} />
              <Slider label="Camera Y" min={-10} max={10} step={0.1} value={Number(scene.cameraY ?? DEFAULT_SCENE.cameraY)}
                onChange={(v) => setScene({ cameraY: v })} />
              <Slider label="Camera Z (distance)" min={2} max={20} step={0.1} value={Number(scene.cameraZ ?? DEFAULT_SCENE.cameraZ)}
                onChange={(v) => setScene({ cameraZ: v })} />
              <Slider label="Scene depth" min={0} max={3} step={0.1} value={Number(scene.depth ?? DEFAULT_SCENE.depth)}
                onChange={(v) => setScene({ depth: v })} />
              <SelectField label="Render quality" value={String(scene.quality || DEFAULT_SCENE.quality)}
                options={[['auto', 'Auto'], ['low', 'Low'], ['balanced', 'Balanced'], ['high', 'High']]}
                onChange={(v) => setScene({ quality: v })} />
              <div className="flex items-end">
                <button type="button" className="btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
                  onClick={() => setConfirm({
                    title: 'Reset 3D scene to defaults?',
                    body: 'Camera, objects, lighting, interaction and animation return to the default scene in the draft. Sound settings are kept. Publish to make it live.',
                    label: 'Reset scene',
                    action: () => { setT('scene3d', structuredClone(DEFAULT_SCENE)); notify('3D scene reset to defaults in the draft.'); },
                  })}>
                  <RotateCcw size={15} /> Reset scene defaults
                </button>
              </div>
            </div>
          </Card>

          <Card title="Lighting" desc="Lights, shadows and reflections inside the 3D scene.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="Ambient light" min={0} max={4} step={0.05} value={Number(scene.ambientLight ?? DEFAULT_SCENE.ambientLight)}
                onChange={(v) => setScene({ ambientLight: v })} />
              <Slider label="Directional light" min={0} max={4} step={0.05} value={Number(scene.directionalLight ?? DEFAULT_SCENE.directionalLight)}
                onChange={(v) => setScene({ directionalLight: v })} />
              <Slider label="Point light" min={0} max={4} step={0.05} value={Number(scene.pointLight ?? DEFAULT_SCENE.pointLight)}
                onChange={(v) => setScene({ pointLight: v })} />
              <span aria-hidden />
              <Slider label="Light intensity" min={0} max={3} step={0.05} value={Number(scene.lightIntensity ?? DEFAULT_SCENE.lightIntensity)}
                onChange={(v) => setScene({ lightIntensity: v })} />
              <Slider label="Shadow intensity" min={0} max={1} step={0.05} value={Number(scene.shadowIntensity ?? DEFAULT_SCENE.shadowIntensity)}
                onChange={(v) => setScene({ shadowIntensity: v })} />
              <Slider label="Reflection" min={0} max={1} step={0.05} value={Number(scene.reflection ?? DEFAULT_SCENE.reflection)}
                onChange={(v) => setScene({ reflection: v })} />
            </div>
          </Card>

          <Card title="Interaction" desc="How the scene responds to the visitor's mouse, scroll, hover and clicks.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="Mouse sensitivity" min={0} max={3} step={0.1} value={Number(scene.mouseSensitivity ?? DEFAULT_SCENE.mouseSensitivity)}
                onChange={(v) => setScene({ mouseSensitivity: v })} />
              <Slider label="Scroll sensitivity" min={0} max={3} step={0.1} value={Number(scene.scrollSensitivity ?? DEFAULT_SCENE.scrollSensitivity)}
                onChange={(v) => setScene({ scrollSensitivity: v })} />
              <Toggle label="Hover effects" checked={Boolean(scene.hoverEffects)}
                onChange={(v) => setScene({ hoverEffects: v })} />
              <Toggle label="Click interactions" checked={Boolean(scene.clickInteractions)}
                onChange={(v) => setScene({ clickInteractions: v })} />
              <Slider label="Rotation intensity" min={0} max={3} step={0.1} value={Number(scene.rotationIntensity ?? DEFAULT_SCENE.rotationIntensity)}
                onChange={(v) => setScene({ rotationIntensity: v })} />
              <Slider label="Parallax intensity" min={0} max={2} step={0.05} value={Number(scene.parallaxIntensity ?? DEFAULT_SCENE.parallaxIntensity)}
                onChange={(v) => setScene({ parallaxIntensity: v })} />
            </div>
          </Card>

          <Card title="Scene animation" desc="Timing and motion for objects and the camera.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider label="Duration (s)" min={0.1} max={5} step={0.1} value={Number(scene.duration ?? DEFAULT_SCENE.duration)}
                onChange={(v) => setScene({ duration: v })} />
              <Slider label="Speed" min={0.1} max={3} step={0.1} value={Number(scene.speed ?? DEFAULT_SCENE.speed)}
                onChange={(v) => setScene({ speed: v })} />
              <SelectField label="Easing" value={String(scene.easing || DEFAULT_SCENE.easing)}
                options={[['linear', 'Linear'], ['ease', 'Ease'], ['ease-in', 'Ease in'], ['ease-out', 'Ease out'], ['ease-in-out', 'Ease in-out'], ['spring', 'Spring']]}
                onChange={(v) => setScene({ easing: v })} />
              <Toggle label="Scroll triggers" checked={Boolean(scene.scrollTriggers)}
                onChange={(v) => setScene({ scrollTriggers: v })} />
              <Toggle label="Object movement" checked={scene.objectMovement !== false}
                onChange={(v) => setScene({ objectMovement: v })} />
              <Toggle label="Camera animation" checked={scene.cameraAnimation !== false}
                onChange={(v) => setScene({ cameraAnimation: v })} />
            </div>
          </Card>
        </div>

        <Card title="Scene objects" desc="Shapes placed in the 3D scene. Add, duplicate or remove them; each object has its own material, colour, transform and hover behaviour.">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm disabled:opacity-50"
              disabled={sceneObjects.length >= 12}
              onClick={() => setScene({ objects: [...sceneObjects, newSceneObject()] })}>
              <Plus size={15} /> Add object
            </button>
            <span className="text-sm" style={{ color: 'var(--muted)' }}>
              {sceneObjects.length} object{sceneObjects.length === 1 ? '' : 's'}{sceneObjects.length >= 12 ? ' (maximum 12)' : ''}
            </span>
          </div>
          {sceneObjects.length === 0 && (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              No objects in the scene yet — add one above, or reset the scene defaults to restore the starter shapes.
            </p>
          )}
          <div className="grid gap-5 xl:grid-cols-2">
            {sceneObjects.map((raw, i) => {
              const obj: AnyObj = { ...DEFAULT_SCENE_OBJECT, ...raw };
              const typeLabel = SCENE_OBJECT_TYPES.find(([v]) => v === obj.type)?.[1] || String(obj.type);
              return (
                <div key={String(obj.id || i)} className="rounded-2xl border p-5" style={{ borderColor: 'var(--border)' }}>
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-semibold">Object {i + 1} · {typeLabel}</h3>
                    <span className="ml-auto flex gap-2">
                      <button type="button" className="btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium disabled:opacity-50"
                        disabled={sceneObjects.length >= 12} title={`Duplicate object ${i + 1}`}
                        onClick={() => setScene({
                          objects: [
                            ...sceneObjects.slice(0, i + 1),
                            { ...structuredClone(obj), id: `object-${Date.now().toString(36)}-${i + 1}`, positionX: Number(obj.positionX ?? 0) + 0.6, positionY: Number(obj.positionY ?? 0) - 0.6 },
                            ...sceneObjects.slice(i + 1),
                          ],
                        })}>
                        <Copy size={14} /> Duplicate
                      </button>
                      <button type="button" className="btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-red-300"
                        title={`Remove object ${i + 1}`}
                        onClick={() => setConfirm({
                          title: `Remove object ${i + 1}?`,
                          body: `The ${typeLabel.toLowerCase()} is removed from the draft scene. Publish to make it live.`,
                          label: 'Remove object',
                          action: () => setScene({ objects: sceneObjects.filter((_, j) => j !== i) }),
                        })}>
                        <Trash2 size={14} /> Remove
                      </button>
                    </span>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <SelectField label="Type" value={String(obj.type)} options={SCENE_OBJECT_TYPES}
                      onChange={(v) => setSceneObject(i, { type: v })} />
                    <SelectField label="Material" value={String(obj.material)} options={SCENE_MATERIALS}
                      onChange={(v) => setSceneObject(i, { material: v })} />
                    <ColourField label="Colour" value={String(obj.color || DEFAULT_SCENE_OBJECT.color)}
                      onChange={(v) => setSceneObject(i, { color: v })} />
                    <Toggle label="Hover effect on this object" checked={Boolean(obj.hover)}
                      onChange={(v) => setSceneObject(i, { hover: v })} />
                    <Slider label="Scale" min={0.1} max={3} step={0.05} value={Number(obj.scale ?? 1)}
                      onChange={(v) => setSceneObject(i, { scale: v })} />
                    <Slider label="Rotation (°)" min={-180} max={180} step={1} value={Number(obj.rotation ?? 0)}
                      onChange={(v) => setSceneObject(i, { rotation: v })} />
                    <Slider label="Speed" min={0} max={3} step={0.05} value={Number(obj.speed ?? DEFAULT_SCENE_OBJECT.speed)}
                      onChange={(v) => setSceneObject(i, { speed: v })} />
                    <span aria-hidden />
                    <Slider label="Position X" min={-8} max={8} step={0.1} value={Number(obj.positionX ?? 0)}
                      onChange={(v) => setSceneObject(i, { positionX: v })} />
                    <Slider label="Position Y" min={-8} max={8} step={0.1} value={Number(obj.positionY ?? 0)}
                      onChange={(v) => setSceneObject(i, { positionY: v })} />
                    <Slider label="Position Z" min={-8} max={8} step={0.1} value={Number(obj.positionZ ?? 0)}
                      onChange={(v) => setSceneObject(i, { positionZ: v })} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

      </section>
    );
  };

  const renderSound = () => {
    const storedSound = (getT('sound', undefined) || {}) as AnyObj;
    const sound: AnyObj = { ...DEFAULT_SOUND, ...storedSound };
    const setSound = (patch: AnyObj) => setT('sound', { ...sound, ...patch });
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Sound</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Add sounds for clicks, hovers, transitions, success and ambience — paste a link,
            upload a file, or pick from File Manager. Theme presets: Minecraft-inspired,
            Minimal, Ambient, Custom or Off. Publish to make changes live; visitors turn
            sound on with the Sound button (off by default, no autoplay).
          </p>
        </div>
        <Card title="Add sound" desc="Add a sound for each event: paste a link, upload an audio file, or choose from File Manager. Visitors hear nothing until they tap the Sound button on the site (no autoplay).">
          <div className="grid gap-5 sm:grid-cols-2">
            <Toggle label="Enable sound design" checked={Boolean(sound.enabled)}
              onChange={(v) => setSound({ enabled: v })} />
            <SelectField label="Sound theme" value={String(sound.theme || DEFAULT_SOUND.theme)}
              options={[['minecraft', 'Minecraft-inspired (blocky clicks, XP chime)'], ['minimal', 'Minimal'], ['ambient', 'Ambient'], ['custom', 'Custom URLs / uploads'], ['off', 'Off']]}
              onChange={(v) => setSound({ theme: v })} />
            <Slider label="Default volume" min={0} max={1} step={0.05} value={Number(sound.defaultVolume ?? DEFAULT_SOUND.defaultVolume)}
              onChange={(v) => setSound({ defaultVolume: v })} />
            <Toggle label="Ambient pad" checked={Boolean(sound.ambient)}
              onChange={(v) => setSound({ ambient: v })} />
            <Toggle label="UI sounds (hover / click)" checked={Boolean(sound.uiSounds)}
              onChange={(v) => setSound({ uiSounds: v })} />
          </div>
          <div className="mt-6 space-y-5">
            <p className="text-sm font-semibold">Add sound per event</p>
            <p className="-mt-3 text-[13px]" style={{ color: 'var(--muted)' }}>
              Paste an https audio link (.mp3/.wav/.ogg/.m4a/.aac) or choose/upload via File Manager.
              Empty = generated theme sound. If a link fails, the generated sound plays instead.
            </p>
            {(['click', 'hover', 'transition', 'success', 'ambient'] as const).map((ev) => {
              const urls = (sound.customUrls || {}) as AnyObj;
              const vols = (sound.volumes || {}) as AnyObj;
              const url = String(urls[ev] || '');
              return (
                <div key={ev} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <Field label={`${ev[0].toUpperCase()}${ev.slice(1)} sound URL`}>
                    <TextInput value={url} placeholder="https://…/sound.mp3 or /api/uploads/…"
                      onChange={(e) => setSound({ customUrls: { ...urls, [ev]: e.target.value } })} />
                  </Field>
                  <span className="flex gap-2">
                    <button type="button" className="btn-ghost px-3.5 py-2 text-[13px] font-medium"
                      onClick={() => openPicker(`Choose ${ev} sound`, (u) => setSound({ customUrls: { ...urls, [ev]: u } }), 'audio')}>
                      File Manager
                    </button>
                    <label className="btn-ghost cursor-pointer px-3.5 py-2 text-[13px] font-medium">
                      Upload
                      <input type="file" accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac,.mp3,.wav,.ogg,.m4a,.aac" className="hidden"
                        aria-label={`Upload ${ev} sound`}
                        onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
                          try { const u = await uploadFile(f, 'sounds'); setSound({ customUrls: { ...urls, [ev]: u }, theme: 'custom', enabled: true }); notify(`${ev} sound uploaded — test it, then publish.`); }
                          catch { notify('Upload failed — use mp3/wav/ogg/m4a/aac under 4 MB.'); } }} />
                    </label>
                    <button type="button" className="btn-ghost px-3.5 py-2 text-[13px] font-medium" disabled={!url}
                      title={url ? `Test play ${ev} sound` : 'Add a URL first'}
                      onClick={() => {
                        const a = new Audio(url);
                        a.volume = Math.min(1, Math.max(0, Number(sound.defaultVolume ?? 0.4) * Number(vols[ev] ?? 1)));
                        void a.play().then(() => notify(`Playing ${ev} sound…`)).catch(() => notify(`Could not play that ${ev} link — check the URL.`));
                      }}>
                      ▶ Test
                    </button>
                    <button type="button" className="btn-ghost px-3.5 py-2 text-[13px] font-medium" disabled={!url}
                      title={`Remove custom ${ev} sound (back to theme sound)`}
                      onClick={() => { setSound({ customUrls: { ...urls, [ev]: '' } }); notify(`${ev} sound removed — theme sound will play.`); }}>
                      Remove
                    </button>
                  </span>
                  <Slider label={`${ev[0].toUpperCase()}${ev.slice(1)} volume`} min={0} max={1} step={0.05}
                    value={Number(vols[ev] ?? 1)}
                    onChange={(v) => setSound({ volumes: { ...vols, [ev]: v } })} />
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
            Volume {Math.round(Number(sound.defaultVolume ?? DEFAULT_SOUND.defaultVolume) * 100)}%.
            Browsers block audio until the visitor clicks or taps, so nothing plays on page load even when enabled.
          </p>
        </Card>
        <Card title="Reset">
          <button type="button" className="btn-ghost px-4 py-2.5 text-sm font-medium"
            onClick={() => { setT('sound', structuredClone(DEFAULT_SOUND)); notify('Sound reset to Minecraft-inspired defaults in the draft.'); }}>
            Reset sound to defaults
          </button>
        </Card>
      </section>
    );
  };


  /* ---------- Customise Everything + Graphs (theme.customize) ---------- */
  const czGet = (path: string, fb: any) => getT(`customize.${path}`, fb);
  const czSet = (path: string, v: unknown) => setT(`customize.${path}`, v);
  const czToggle = (label: string, path: string, fb = true) => (
    <Toggle key={path} label={label} checked={czGet(path, fb) !== false} onChange={(v) => czSet(path, v)} />
  );
  const czSlider = (label: string, path: string, fb: number, min: number, max: number, step = 1, unit = '') => (
    <Slider key={path} label={label} value={Number(czGet(path, fb))} min={min} max={max} step={step} unit={unit}
      onChange={(v) => czSet(path, v)} />
  );
  const renderCustomize = () => (
    <section className="space-y-6">
      <div><h1 className="font-heading text-3xl font-bold">Customise Everything</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Every control here is wired to the public site, saved to the draft, previewed live, and published with Preview &amp; Publish.</p></div>
      <Card title="Hero elements" desc="Show/hide and order hero pieces.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {czToggle('Eyebrow', 'hero.showEyebrow')}{czToggle('Name (Aranyan T.)', 'hero.showName')}
          {czToggle('Headline', 'hero.showHeadline')}{czToggle('Subheadline', 'hero.showSubheadline')}
          {czToggle('Intro paragraph', 'hero.showIntro')}{czToggle('Availability line', 'hero.showAvailability')}
          {czToggle('Buttons', 'hero.showButtons')}{czToggle('Social icons', 'hero.showSocials')}
          {czToggle('Name before headline', 'hero.nameFirst')}{czToggle('Aura in hero', 'hero.auraInHero')}
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <SelectField label="Hero alignment" value={String(czGet('hero.align', 'left'))}
            options={[['left', 'Left'], ['center', 'Center']]} onChange={(v) => czSet('hero.align', v)} />
          {czSlider('Hero min height (svh, 0 = auto)', 'hero.minHeight', 0, 0, 100)}
          {czSlider('Hero top padding', 'hero.topPadding', 128, 0, 240, 1, 'px')}
          {czSlider('Hero column gap', 'hero.gap', 48, 0, 120, 1, 'px')}
          {czSlider('ID card size', 'hero.idCardSize', 300, 220, 420, 1, 'px')}
          {czSlider('ID card radius', 'hero.idCardRadius', 20, 0, 48, 1, 'px')}
          {czSlider('ID flip duration', 'hero.flipDuration', 720, 200, 1600, 10, 'ms')}
          {czSlider('Background photo blur', 'hero.blendBlur', 1, 0, 12, 0.5, 'px')}
        </div>
      </Card>
      <Card title="Cards" desc="Radius, shadow, border and padding per card type.">
        <div className="grid gap-5 sm:grid-cols-2">
          {czSlider('Project card radius', 'cards.projectRadius', 16, 0, 48, 1, 'px')}
          {czSlider('Skill card radius', 'cards.skillRadius', 16, 0, 48, 1, 'px')}
          {czSlider('Certificate radius', 'cards.certRadius', 16, 0, 48, 1, 'px')}
          {czSlider('Timeline radius', 'cards.timelineRadius', 16, 0, 48, 1, 'px')}
          {czSlider('Contact radius', 'cards.contactRadius', 16, 0, 48, 1, 'px')}
          {czSlider('Shelf radius', 'cards.shelfRadius', 16, 0, 48, 1, 'px')}
          {czSlider('Card shadow strength', 'cards.shadow', 0.45, 0, 1, 0.05)}
          {czSlider('Card border width', 'cards.borderWidth', 1, 0, 4, 0.5, 'px')}
          {czSlider('Card padding', 'cards.padding', 24, 8, 48, 1, 'px')}
          {czSlider('Hover lift', 'cards.hoverLift', 6, 0, 24, 1, 'px')}
          {czSlider('Glass opacity', 'cards.glass', 0.72, 0, 1, 0.02)}
          {czSlider('Chip radius', 'cards.chipRadius', 999, 0, 999, 1, 'px')}
        </div>
      </Card>
      <Card title="Nav & footer" desc="Chrome around the page.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {czToggle('Nav border', 'chrome.navBorder')}{czToggle('Sound in nav', 'chrome.showNavSound')}
          {czToggle('Floating sound button', 'chrome.showFloatingSound')}{czToggle('Sound in footer', 'chrome.showFooterSound')}
          {czToggle('Contact button in nav', 'chrome.showNavContact')}{czToggle('Brand mark', 'chrome.showBrandMark')}
          {czToggle('Shortcuts hint', 'chrome.showShortcutsHint')}{czToggle('Print résumé link', 'chrome.showPrintResume')}
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {czSlider('Nav height', 'chrome.navHeight', 64, 40, 120, 1, 'px')}
          {czSlider('Nav blur', 'chrome.navBlur', 18, 0, 40, 1, 'px')}
          {czSlider('Nav opacity', 'chrome.navOpacity', 0.82, 0, 1, 0.02)}
          {czSlider('Footer padding', 'chrome.footerPadding', 40, 0, 120, 1, 'px')}
          <SelectField label="Footer alignment" value={String(czGet('chrome.footerAlign', 'left'))}
            options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right']]} onChange={(v) => czSet('chrome.footerAlign', v)} />
          {czSlider('Page transition duration', 'transitionDuration', 350, 0, 2000, 10, 'ms')}
        </div>
      </Card>
      <Card title="Widgets" desc="Marquee, guestbook, shelf, terminal, wheel and extras.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {czToggle('Guestbook section', 'widgets.guestbookEnabled')}{czToggle('Shelf section', 'widgets.shelfEnabled')}
          <Toggle label="Graphs" checked={czGet('graphs.enabled', true) !== false}
            onChange={(v) => setTMany([['customize.graphs.enabled', v], ['customize.widgets.graphEnabled', v], ['threeD.graphEnabled', v]])} />{czToggle('Skill constellation', 'widgets.cubeEnabled')}
          {czToggle('Availability badge', 'widgets.availabilityEnabled')}{czToggle('Naruto easter egg', 'widgets.easterEggEnabled')}
          {czToggle('Keyboard shortcuts', 'widgets.shortcutsEnabled')}
          <Toggle label="Terminal" checked={getT('terminalEnabled', true) !== false} onChange={(v) => setT('terminalEnabled', v)} />
          <Toggle label="Marquee ribbon" checked={getT('marqueeEnabled', true) !== false} onChange={(v) => setT('marqueeEnabled', v)} />
          <Toggle label="Skills wheel" checked={getT('skillsWheelEnabled', true) !== false} onChange={(v) => setT('skillsWheelEnabled', v)} />
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Guestbook heading"><TextInput value={String(czGet('widgets.guestbookHeading', 'Leave a note'))}
            onChange={(e) => czSet('widgets.guestbookHeading', e.target.value)} /></Field>
          <Field label="Shelf heading"><TextInput value={String(czGet('widgets.shelfHeading', 'On my shelf'))}
            onChange={(e) => czSet('widgets.shelfHeading', e.target.value)} /></Field>
          <Field label="Marquee items (comma separated, empty = ribbon hidden)"><TextInput value={String(czGet('widgets.marqueeText', ''))}
            placeholder="Python, Spark, ML" onChange={(e) => czSet('widgets.marqueeText', e.target.value)} /></Field>
          <Field label="Terminal title"><TextInput value={String(czGet('widgets.terminalTitle', 'aranyan@portfolio'))}
            onChange={(e) => czSet('widgets.terminalTitle', e.target.value)} /></Field>
          {czSlider('Terminal typing interval', 'widgets.terminalSpeed', 24, 4, 120, 1, 'ms')}
          {czSlider('Skills wheel size', 'widgets.wheelSize', 440, 260, 640, 4, 'px')}
          {czSlider('Marquee text size', 'widgets.marqueeSize', 15, 10, 40, 1, 'px')}
          <Slider label="Marquee speed" value={Number(getT('marqueeSpeed', 1))} min={0.1} max={3} step={0.1}
            onChange={(v) => setT('marqueeSpeed', v)} />
        </div>
      </Card>
      <Card title="Rotation & fidget feel" desc="Skills wheel momentum, friction, snap and tilt smoothing.">
        <div className="grid gap-3 sm:grid-cols-2">{czToggle('Wheel snap to category', 'rotation.wheelSnap')}</div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {czSlider('Wheel friction (higher = longer coast)', 'rotation.wheelFriction', 0.94, 0.8, 0.999, 0.001)}
          {czSlider('Snap strength', 'rotation.wheelSnapStrength', 0.55, 0, 1, 0.05)}
          {czSlider('Throw power', 'rotation.wheelThrow', 1, 0.2, 3, 0.1)}
          {czSlider('Auto-rotate speed', 'rotation.autoRotateSpeed', 1, 0, 3, 0.1)}
          <Slider label="Wheel base speed" value={Number(getT('skillsWheelSpeed', 1))} min={0} max={3} step={0.1}
            onChange={(v) => setT('skillsWheelSpeed', v)} />
          <SelectField label="Wheel direction" value={String(getT('skillsWheelDirection', 'clockwise'))}
            options={[['clockwise', 'Clockwise'], ['counterclockwise', 'Counterclockwise']]}
            onChange={(v) => setT('skillsWheelDirection', v)} />
        </div>
      </Card>
      <Card title="Per-section style" desc="Padding, heading scale, alignment and background gradient per section.">
        <div className="space-y-6">
          {BUILTIN_SECTIONS.map((sec) => (
            <div key={sec} className="rounded-xl border p-4" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-heading font-semibold">{SECTION_DEFAULT_TITLE[sec] || sec}</h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {czSlider('Padding', `sections.${sec}.padding`, 96, 0, 240, 4, 'px')}
                {czSlider('Heading scale', `sections.${sec}.headingScale`, 1, 0.6, 1.8, 0.05)}
                {czSlider('Eyebrow letter spacing', `sections.${sec}.eyebrowSpacing`, 3, 0, 12, 0.5, 'px')}
                <SelectField label="Alignment" value={String(czGet(`sections.${sec}.align`, 'left'))}
                  options={[['left', 'Left'], ['center', 'Center'], ['right', 'Right']]}
                  onChange={(v) => czSet(`sections.${sec}.align`, v)} />
                <ColourField label="Background" value={String(czGet(`sections.${sec}.bg`, '#0B0E12'))}
                  onChange={(v) => czSet(`sections.${sec}.bg`, v)} />
                <ColourField label="Gradient from" value={String(czGet(`sections.${sec}.gradientFrom`, '#131820'))}
                  onChange={(v) => czSet(`sections.${sec}.gradientFrom`, v)} />
                <ColourField label="Gradient to" value={String(czGet(`sections.${sec}.gradientTo`, '#0B0E12'))}
                  onChange={(v) => czSet(`sections.${sec}.gradientTo`, v)} />
                {czSlider('Gradient angle', `sections.${sec}.gradientAngle`, 135, 0, 360, 5, '°')}
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Mobile" desc="Small-screen behaviour.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {czToggle('Hide blended photo on mobile', 'mobile.hideBlend', false)}
          {czToggle('Hide aura on mobile', 'mobile.hideAura', false)}
          {czToggle('Hide floating sound on mobile', 'mobile.hideFloatingSound', false)}
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <SelectField label="Mobile hero alignment" value={String(czGet('mobile.heroAlign', 'left'))}
            options={[['left', 'Left'], ['center', 'Center']]} onChange={(v) => czSet('mobile.heroAlign', v)} />
          {czSlider('Mobile ID card width', 'mobile.idCardWidth', 300, 200, 420, 4, 'px')}
          {czSlider('Mobile section spacing', 'mobile.sectionSpacing', 72, 24, 220, 4, 'px')}
          {czSlider('Mobile base font size', 'mobile.baseFontSize', 16, 11, 22, 0.5, 'px')}
        </div>
      </Card>
    </section>
  );

  const renderGraphs = () => {
    const g = (czGet('graphs', {}) || {}) as AnyObj;
    const source = String(g.source || 'skills');
    const countBy = (items: AnyObj[], key: string) =>
      [...new Set(items.map((i) => String(i[key] || 'Other')))].map((c) => ({
        label: c, value: items.filter((i) => String(i[key] || 'Other') === c).length }));
    const statsAny = (stats || {}) as AnyObj;
    const chartData: {label:string;value:number}[] = source === 'projects' ? countBy(data.projects, 'category')
      : source === 'certificates' ? countBy(data.certificates, 'issuer')
      : source === 'experience' ? countBy(data.experience, 'type')
      : source === 'views' ? [{ label: 'Page views', value: Number(statsAny.views?.total ?? stats?.pageViews ?? 0) || 0 }]
      : source === 'messages' ? [{ label: 'Messages', value: messages.length }, { label: 'Unread', value: unread }]
      : source === 'guestbook' ? [
          { label: 'Approved', value: guestbook.filter((x) => x.approved || x.status === 'approved').length },
          { label: 'Pending', value: guestbook.filter((x) => !(x.approved || x.status === 'approved') && x.status !== 'rejected').length }]
      : countBy(data.skills, 'category');
    const colours: string[] = Array.isArray(g.colours) && g.colours.length ? g.colours : ['#B6C2CE', '#728CA5', '#B18C68'];
    return (
      <section className="space-y-6">
        <div><h1 className="font-heading text-3xl font-bold">Graphs</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Real counts only. Views/messages chart here in admin (private); skills/projects/certificates/experience/guestbook can be placed on the public site.</p></div>
        <Card title="Chart" desc="Type, data source and placement.">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Toggle label="Show graph" checked={czGet('graphs.enabled', true) !== false}
            onChange={(v) => setTMany([['customize.graphs.enabled', v], ['customize.widgets.graphEnabled', v], ['threeD.graphEnabled', v]])} />
            {czToggle('Labels', 'graphs.showLabels')}{czToggle('Values', 'graphs.showValues')}
            {czToggle('Legend', 'graphs.legend')}{czToggle('Animation', 'graphs.animation')}
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <SelectField label="Chart type" value={String(g.type || 'bar3d')}
              options={[['bar3d', '3D bar'], ['bar', 'Flat bar'], ['line', 'Line'], ['area', 'Area'], ['donut', 'Donut']]}
              onChange={(v) => setTMany([['customize.graphs.type', v], ['threeD.graphStyle', v === 'bar3d' ? 'paper' : 'flat']])} />
            <SelectField label="Data source" value={source}
              options={[['skills', 'Skills per category'], ['projects', 'Projects per category'],
                ['certificates', 'Certificates per issuer'], ['experience', 'Experience per type'],
                ['guestbook', 'Guestbook'], ['views', 'Page views (admin only)'], ['messages', 'Messages (admin only)']]}
              onChange={(v) => czSet('graphs.source', v)} />
            <SelectField label="Public placement" value={String(g.placement || 'skills')}
              options={[['skills', 'Skills section'], ['projects', 'Projects section'], ['about', 'About section'],
                ['contact', 'Contact section'], ['none', 'Hidden on public site']]}
              onChange={(v) => czSet('graphs.placement', v)} />
            <Field label="Chart title"><TextInput value={String(g.title || 'Skills per category')}
              onChange={(e) => czSet('graphs.title', e.target.value)} /></Field>
            <Slider label="Height" value={Number(czGet('graphs.height', 200))} min={100} max={420} step={4} unit="px"
              onChange={(v) => setTMany([['customize.graphs.height', v], ['threeD.graphHeight', Math.min(340, v)]])} />
            <Slider label="Rotation (tilt)" value={Number(czGet('graphs.rotation', 0))} min={-30} max={30} step={1} unit="°"
              onChange={(v) => setTMany([['customize.graphs.rotation', v], ['threeD.graphRotation', v]])} />
            <SelectField label="Colour mode" value={String(g.colourMode || 'palette')}
              options={[['palette', 'Palette'], ['accent', 'Accent'], ['mono', 'Mono'], ['custom', 'Custom colours']]}
              onChange={(v) => setTMany([['customize.graphs.colourMode', v], ...(v === 'custom' ? [] : [['threeD.graphColourMode', v]] as [string, unknown][])] )} />
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <ColourField key={i} label={`Custom colour ${i + 1}`} value={String(colours[i] || '#B6C2CE')}
                onChange={(v) => { const next = [...colours]; next[i] = v; czSet('graphs.colours', next); }} />
            ))}
          </div>
        </Card>
        <Card title="Preview" desc={`${String(g.title || 'Chart')} — ${source}, real counts.`}>
          <BarChart3D theme={theme as Theme} title={String(g.title || 'Chart')} data={chartData} />
          <ul className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
            {chartData.map((d) => <li key={d.label}>{d.label}: {d.value}</li>)}
          </ul>
        </Card>
      </section>
    );
  };

  const renderCursor = () => {
    const cur = (getT('cursor', {}) || {}) as AnyObj;
    const mode = String(cur.mode || getT('cursorStyle', 'ring'));
    const size = Number(cur.size ?? getT('cursorSize', 36));
    const colour = String(cur.color || cur.colour || getT('cursorColor', colourValue('accent')));
    const setCur = (entries: [string, unknown][]) => setTMany(entries);
    const trail: { x: number; y: number }[] = cursorPos.trail;
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Cursor</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Custom cursor for fine pointers. The native cursor stays visible for accessibility; reduced-motion turns this off.</p>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Controls">
            <div className="grid gap-5 sm:grid-cols-2">
              <Toggle label="Enable custom cursor" checked={Boolean(getT('cursorEnabled', cur.enabled ?? true))}
                onChange={(v) => setCur([['cursorEnabled', v], ['cursor.enabled', v]])} />
              <Toggle label="Trail" checked={Boolean(cur.trail)} onChange={(v) => setCur([['cursor.trail', v], ['cursor.trailIntensity', v ? 0.6 : 0]])} />
              <SelectField label="Mode / style" value={mode}
                options={[['ring', 'Ring + dot'], ['dot', 'Dot only'], ['ring-dot', 'Ring + dot (alt)'], ['trail', 'Trail'], ['glow', 'Glow'], ['none', 'None'], ['custom', 'Custom']]}
                onChange={(v) => setCur([['cursor.mode', v], ['cursor.style', v], ['cursorStyle', v === 'custom' ? 'ring' : v]])} />
              <SelectField label="Click effect" value={String(cur.clickEffect || 'ripple')}
                options={[['ripple', 'Ripple'], ['pulse', 'Pulse'], ['shrink', 'Shrink'], ['none', 'None']]}
                onChange={(v) => setCur([['cursor.clickEffect', v], ['cursor.clickFeedback', v !== 'none']])} />
              <SelectField label="Hover effect" value={String(cur.hoverEffect || 'expand')}
                options={[['expand', 'Expand'], ['fill', 'Fill'], ['label', 'Show label'], ['none', 'None']]}
                onChange={(v) => setCur([['cursor.hoverEffect', v]])} />
              <SelectField label="Blend mode" value={String(cur.blendMode || 'normal')}
                options={[['normal', 'Normal'], ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['screen', 'Screen']]}
                onChange={(v) => setCur([['cursor.blendMode', v]])} />
              <Slider label="Size (px)" min={16} max={72} step={2} value={size}
                onChange={(v) => setCur([['cursorSize', v], ['cursor.size', v]])} />
              <Slider label="Outline width (px)" min={1} max={6} step={0.5} value={Number(cur.outlineWidth ?? 1.5)}
                onChange={(v) => setCur([['cursor.outlineWidth', v]])} />
              <Slider label="Follow speed" min={0.2} max={3} step={0.1} value={Number(getT('cursorSpeed', cur.speed ?? 1))}
                onChange={(v) => setCur([['cursorSpeed', v], ['cursor.speed', v]])} />
              <Slider label="Hover expansion" min={1} max={3} step={0.05} value={Number(getT('cursorHoverScale', cur.hoverScale ?? 1.55))}
                onChange={(v) => setCur([['cursorHoverScale', v], ['cursor.hoverScale', v]])} />
              <Slider label="Trail length" min={2} max={24} step={1} value={Number(cur.trailLength ?? 8)}
                onChange={(v) => setCur([['cursor.trailLength', v]])} />
              <Slider label="Opacity" min={0.2} max={1} step={0.05} value={Number(cur.opacity ?? 1)}
                onChange={(v) => setCur([['cursor.opacity', v]])} />
              <div className="sm:col-span-2">
                <ColourField label="Cursor colour" value={colour}
                  onChange={(v) => setCur([['cursor.color', v], ['cursor.colour', v], ['cursor.outline', v], ['cursorColor', v]])} />
              </div>
            </div>
          </Card>
          <Card title="Preview area" desc="Move and click inside the box; hover the button to see the hover state.">
            <div className="relative h-64 overflow-hidden rounded-xl border" role="presentation"
              style={{ borderColor: 'var(--border)', background: 'var(--bg-2)', cursor: 'none' }}
              onMouseMove={(e) => {
                const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                const x = e.clientX - rect.left; const y = e.clientY - rect.top;
                setCursorPos((prev) => ({
                  x, y,
                  trail: [{ x: prev.x, y: prev.y }, ...prev.trail].slice(0, Number(cur.trailLength ?? 8)),
                }));
              }}
              onClick={() => setCursorClick((n) => n + 1)}>
              <button type="button" className="btn-primary absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-5 py-2.5 text-sm"
                onMouseEnter={() => setCursorHover(true)} onMouseLeave={() => setCursorHover(false)}>
                Hover me
              </button>
              {Boolean(cur.trail) && trail.map((p, i) => (
                <span key={i} aria-hidden className="pointer-events-none absolute rounded-full" style={{
                  left: p.x - 3, top: p.y - 3, width: 6, height: 6, background: colour,
                  opacity: Math.max(0.05, 0.5 - i * 0.05),
                }} />
              ))}
              {cursorClick > 0 && String(cur.clickEffect || 'ripple') !== 'none' && (
                <span key={cursorClick} aria-hidden className="pointer-events-none absolute rounded-full border"
                  style={{
                    left: cursorPos.x - size, top: cursorPos.y - size, width: size * 2, height: size * 2,
                    borderColor: colour, opacity: 0.35,
                  }} />
              )}
              {mode !== 'dot' && (
                <span aria-hidden className="pointer-events-none absolute rounded-full" style={{
                  left: cursorPos.x - size / 2, top: cursorPos.y - size / 2, width: size, height: size,
                  border: `${Number(cur.outlineWidth ?? 1.5)}px solid ${colour}`,
                  background: mode === 'glow' || (cursorHover && cur.hoverEffect === 'fill')
                    ? `color-mix(in srgb, ${colour} 35%, transparent)` : 'transparent',
                  opacity: Number(cur.opacity ?? 1),
                  transform: `scale(${cursorHover ? Number(getT('cursorHoverScale', 1.55)) : 1})`,
                  mixBlendMode: String(cur.blendMode || 'normal') as React.CSSProperties['mixBlendMode'],
                  transition: 'transform .18s ease',
                }} />
              )}
              {mode !== 'none' && (
                <span aria-hidden className="pointer-events-none absolute rounded-full" style={{
                  left: cursorPos.x - 3, top: cursorPos.y - 3, width: 6, height: 6, background: colour,
                }} />
              )}
              {cursorHover && cur.hoverEffect === 'label' && (
                <span className="pointer-events-none absolute text-xs font-semibold" style={{ left: cursorPos.x + 14, top: cursorPos.y + 14, color: colour }}>View</span>
              )}
            </div>
            <p className="mt-3 flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
              <MousePointer2 size={15} aria-hidden /> Mode {mode} · {size}px · speed {Number(getT('cursorSpeed', 1))}
            </p>
          </Card>
        </div>
      </section>
    );
  };

  /* Inline (called, not mounted as a component) so inputs keep focus. */
  const urlField = ({ label, value, onChange, accept, kind, folder, pickTitle }: {
    label: string; value: string; onChange: (v: string) => void;
    accept: string; kind?: string; folder?: string; pickTitle: string;
  }) => (
    <div>
      <Field label={label}><TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or /api/uploads/…" /></Field>
      <div className="mt-2 flex flex-wrap gap-2">
        <UploadButton label="Upload" accept={accept} folder={folder}
          onDone={(url) => { onChange(url); void loadFiles(); }}
          onError={(m) => fail(new Error(m))} />
        <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium"
          title={pickTitle} onClick={() => openPicker(pickTitle, (url) => onChange(url), kind)}>
          <FolderOpen size={14} /> Choose from files
        </button>
        {value && (
          <a className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium"
            href={assetUrl(value)} target="_blank" rel="noreferrer" title="Open current file">Open</a>
        )}
      </div>
      {value && /\.(png|jpe?g|webp|gif|svg)$/i.test(value.split('?')[0]) && (
        <img src={assetUrl(value)} alt="" className="mt-3 max-h-36 rounded-lg object-cover" />
      )}
    </div>
  );

  const renderProjects = () => (
    <EntityEditor<Project>
      title="Projects" items={data.projects} busy={busy}
      empty={{ slug: 'new-project', title: 'New project', summary: '', description: '', tags: [], category: 'Software', githubUrl: '', liveUrl: '', imageUrl: '', featured: false, order: data.projects.length + 1, published: true, gallery: [], visible: true } as Project}
      label={(p) => p.title}
      searchText={(p) => `${p.title} ${p.category} ${(p.tags || []).join(' ')}`}
      filterLabel="All categories" filterValue={(p) => p.category}
      note="Gallery images, featured/visible flags and duplication are supported. Use ↑ ↓ to reorder."
      onSave={(p) => crudSave('/api/admin/projects', p)}
      onDelete={(p) => crudDelete('/api/admin/projects', p, p.title)}
      onDuplicate={(p) => crudDuplicate('projects', p, p.title)}
      onMove={(p, dir) => crudMove('/api/admin/projects', data.projects, p, dir)}
      render={(p, set) => {
        const anyP = p as AnyObj;
        const gallery: string[] = Array.isArray(anyP.gallery) ? anyP.gallery : [];
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><TextInput value={p.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Slug (URL)"><TextInput value={p.slug} onChange={(e) => set({ slug: e.target.value })} /></Field>
            <Field label="Category"><TextInput value={p.category} onChange={(e) => set({ category: e.target.value })} /></Field>
            <Field label="Order"><TextInput type="number" value={p.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
            <div className="sm:col-span-2"><Field label="Summary"><Area rows={2} value={p.summary} onChange={(e) => set({ summary: e.target.value })} /></Field></div>
            <div className="sm:col-span-2">
              <RichArea label="Full description" rows={5} value={p.description} onChange={(v) => set({ description: v })} />
            </div>
            <Field label="Tags (comma separated)">
              <TextInput value={(p.tags || []).join(', ')} onChange={(e) => set({ tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
            </Field>
            <Field label="GitHub URL (leave empty if none)"><TextInput value={p.githubUrl} onChange={(e) => set({ githubUrl: e.target.value })} /></Field>
            <Field label="Live demo URL (leave empty if none)"><TextInput value={p.liveUrl} onChange={(e) => set({ liveUrl: e.target.value })} /></Field>
            {urlField({
              label: 'Cover image URL', value: p.imageUrl, accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml',
              kind: 'image', folder: 'projects', pickTitle: 'Choose project cover image',
              onChange: (v) => set({ imageUrl: v }),
            })}
            <div className="sm:col-span-2">
              <p className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>Gallery images</p>
              <div className="mt-2 space-y-3">
                {gallery.map((url, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-3">
                    {url && <img src={assetUrl(url)} alt="" className="h-14 w-20 rounded-lg object-cover" />}
                    <span className="min-w-56 flex-1">
                      <TextInput aria-label={`Gallery image ${i + 1} URL`} value={url}
                        onChange={(e) => { const next = [...gallery]; next[i] = e.target.value; set({ gallery: next } as Partial<Project>); }} />
                    </span>
                    <button type="button" className="btn-ghost px-3 py-2 text-[13px] font-medium text-red-300"
                      onClick={() => set({ gallery: gallery.filter((_, j) => j !== i) } as Partial<Project>)}>Remove</button>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <UploadButton label="Upload gallery image" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" folder="projects"
                  onDone={(url) => { set({ gallery: [...gallery, url] } as Partial<Project>); void loadFiles(); }}
                  onError={(m) => fail(new Error(m))} />
                <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium"
                  onClick={() => openPicker('Choose gallery image', (url) => set({ gallery: [...gallery, url] } as Partial<Project>), 'image')}>
                  <FolderOpen size={14} /> Choose from files
                </button>
                <button type="button" className="btn-ghost px-3.5 py-2 text-[13px] font-medium"
                  onClick={() => set({ gallery: [...gallery, ''] } as Partial<Project>)}>Add URL</button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
              <Toggle label="Featured" checked={p.featured} onChange={(v) => set({ featured: v })} />
              <Toggle label="Published" checked={p.published} onChange={(v) => set({ published: v })} />
              <Toggle label="Visible on site" checked={anyP.visible !== false}
                onChange={(v) => set({ visible: v } as Partial<Project>)} />
            </div>
          </div>
        );
      }}
    />
  );

  const renderSkills = () => (
    <EntityEditor<Skill>
      title="Skills" items={data.skills} busy={busy}
      empty={{ name: 'New skill', category: 'Programming', level: 0, order: 99, visible: true } as Skill}
      label={(s) => `${s.name} (${s.category})`}
      searchText={(s) => `${s.name} ${s.category}`}
      filterLabel="All categories" filterValue={(s) => s.category}
      note="Grouped on the site by category. Hide a skill with Visible instead of deleting it."
      onSave={(s) => crudSave('/api/admin/skills', s)}
      onDelete={(s) => crudDelete('/api/admin/skills', s, s.name)}
      onDuplicate={(s) => crudDuplicate('skills', s, s.name)}
      onMove={(s, dir) => {
        const sameCategory = data.skills.filter((x) => x.category === s.category);
        void crudMove('/api/admin/skills', sameCategory, s, dir);
      }}
      render={(s, set) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><TextInput value={s.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Category">
            <TextInput value={s.category} list="skill-categories" onChange={(e) => set({ category: e.target.value })} />
            <datalist id="skill-categories">
              {['Programming', 'AI and Machine Learning', 'Data Engineering and Analytics', 'Cloud and Tools'].map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>
          <Field label="Order"><TextInput type="number" value={s.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
          <Toggle label="Visible on site" checked={(s as AnyObj).visible !== false}
            onChange={(v) => set({ visible: v } as Partial<Skill>)} />
        </div>
      )}
    />
  );

  const experienceRender = (e: Experience, set: (patch: Partial<Experience>) => void) => {
    const anyE = e as AnyObj;
    const responsibilities: string[] = Array.isArray(anyE.responsibilities) ? anyE.responsibilities : [];
    const typeOptions = ['Internship', 'Leadership', 'Event Organisation', 'Work', 'Freelance', 'Volunteering', 'Research', 'Other'];
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Role"><TextInput value={e.role} onChange={(ev) => set({ role: ev.target.value })} /></Field>
        <Field label="Organisation"><TextInput value={e.organisation} onChange={(ev) => set({ organisation: ev.target.value })} /></Field>
        <Field label="Period"><TextInput value={e.period} onChange={(ev) => set({ period: ev.target.value })} placeholder="e.g. Jun 2025 – Jul 2025" /></Field>
        <SelectField label="Type" value={e.type || 'Internship'}
          options={typeOptions.map((t) => [t, t] as [string, string])}
          onChange={(v) => set({ type: v })} />
        <div className="sm:col-span-2">
          <RichArea label="Description" rows={4} value={e.description} onChange={(v) => set({ description: v })} />
        </div>
        <div className="sm:col-span-2">
          <p className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>Responsibilities</p>
          <div className="mt-2 space-y-2">
            {responsibilities.map((r, i) => (
              <div key={i} className="flex gap-2">
                <span className="flex-1">
                  <TextInput aria-label={`Responsibility ${i + 1}`} value={r}
                    onChange={(ev) => { const next = [...responsibilities]; next[i] = ev.target.value; set({ responsibilities: next } as Partial<Experience>); }} />
                </span>
                <button type="button" className="btn-ghost px-3 py-2 text-[13px] font-medium text-red-300"
                  onClick={() => set({ responsibilities: responsibilities.filter((_, j) => j !== i) } as Partial<Experience>)}>Remove</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-ghost mt-2 inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium"
            onClick={() => set({ responsibilities: [...responsibilities, ''] } as Partial<Experience>)}>
            <Plus size={14} /> Add responsibility
          </button>
        </div>
        <Field label="Link (optional)"><TextInput value={String(anyE.linkUrl || anyE.link || '')} onChange={(ev) => set({ linkUrl: ev.target.value, link: ev.target.value } as Partial<Experience>)} /></Field>
        {urlField({
          label: 'Image URL (optional)', value: String(anyE.image || anyE.imageUrl || ''),
          accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml', kind: 'image', folder: 'experience',
          pickTitle: 'Choose experience image',
          onChange: (v) => set({ image: v, imageUrl: v } as Partial<Experience>),
        })}
        <Field label="Order"><TextInput type="number" value={e.order} onChange={(ev) => set({ order: Number(ev.target.value) })} /></Field>
        <Toggle label="Visible on site" checked={anyE.visible !== false}
          onChange={(v) => set({ visible: v } as Partial<Experience>)} />
      </div>
    );
  };

  const renderExperience = () => (
    <EntityEditor<Experience>
      title="Experience" items={data.experience} busy={busy}
      empty={{ role: 'New role', organisation: '', period: '', type: 'Internship', description: '', order: data.experience.length + 1, link: '', image: '', visible: true, responsibilities: [] } as Experience}
      label={(e) => `${e.role} — ${e.organisation}`}
      searchText={(e) => `${e.role} ${e.organisation} ${e.type}`}
      filterLabel="All types" filterValue={(e) => e.type}
      onSave={(e) => crudSave('/api/admin/experience', e)}
      onDelete={(e) => crudDelete('/api/admin/experience', e, e.role)}
      onDuplicate={(e) => crudDuplicate('experience', e, e.role)}
      onMove={(e, dir) => crudMove('/api/admin/experience', data.experience, e, dir)}
      render={experienceRender}
    />
  );

  if (eventItemsCache.source !== data.experience) {
    eventItemsCache = {
      source: data.experience,
      items: data.experience.filter((e) => /event|leadership|organis|organizer|hackathon/i.test(`${e.type} ${e.role}`)),
    };
  }
  const eventItems = eventItemsCache.items;
  const renderEvents = () => (
    <EntityEditor<Experience>
      title="Event Organisation" items={eventItems} busy={busy}
      empty={{ role: 'New event role', organisation: '', period: '', type: 'Event Organisation', description: '', order: data.experience.length + 1, link: '', image: '', visible: true, responsibilities: [] } as Experience}
      label={(e) => `${e.role} — ${e.organisation}`}
      searchText={(e) => `${e.role} ${e.organisation} ${e.type}`}
      filterLabel="All types" filterValue={(e) => e.type}
      note="Leadership and event-organisation entries from Experience (FOSS, YUVA, Med-Ai-Thon…). Editing here edits the same records; new items are created with type “Event Organisation”."
      onSave={(e) => crudSave('/api/admin/experience', e)}
      onDelete={(e) => crudDelete('/api/admin/experience', e, e.role)}
      onDuplicate={(e) => crudDuplicate('experience', e, e.role)}
      onMove={(e, dir) => crudMove('/api/admin/experience', eventItems, e, dir)}
      render={experienceRender}
    />
  );

  const renderCertificates = () => (
    <EntityEditor<Certificate>
      title="Certificates" items={data.certificates} busy={busy}
      empty={{ title: 'New certificate', issuer: '', year: '', imageUrl: '', credentialUrl: '', order: data.certificates.length + 1, visible: true, issueDate: '', documentUrl: '' } as Certificate}
      label={(c) => `${c.title} — ${c.issuer}`}
      searchText={(c) => `${c.title} ${c.issuer} ${c.year}`}
      filterLabel="All issuers" filterValue={(c) => c.issuer}
      onSave={(c) => crudSave('/api/admin/certificates', c)}
      onDelete={(c) => crudDelete('/api/admin/certificates', c, c.title)}
      onDuplicate={(c) => crudDuplicate('certificates', c, c.title)}
      onMove={(c, dir) => crudMove('/api/admin/certificates', data.certificates, c, dir)}
      render={(c, set) => {
        const anyC = c as AnyObj;
        return (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><TextInput value={c.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Issuer"><TextInput value={c.issuer} onChange={(e) => set({ issuer: e.target.value })} /></Field>
            <Field label="Year"><TextInput value={c.year} onChange={(e) => set({ year: e.target.value })} /></Field>
            <Field label="Issue date"><TextInput type="date" value={String(anyC.issueDate || '').slice(0, 10)}
              onChange={(e) => set({ issueDate: e.target.value } as Partial<Certificate>)} /></Field>
            <Field label="Order"><TextInput type="number" value={c.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
            <Toggle label="Visible on site" checked={anyC.visible !== false}
              onChange={(v) => set({ visible: v } as Partial<Certificate>)} />
            <Field label="Credential URL (optional)"><TextInput value={c.credentialUrl} onChange={(e) => set({ credentialUrl: e.target.value })} /></Field>
            {urlField({
              label: 'Certificate image URL', value: c.imageUrl,
              accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,application/pdf', kind: 'image', folder: 'certificates',
              pickTitle: 'Choose certificate image',
              onChange: (v) => set({ imageUrl: v }),
            })}
            {urlField({
              label: 'Certificate document URL (PDF)', value: String(anyC.documentUrl || ''),
              accept: 'application/pdf,image/png,image/jpeg,image/webp', kind: 'pdf', folder: 'certificates',
              pickTitle: 'Choose certificate document',
              onChange: (v) => set({ documentUrl: v } as Partial<Certificate>),
            })}
          </div>
        );
      }}
    />
  );

  const renderEducation = () => {
    const entries: AnyObj[] = Array.isArray(C.educationEntries) ? C.educationEntries : [];
    const edu = content.about.education;
    const setEdu = (patch: AnyObj) => setAbout({ education: { ...edu, ...patch } });
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">Education</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Degree, institution and graduation year shown in the About section, plus any extra entries.</p>
        </div>
        <Card title="Primary education">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Degree / branch"><TextInput value={edu.degree} onChange={(e) => setEdu({ degree: e.target.value })} /></Field>
            <Field label="Institution"><TextInput value={edu.institution} onChange={(e) => setEdu({ institution: e.target.value })} /></Field>
            <Field label="Period / graduation"><TextInput value={edu.period} onChange={(e) => setEdu({ period: e.target.value })} placeholder="Expected graduation: 2027" /></Field>
            <Field label="Detail (optional, e.g. CGPA)"><TextInput value={edu.detail} onChange={(e) => setEdu({ detail: e.target.value })} /></Field>
            <Field label="Location"><TextInput value={String(getC('about.education.location', ''))} onChange={(e) => setEdu({ location: e.target.value })} /></Field>
            <Toggle label="Show education in About" checked={Boolean(getC('about.showEducation', true))}
              onChange={(v) => setC('about.showEducation', v)} />
          </div>
        </Card>
        <Card title="Additional education entries" desc="Extra qualifications, courses or schooling. Stored in the draft content.">
          <div className="space-y-4">
            {entries.length === 0 && <p className="text-sm" style={{ color: 'var(--muted)' }}>No additional entries.</p>}
            {entries.map((entry, i) => (
              <div key={i} className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2" style={{ borderColor: 'var(--border)' }}>
                {([['degree', 'Degree / course'], ['institution', 'Institution'], ['period', 'Period'], ['detail', 'Detail']] as [string, string][]).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <TextInput value={String(entry[key] || '')} onChange={(e) => {
                      const next = [...entries]; next[i] = { ...entry, [key]: e.target.value };
                      setC('educationEntries', next);
                    }} />
                  </Field>
                ))}
                <div className="flex gap-2 sm:col-span-2">
                  <button className="btn-ghost px-3 py-1.5 text-[13px] font-medium" disabled={i === 0}
                    onClick={() => { const next = [...entries]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; setC('educationEntries', next); }}>Move up</button>
                  <button className="btn-ghost px-3 py-1.5 text-[13px] font-medium" disabled={i === entries.length - 1}
                    onClick={() => { const next = [...entries]; [next[i + 1], next[i]] = [next[i], next[i + 1]]; setC('educationEntries', next); }}>Move down</button>
                  <button className="btn-ghost px-3 py-1.5 text-[13px] font-medium text-red-300"
                    onClick={() => setC('educationEntries', entries.filter((_, j) => j !== i))}>Remove</button>
                </div>
              </div>
            ))}
            <button className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              onClick={() => setC('educationEntries', [...entries, { degree: '', institution: '', period: '', detail: '' }])}>
              <Plus size={15} /> Add education entry
            </button>
          </div>
        </Card>
      </section>
    );
  };

  const renderShelf = () => (
    <>
      {shelfError && (
        <p role="alert" className="mb-5 rounded-2xl border px-5 py-4 text-sm" style={{ borderColor: '#f87171', color: '#fca5a5' }}>
          Shelf endpoint unavailable yet ({shelfError}). Items you create will be sent to /api/admin/shelf once it is live.
        </p>
      )}
      <EntityEditor<ShelfItem>
        title="Shelf" items={shelfItems} busy={busy}
        empty={{ title: 'New shelf item', author: '', creator: '', source: '', type: 'book', category: 'book', description: '', note: '', url: '', link: '', imageUrl: '', coverUrl: '', status: 'learning', order: shelfItems.length + 1, visible: true }}
        label={(s) => s.title}
        searchText={(s) => `${s.title} ${s.author || s.creator || ''} ${s.type || s.category || ''}`}
        filterLabel="All types" filterValue={(s) => String(s.type || s.category || '')}
        note="Books, papers, tools and resources on your public shelf."
        onSave={(s) => crudSave('/api/admin/shelf', s)}
        onDelete={(s) => crudDelete('/api/admin/shelf', s, s.title)}
        onDuplicate={(s) => crudDuplicate('shelf', s, s.title)}
        onMove={(s, dir) => crudMove('/api/admin/shelf', shelfItems, s, dir)}
        render={(s, set) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><TextInput value={s.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Author / creator">
              <TextInput value={String(s.author || s.creator || '')}
                onChange={(e) => set({ author: e.target.value, creator: e.target.value })} />
            </Field>
            <SelectField label="Type" value={String(s.type || s.category || 'book').toLowerCase()}
              options={[['book', 'Book'], ['course', 'Course'], ['topic', 'Topic'], ['tool', 'Tool'], ['article', 'Article'], ['other', 'Other']]}
              onChange={(v) => set({ type: v, category: v })} />
            <SelectField label="Status" value={String(s.status || 'learning')}
              options={[['learning', 'Learning'], ['reading', 'Reading'], ['completed', 'Completed'], ['wishlist', 'Wishlist'], ['exploring', 'Exploring']]}
              onChange={(v) => set({ status: v })} />
            <Field label="Source (optional)">
              <TextInput value={String((s as AnyObj).source || '')} onChange={(e) => set({ source: e.target.value } as Partial<ShelfItem>)} />
            </Field>
            <div className="sm:col-span-2">
              <RichArea label="Note / description" rows={3} value={String(s.description || s.note || '')}
                onChange={(v) => set({ description: v, note: v })} />
            </div>
            <Field label="Link URL">
              <TextInput value={String(s.url || s.link || '')} onChange={(e) => set({ url: e.target.value, link: e.target.value })} />
            </Field>
            {urlField({
              label: 'Cover image URL', value: String(s.imageUrl || s.coverUrl || ''),
              accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml', kind: 'image', folder: 'shelf',
              pickTitle: 'Choose shelf cover image',
              onChange: (v) => set({ imageUrl: v, coverUrl: v }),
            })}
            <Field label="Order"><TextInput type="number" value={s.order} onChange={(e) => set({ order: Number(e.target.value) })} /></Field>
            <Toggle label="Visible on site" checked={s.visible !== false} onChange={(v) => set({ visible: v })} />
          </div>
        )}
      />
    </>
  );

  const applyFileTo = (target: 'resume' | 'favicon' | 'og' | 'photo', url: string) => {
    if (target === 'photo') { setT('photoUrl', url); notify('Set as portfolio photo in the draft — edit it in Photo, publish to go live.'); return; }
    if (target === 'resume') {
      const resumes = [...content.hero.resumes];
      if (resumes.length) resumes[0] = { ...resumes[0], url };
      else resumes.push({ label: 'Résumé', url });
      setHero({ resumes });
      setT('resume.url', url);
      notify('Résumé file set in the draft — save/publish to go live.');
    } else if (target === 'favicon') {
      setTMany([['seo.favicon', url], ['seo.faviconUrl', url]]);
      notify('Favicon set in the draft.');
    } else {
      setTMany([['seo.ogImage', url], ['seo.ogImageUrl', url]]);
      notify('Social preview (OG) image set in the draft.');
    }
  };

  const renderFiles = () => {
    const folders = [...new Set(files.map((f) => String(f.folder || '')).filter(Boolean))].sort();
    const visibleFiles = files.filter((f) => {
      if (fileKindFilter !== 'all' && fileKind(f) !== fileKindFilter) return false;
      if (fileFolderFilter !== 'all' && String(f.folder || '') !== fileFolderFilter) return false;
      return fileName(f).toLowerCase().includes(fileQuery.trim().toLowerCase());
    });
    const selected = files.find((f) => fileId(f) === selectedFileId);
    const resumeUrl = String(getT('resume.url', content.hero.resumes[0]?.url || ''));
    return (
      <section className="space-y-6">
        <div>
          <h1 className="font-heading text-3xl font-bold">File Manager</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            Images, SVG, PDFs and video stored with the site. Rename, organise into folders, replace, or apply a file to the résumé, favicon or social image.
          </p>
        </div>
        {filesError && (
          <p role="alert" className="rounded-2xl border px-5 py-4 text-sm" style={{ borderColor: '#f87171', color: '#fca5a5' }}>
            File manager endpoint unavailable yet ({filesError}). Uploads from other editors still work; the list will appear once /api/admin/files is live.
          </p>
        )}
        <Card title="Upload" desc="Maximum 4 MB per file. Choose a folder to organise uploads (e.g. projects, certificates, resumes).">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-52 flex-1">
              <Field label="Upload to folder">
                <TextInput value={uploadFolder} onChange={(e) => setUploadFolder(e.target.value)}
                  placeholder="e.g. projects" list="file-folders" />
                <datalist id="file-folders">{folders.map((f) => <option key={f} value={f} />)}</datalist>
              </Field>
            </div>
            <label className="btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm" title="Upload a file to the chosen folder">
              <Upload size={15} /> Upload file
              <input type="file" className="hidden" aria-label="Upload file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,application/pdf,video/mp4,video/webm,video/quicktime"
                onChange={async (e) => {
                  const file = e.target.files?.[0]; e.target.value = '';
                  if (!file) return;
                  if (file.size > 4 * 1024 * 1024) { fail(new Error('File is too large — the maximum upload size is 4 MB.')); return; }
                  setBusy(true);
                  try {
                    await uploadFileRecord(file, uploadFolder.trim());
                    await loadFiles();
                    notify(`Uploaded "${file.name}"${uploadFolder.trim() ? ` to folder "${uploadFolder.trim()}"` : ''}.`);
                  } catch (err) { fail(err); }
                  setBusy(false);
                }} />
            </label>
            <button className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium" title="Refresh file list"
              onClick={() => void loadFiles()}><RefreshCw size={15} /> Refresh</button>
          </div>
        </Card>

        <Card title={`Files (${visibleFiles.length} of ${files.length})`}>
          <div className="flex flex-wrap gap-3">
            <span className="relative min-w-52 flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} aria-hidden />
              <input className="input" style={{ paddingLeft: 36 }} placeholder="Search files…" aria-label="Search files"
                value={fileQuery} onChange={(e) => setFileQuery(e.target.value)} />
            </span>
            <select className="input" style={{ width: 150 }} aria-label="Filter by type" title="Filter by type"
              value={fileKindFilter} onChange={(e) => setFileKindFilter(e.target.value)}>
              <option value="all">All types</option><option value="image">Images</option>
              <option value="svg">SVG</option><option value="pdf">PDF</option><option value="video">Video</option><option value="audio">Audio</option><option value="other">Other</option>
            </select>
            <select className="input" style={{ width: 180 }} aria-label="Filter by folder" title="Filter by folder"
              value={fileFolderFilter} onChange={(e) => setFileFolderFilter(e.target.value)}>
              <option value="all">All folders</option><option value="">(no folder)</option>
              {folders.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          {filesLoading && <p role="status" className="py-10 text-center" style={{ color: 'var(--muted)' }}>Loading files…</p>}
          {!filesLoading && visibleFiles.length === 0 && (
            <p className="py-10 text-center" style={{ color: 'var(--muted)' }}>
              {files.length === 0 ? 'No files yet — upload your first file above.' : 'No files match your search/filter.'}
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleFiles.map((f) => {
              const id = fileId(f);
              const url = fileUrl(f);
              return (
                <article key={id || url} className="project-card p-3"
                  style={selectedFileId === id ? { borderColor: 'var(--accent)' } : undefined}>
                  <FileThumb file={f} height={130} />
                  <p className="mt-2 truncate text-sm font-medium" title={fileName(f)}>{fileName(f)}</p>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>
                    {fileKind(f)} · {fmtBytes(f.size)} · {fmtDate(f.createdAt)}{f.folder ? ` · 📁 ${f.folder}` : ''}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button className="btn-ghost px-2.5 py-1.5 text-xs font-medium" title="View details and edit"
                      onClick={() => {
                        setSelectedFileId(id);
                        setFileEdit({ name: fileName(f), folder: String(f.folder || ''), alt: String(f.alt || f.altText || '') });
                      }}>Details</button>
                    <button className="btn-ghost px-2.5 py-1.5 text-xs font-medium" title="Copy file URL"
                      onClick={async () => {
                        try { await navigator.clipboard.writeText(url); notify(`Copied URL: ${url}`); }
                        catch { notify(`File URL: ${url}`); }
                      }}>Copy URL</button>
                    <a className="btn-ghost px-2.5 py-1.5 text-xs font-medium" href={assetUrl(url)} target="_blank" rel="noreferrer" title="Open file">Open</a>
                    <button className="btn-ghost px-2.5 py-1.5 text-xs font-medium text-red-300" title="Delete file"
                      onClick={() => setConfirm({
                        title: `Delete "${fileName(f)}"?`,
                        body: 'The file is permanently deleted. Pages still referencing its URL will show a broken image/link.',
                        label: 'Delete file',
                        action: async () => {
                          try { await deleteAdminFile(id); await loadFiles(); notify('File deleted.'); }
                          catch (err) { fail(err); }
                        },
                      })}>Delete</button>
                  </div>
                </article>
              );
            })}
          </div>

          {selected && (
            <div className="mt-6 rounded-xl border p-5" style={{ borderColor: 'var(--accent)' }}>
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-heading font-semibold">File details</h3>
                <span className="tag">{fileKind(selected)}</span>
                <button className="btn-ghost ml-auto p-2" aria-label="Close details" onClick={() => setSelectedFileId('')}><X size={15} /></button>
              </div>
              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                <FileThumb file={selected} height={220} />
                <div className="space-y-4">
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <dt style={{ color: 'var(--muted)' }}>Size</dt><dd>{fmtBytes(selected.size)}</dd>
                    <dt style={{ color: 'var(--muted)' }}>Type</dt><dd>{String(selected.contentType || selected.mimeType || fileKind(selected))}</dd>
                    <dt style={{ color: 'var(--muted)' }}>Uploaded</dt><dd>{fmtDate(selected.createdAt)}</dd>
                    <dt style={{ color: 'var(--muted)' }}>Updated</dt><dd>{fmtDate(selected.updatedAt)}</dd>
                    <dt style={{ color: 'var(--muted)' }}>URL</dt><dd className="break-all">{fileUrl(selected)}</dd>
                  </dl>
                  <Field label="Name (rename)"><TextInput value={fileEdit.name} onChange={(e) => setFileEdit({ ...fileEdit, name: e.target.value })} /></Field>
                  <Field label="Folder"><TextInput value={fileEdit.folder} onChange={(e) => setFileEdit({ ...fileEdit, folder: e.target.value })} list="file-folders" /></Field>
                  <Field label="Alt text (accessibility)"><TextInput value={fileEdit.alt} onChange={(e) => setFileEdit({ ...fileEdit, alt: e.target.value })} /></Field>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-primary px-4 py-2 text-sm" disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await patchAdminFile(fileId(selected), { name: fileEdit.name, folder: fileEdit.folder, alt: fileEdit.alt });
                          await loadFiles();
                          notify('File details saved.');
                        } catch (err) { fail(err); }
                        setBusy(false);
                      }}>Save details</button>
                    <label className="btn-ghost inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-medium" title="Replace this file's contents, keeping its URL">
                      <Upload size={14} /> Replace file
                      <input type="file" className="hidden" aria-label="Replace file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,application/pdf,video/mp4,video/webm,video/quicktime"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]; e.target.value = '';
                          if (!file) return;
                          if (file.size > 4 * 1024 * 1024) { fail(new Error('File is too large — the maximum upload size is 4 MB.')); return; }
                          setBusy(true);
                          try {
                            await replaceAdminFile(fileId(selected), file);
                            await loadFiles();
                            notify('File replaced — its URL stays the same.');
                          } catch (err) { fail(err); }
                          setBusy(false);
                        }} />
                    </label>
                  </div>
                  <div>
                    <p className="text-[13px] font-medium" style={{ color: 'var(--muted)' }}>Use this file as…</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => applyFileTo('photo', fileUrl(selected))}>Portfolio photo</button>
                      <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => { applyFileTo('photo', fileUrl(selected)); setModule('photo'); }}>Edit photo</button>
                      <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => applyFileTo('resume', fileUrl(selected))}>Résumé</button>
                      <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => applyFileTo('favicon', fileUrl(selected))}>Favicon</button>
                      <button className="btn-ghost px-3 py-2 text-[13px] font-medium" onClick={() => applyFileTo('og', fileUrl(selected))}>Social (OG) image</button>
                    </div>
                    <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
                      For a project cover or certificate, use “Choose from files” inside that editor.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card title="Résumé manager" desc="The main “Download Resume PDF” button, shown near Contact/footer. Extra résumé variants are listed below it.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Toggle label="Enable résumé download" checked={Boolean(getT('resume.enabled', true))}
              onChange={(v) => setT('resume.enabled', v)} />
            <Toggle label="Open in new tab" checked={Boolean(getT('resume.openInNewTab', true))}
              onChange={(v) => setT('resume.openInNewTab', v)} />
            <Field label="Button text">
              <TextInput value={String(getT('resume.buttonText', getT('resume.label', 'Download Resume PDF')))}
                onChange={(e) => setTMany([['resume.buttonText', e.target.value], ['resume.label', e.target.value]])} />
            </Field>
            <SelectField label="Placement" value={String(getT('resume.placement', 'contact'))}
              options={[['contact', 'Contact section'], ['footer', 'Footer'], ['hero', 'Hero'], ['about', 'About'], ['nav', 'Navigation'], ['hidden', 'Hidden']]}
              onChange={(v) => setT('resume.placement', v)} />
            <div className="sm:col-span-2">
              {urlField({
                label: 'Main résumé PDF URL', value: resumeUrl, accept: 'application/pdf', kind: 'pdf', folder: 'resumes',
                pickTitle: 'Choose résumé PDF',
                onChange: (v) => applyFileTo('resume', v),
              })}
            </div>
          </div>
          {resumeUrl && (
            <div className="mt-5">
              <div className="flex flex-wrap gap-2">
                <a className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
                  href={assetUrl(resumeUrl)} download title="Test the résumé download">
                  <Download size={15} /> Test download
                </a>
                <a className="btn-ghost px-4 py-2.5 text-sm font-medium" href={assetUrl(resumeUrl)} target="_blank" rel="noreferrer">Open in new tab</a>
              </div>
              <iframe src={assetUrl(resumeUrl)} title="Résumé preview" className="mt-4 h-96 w-full rounded-xl border"
                style={{ borderColor: 'var(--border)', background: '#fff' }} />
            </div>
          )}
          <h3 className="font-heading mt-8 font-semibold">Résumé variants</h3>
          <div className="mt-3 space-y-3">
            {content.hero.resumes.map((r, i) => (
              <div key={i} className="flex flex-wrap items-end gap-3">
                <div className="min-w-44 flex-1">
                  <Field label="Label"><TextInput value={r.label} onChange={(e) => {
                    const resumes = [...content.hero.resumes]; resumes[i] = { ...r, label: e.target.value }; setHero({ resumes });
                  }} /></Field>
                </div>
                <div className="min-w-56 flex-[2]">
                  <Field label="URL"><TextInput value={r.url} onChange={(e) => {
                    const resumes = [...content.hero.resumes]; resumes[i] = { ...r, url: e.target.value }; setHero({ resumes });
                    if (i === 0) setT('resume.url', e.target.value);
                  }} /></Field>
                </div>
                <UploadButton label="Replace PDF" accept="application/pdf" folder="resumes" onDone={(url) => {
                  const resumes = [...content.hero.resumes]; resumes[i] = { ...r, url }; setHero({ resumes });
                  if (i === 0) setT('resume.url', url);
                  void loadFiles();
                  notify('Résumé uploaded — save draft, then publish.');
                }} onError={(m) => fail(new Error(m))} />
                <button type="button" className="btn-ghost px-3 py-2 text-[13px] font-medium"
                  onClick={() => openPicker('Choose résumé PDF', (url) => {
                    const resumes = [...content.hero.resumes]; resumes[i] = { ...r, url }; setHero({ resumes });
                    if (i === 0) setT('resume.url', url);
                  }, 'pdf')}>Choose</button>
                <button aria-label="Remove résumé" title="Remove résumé variant" className="btn-ghost px-3 py-2.5"
                  onClick={() => setHero({ resumes: content.hero.resumes.filter((_, j) => j !== i) })}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <button className="btn-ghost mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
            onClick={() => setHero({ resumes: [...content.hero.resumes, { label: 'Résumé', url: '' }] })}>
            <Plus size={15} /> Add résumé variant
          </button>
        </Card>
      </section>
    );
  };

  const renderSeo = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">SEO</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Search and social-preview metadata. Use a graphic/logo for the social image — no personal photograph.</p>
      </div>
      <Card title="Page metadata">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Page title"><TextInput value={String(getT('seo.title', ''))} onChange={(e) => setT('seo.title', e.target.value)} placeholder="Aranyan T. — …" /></Field>
          <Field label="Keywords (comma separated)"><TextInput value={String(getT('seo.keywords', ''))} onChange={(e) => setT('seo.keywords', e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Meta description"><Area rows={3} value={String(getT('seo.description', ''))} onChange={(e) => setT('seo.description', e.target.value)} /></Field>
          </div>
          <Field label="Canonical URL"><TextInput value={String(getT('seo.canonical', ''))} onChange={(e) => setT('seo.canonical', e.target.value)} /></Field>
          <SelectField label="Robots" value={String(getT('seo.robots', 'index,follow'))}
            options={[['index,follow', 'Index, follow'], ['noindex,follow', 'No index'], ['noindex,nofollow', 'No index, no follow']]}
            onChange={(v) => setT('seo.robots', v)} />
          <Field label="Author"><TextInput value={String(getT('seo.author', 'Aranyan T.'))} onChange={(e) => setT('seo.author', e.target.value)} /></Field>
          <Field label="Theme colour (browser chrome)"><TextInput value={String(getT('seo.themeColor', colourValue('bg')))} onChange={(e) => setT('seo.themeColor', e.target.value)} /></Field>
        </div>
      </Card>
      <Card title="Social preview (Open Graph / Twitter)">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="OG title"><TextInput value={String(getT('seo.ogTitle', ''))} onChange={(e) => setT('seo.ogTitle', e.target.value)} /></Field>
          <SelectField label="OG type" value={String(getT('seo.ogType', 'website'))}
            options={[['website', 'Website'], ['profile', 'Profile'], ['article', 'Article']]}
            onChange={(v) => setT('seo.ogType', v)} />
          <div className="sm:col-span-2">
            <Field label="OG description"><Area rows={2} value={String(getT('seo.ogDescription', ''))} onChange={(e) => setT('seo.ogDescription', e.target.value)} /></Field>
          </div>
          {urlField({
            label: 'OG image URL (graphic/logo, not a personal photo)', value: String(getT('seo.ogImageUrl', getT('seo.ogImage', ''))),
            accept: 'image/png,image/jpeg,image/webp,image/svg+xml', kind: 'image', folder: 'seo',
            pickTitle: 'Choose social preview image',
            onChange: (v) => setTMany([['seo.ogImage', v], ['seo.ogImageUrl', v]]),
          })}
          <SelectField label="Twitter card" value={String(getT('seo.twitterCard', 'summary_large_image'))}
            options={[['summary_large_image', 'Summary, large image'], ['summary', 'Summary']]}
            onChange={(v) => setT('seo.twitterCard', v)} />
        </div>
      </Card>
      <Card title="Favicon">
        {urlField({
          label: 'Favicon URL', value: String(getT('seo.faviconUrl', getT('seo.favicon', ''))),
          accept: 'image/png,image/svg+xml,image/x-icon,image/vnd.microsoft.icon', kind: 'image', folder: 'seo',
          pickTitle: 'Choose favicon',
          onChange: (v) => setTMany([['seo.favicon', v], ['seo.faviconUrl', v]]),
        })}
      </Card>
    </section>
  );

  const renderWebsite = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Website Settings</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Site-wide switches: navigation, footer, contact, social, motion, performance and accessibility.</p>
      </div>
      <Card title="General">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Site name"><TextInput value={String(getT('settings.siteName', 'Aranyan T.'))}
            onChange={(e) => { setTMany([['settings.siteName', e.target.value], ['settings.siteTitle', e.target.value]]); setC('nav.siteName', e.target.value); }} /></Field>
          <Field label="Tagline"><TextInput value={String(getT('settings.tagline', ''))} onChange={(e) => setT('settings.tagline', e.target.value)} /></Field>
          <Field label="Contact email"><TextInput value={String(getT('settings.contactEmail', content.hero.email))}
            onChange={(e) => { setT('settings.contactEmail', e.target.value); setHero({ email: e.target.value }); }} /></Field>
          <Field label="Footer text"><TextInput value={String(getT('settings.footerText', getC('footer.text', '')))}
            onChange={(e) => { setT('settings.footerText', e.target.value); setC('footer.text', e.target.value); }} /></Field>
          <Field label="GitHub URL"><TextInput value={String(getT('settings.social.github', content.hero.github))}
            onChange={(e) => { setT('settings.social.github', e.target.value); setC('social.github', e.target.value); setHero({ github: e.target.value }); }} /></Field>
          <Field label="LinkedIn URL"><TextInput value={String(getT('settings.social.linkedin', content.hero.linkedin))}
            onChange={(e) => { setT('settings.social.linkedin', e.target.value); setC('social.linkedin', e.target.value); setHero({ linkedin: e.target.value }); }} /></Field>
        </div>
      </Card>
      <Card title="Visibility">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <Toggle label="Show navigation" checked={Boolean(getT('settings.navEnabled', getT('settings.showNav', true)))} onChange={(v) => setTMany([['settings.showNav', v], ['settings.navEnabled', v]])} />
          <Toggle label="Show footer" checked={Boolean(getT('settings.showFooter', true))} onChange={(v) => setT('settings.showFooter', v)} />
          <Toggle label="Show contact form" checked={Boolean(getT('settings.showContactForm', true))} onChange={(v) => setT('settings.showContactForm', v)} />
          <Toggle label="Show social links" checked={Boolean(getT('settings.showSocial', true))} onChange={(v) => setT('settings.showSocial', v)} />
          <Toggle label="Show availability badge" checked={Boolean(getC('hero.availability.enabled', getC('availability.enabled', false)))}
            onChange={(v) => setCMany([['hero.availability.enabled', v], ['availability.enabled', v], ['availability.available', v]])} />
          <Toggle label="Show guestbook" checked={Boolean(getT('settings.guestbookEnabled', getT('settings.showGuestbook', true)))} onChange={(v) => setTMany([['settings.showGuestbook', v], ['settings.guestbookEnabled', v]])} />
          <Toggle label="Show shelf" checked={Boolean(getT('settings.showShelf', true))} onChange={(v) => setT('settings.showShelf', v)} />
        </div>
      </Card>
      <Card title="Motion, performance & accessibility">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <Toggle label="Respect reduced motion (recommended)" checked={Boolean(getT('settings.reducedMotion', true))}
            onChange={(v) => setT('settings.reducedMotion', v)} />
          <Toggle label="Force reduced motion for everyone" checked={Boolean(getT('settings.forceReducedMotion', false))}
            onChange={(v) => setTMany([['settings.forceReducedMotion', v], ...(v ? [['animationsEnabled', false] as [string, unknown]] : [])])} />
          <Toggle label="Performance mode (fewer effects)" checked={Boolean(getT('settings.performanceMode', false))}
            onChange={(v) => setTMany(v
              ? [['settings.performanceMode', true], ['particlesEnabled', false], ['shapesEnabled', false], ['blurIntensity', 0]]
              : [['settings.performanceMode', false]])} />
          <Toggle label="Lazy-load images" checked={Boolean(getT('settings.lazyLoadImages', true))}
            onChange={(v) => setT('settings.lazyLoadImages', v)} />
          <Toggle label="High-contrast focus rings" checked={Boolean(getT('settings.accessibility.focusRings', true))}
            onChange={(v) => setTMany([['settings.accessibility.focusRings', v], ['settings.accessibility.focusVisible', v]])} />
          <Toggle label="Larger tap targets" checked={Boolean(getT('settings.accessibility.largeTapTargets', false))}
            onChange={(v) => setTMany([['settings.accessibility.largeTapTargets', v], ['settings.accessibility.largeText', v]])} />
          <Toggle label="Underline links" checked={Boolean(getT('settings.accessibility.underlineLinks', false))}
            onChange={(v) => setT('settings.accessibility.underlineLinks', v)} />
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <SelectField label="Default colour scheme" value={String(getT('settings.colorScheme', 'dark'))}
            options={[['dark', 'Dark'], ['light', 'Light'], ['auto', 'Follow visitor system']]}
            onChange={(v) => setT('settings.colorScheme', v)} />
          <Field label="Language"><TextInput value={String(getT('settings.language', 'en'))} onChange={(e) => setT('settings.language', e.target.value)} /></Field>
        </div>
      </Card>
    </section>
  );

  const diffList = (limit = 60) => (
    diffs.length === 0
      ? <p className="text-sm" style={{ color: 'var(--muted)' }}>Draft matches the published site — nothing to publish.</p>
      : (
        <ul className="max-h-72 space-y-1 overflow-y-auto text-sm" style={{ color: 'var(--muted)' }}>
          {diffs.slice(0, limit).map((d) => <li key={d} className="break-all">• {d}</li>)}
          {diffs.length > limit && <li>…and {diffs.length - limit} more</li>}
        </ul>
      )
  );

  const renderPublish = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Preview & Publish</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          The live preview is on the right — switch device, draft/published and compare there, or use the controls below.
        </p>
      </div>
      <Card title="Status">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt style={{ color: 'var(--muted)' }}>Draft</dt><dd>{dirty ? 'Unsaved changes' : 'Saved'}{autosaveStatus === 'saving' ? ' · autosaving…' : ''}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Autosave</dt><dd>{autosaveEnabled ? 'On (2.5s after edits)' : 'Off'}{lastSavedAt ? ` · last saved ${fmtDate(lastSavedAt)}` : ''}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Draft updated (server)</dt><dd>{fmtDate(timestamps.draft)}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Last published</dt><dd>{fmtDate(timestamps.published)}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Content updated</dt><dd>{fmtDate(timestamps.content)}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Theme updated</dt><dd>{fmtDate(timestamps.theme)}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Changes vs published</dt><dd>{diffs.length}</dd></div>
          <div><dt style={{ color: 'var(--muted)' }}>Preview showing</dt><dd className="capitalize">{previewSource} · {previewMode}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <button onClick={() => void saveDraft(false)} disabled={busy || !dirty} title="Save draft (Ctrl+S)"
            className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-50"><Save size={15} /> Save draft</button>
          <button onClick={askPublish} disabled={busy} title="Publish (Ctrl+Shift+P)"
            className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm disabled:opacity-60"><Send size={15} /> Publish changes</button>
          <button onClick={() => setConfirm({
            title: 'Discard unsaved changes?', body: 'The draft in this editor returns to the last saved draft. Already-saved draft changes are kept.',
            label: 'Discard changes', action: cancelChanges,
          })} disabled={busy || !dirty} title="Reset editor to the last saved draft"
            className="btn-ghost px-4 py-2.5 text-sm font-medium disabled:opacity-50">Cancel changes</button>
          <button onClick={undo} disabled={undoStack.current.length === 0} title="Undo (Ctrl+Z)"
            className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-40"><Undo2 size={15} /> Undo</button>
          <button onClick={redo} disabled={redoStack.current.length === 0} title="Redo (Ctrl+Shift+Z)"
            className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-40"><Redo2 size={15} /> Redo</button>
          <button onClick={() => setConfirm({
            title: 'Restore previous published version?',
            body: 'Content, theme, projects, skills, experience and certificates revert to the snapshot taken before your last publish.',
            label: 'Restore previous', action: restorePrevious,
          })} disabled={busy} className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-60">
            <RotateCcw size={15} /> Restore previous
          </button>
        </div>
        <div className="mt-5">
          <Toggle label="Autosave draft while editing" checked={autosaveEnabled} onChange={setAutosaveEnabled} />
        </div>
        <p className="mt-4 text-sm" style={{ color: 'var(--muted)' }}>
          Keyboard shortcuts: <strong>Ctrl+S</strong> save draft · <strong>Ctrl+Shift+P</strong> publish ·
          <strong> Ctrl+Z</strong> undo · <strong>Ctrl+Shift+Z / Ctrl+Y</strong> redo.
          Entity changes (projects, skills…) save immediately; content/theme go live on Publish.
        </p>
      </Card>
      <Card title="Draft vs published — what will change" desc="Field paths that differ between your draft and the live site.">
        {diffList()}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-ghost px-4 py-2 text-sm font-medium" title="Show the published site in the preview"
            onClick={() => { setPreviewSource('published'); setPreviewOpen(true); }}>Preview published</button>
          <button className="btn-ghost px-4 py-2 text-sm font-medium" title="Show your draft in the preview"
            onClick={() => { setPreviewSource('draft'); setPreviewOpen(true); }}>Preview draft</button>
          <button className="btn-ghost px-4 py-2 text-sm font-medium" title="Toggle the compare diff in the preview panel"
            onClick={() => { setCompare((v) => !v); setPreviewOpen(true); }}>{compare ? 'Hide compare' : 'Compare in preview'}</button>
        </div>
      </Card>
    </section>
  );

  const renderVersions = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Version History</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          Every publish snapshots the previous version first. Restoring replaces content, theme and entities and goes live immediately.
        </p>
      </div>
      <Card title="Snapshots">
        {data.versions.length === 0
          ? <p className="text-sm" style={{ color: 'var(--muted)' }}>No versions yet — publish once and snapshots will appear here.</p>
          : (
            <ul className="space-y-3">
              {data.versions.map((v) => (
                <li key={v._id} className="flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                  <History size={16} aria-hidden style={{ color: 'var(--accent-2)' }} />
                  <span className="font-medium capitalize">{v.label}</span>
                  <span className="text-sm" style={{ color: 'var(--muted)' }}>{fmtDate(v.createdAt)}</span>
                  <button disabled={busy} title={`Restore version ${v.label}`}
                    onClick={() => setConfirm({
                      title: `Restore "${v.label}"?`,
                      body: `Content, theme and entities revert to the snapshot from ${fmtDate(v.createdAt)} and go live. Unsaved draft edits are lost.`,
                      label: 'Restore version', action: () => restoreVersion(v._id, v.label),
                    })}
                    className="btn-ghost ml-auto px-4 py-2 text-sm font-medium disabled:opacity-50">Restore</button>
                </li>
              ))}
            </ul>
          )}
        <button disabled={busy} className="btn-ghost mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          onClick={() => setConfirm({
            title: 'Restore previous published version?',
            body: 'Reverts to the snapshot taken before your last publish.',
            label: 'Restore previous', action: restorePrevious,
          })}>
          <RotateCcw size={15} /> Restore previous published
        </button>
      </Card>
    </section>
  );

  const renderInbox = () => {
    const visibleMessages = messages.filter((m) =>
      `${m.name} ${m.email} ${m.subject} ${m.message}`.toLowerCase().includes(inboxQuery.trim().toLowerCase()));
    return (
      <section>
        <h1 className="font-heading text-3xl font-bold">Contact inbox {unread > 0 && <span className="grad-text">({unread} unread)</span>}</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Refreshes automatically every 15 seconds.</p>
        <div className="mt-5 max-w-xl">
          <span className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} aria-hidden />
            <input className="input" style={{ paddingLeft: 36 }} placeholder="Search messages…" aria-label="Search messages"
              value={inboxQuery} onChange={(e) => setInboxQuery(e.target.value)} />
          </span>
        </div>
        <div className="mt-6 space-y-4">
          {visibleMessages.length === 0 && (
            <p className="card p-8 text-center" style={{ color: 'var(--muted)' }}>
              {messages.length === 0 ? 'No messages yet.' : 'No messages match your search.'}
            </p>
          )}
          {visibleMessages.map((m) => (
            <article key={m._id} className="card p-6" style={m.read ? undefined : { borderColor: 'var(--accent)' }}>
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0">
                  <h2 className="font-heading font-semibold">{m.subject || '(no subject)'}</h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                    {m.name} · <a className="hover:underline" style={{ color: 'var(--accent-2)' }} href={`mailto:${m.email}`}>{m.email}</a> · {fmtDate(m.createdAt)}
                  </p>
                </div>
                <div className="ml-auto flex gap-2">
                  <button className="btn-ghost px-3.5 py-2 text-[13px] font-medium" onClick={async () => {
                    try {
                      const r = await apiFetch<{ unread: number }>(`/api/admin/messages/${m._id}/read`, { method: 'PATCH', body: JSON.stringify({ read: !m.read }) });
                      setMessages(messages.map((x) => (x._id === m._id ? { ...x, read: !m.read } : x))); setUnread(r.unread);
                    } catch (err) { fail(err); }
                  }}>{m.read ? 'Mark unread' : 'Mark read'}</button>
                  <a className="btn-primary px-3.5 py-2 text-[13px]" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message'}`)}`}>Reply</a>
                  <button aria-label="Delete message" title="Delete message" className="btn-ghost px-3 py-2" onClick={() => setConfirm({
                    title: 'Delete this message?', body: `The message from ${m.name} will be permanently deleted.`, label: 'Delete',
                    action: async () => {
                      try {
                        const r = await apiFetch<{ unread: number }>(`/api/admin/messages/${m._id}`, { method: 'DELETE' });
                        setMessages(messages.filter((x) => x._id !== m._id)); setUnread(r.unread);
                        notify('Message deleted.');
                      } catch (err) { fail(err); }
                    },
                  })}><Trash2 size={15} /></button>
                </div>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm" style={{ color: 'var(--muted)' }}>{m.message}</p>
            </article>
          ))}
        </div>
      </section>
    );
  };

  const guestbookStatus = (g: GuestbookEntry): 'pending' | 'approved' | 'rejected' =>
    g.status === 'approved' || g.approved ? 'approved' : g.status === 'rejected' ? 'rejected' : 'pending';

  const renderGuestbook = () => {
    const counts = {
      all: guestbook.length,
      pending: guestbook.filter((g) => guestbookStatus(g) === 'pending').length,
      approved: guestbook.filter((g) => guestbookStatus(g) === 'approved').length,
      rejected: guestbook.filter((g) => guestbookStatus(g) === 'rejected').length,
    };
    const visibleEntries = guestbook.filter((g) => guestbookFilter === 'all' || guestbookStatus(g) === guestbookFilter);
    const moderate = async (g: GuestbookEntry, action: 'approve' | 'reject') => {
      const id = String(g._id || g.id || '');
      if (!id) return;
      setBusy(true);
      try {
        await moderateGuestbook(id, action);
        await loadExtras();
        notify(action === 'approve' ? 'Guestbook entry approved and visible.' : 'Guestbook entry rejected.');
      } catch (err) { fail(err); }
      setBusy(false);
    };
    return (
      <section>
        <h1 className="font-heading text-3xl font-bold">Guestbook {counts.pending > 0 && <span className="grad-text">({counts.pending} pending)</span>}</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>Moderate visitor guestbook entries. Only approved entries show on the public site.</p>
        {guestbookError && (
          <p role="alert" className="mt-5 rounded-2xl border px-5 py-4 text-sm" style={{ borderColor: '#f87171', color: '#fca5a5' }}>
            Guestbook endpoint unavailable yet ({guestbookError}). Entries will appear once /api/admin/guestbook is live.
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Guestbook filter">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
            <button key={f} role="tab" aria-selected={guestbookFilter === f} onClick={() => setGuestbookFilter(f)}
              className={guestbookFilter === f ? 'btn-primary px-4 py-2 text-sm capitalize' : 'btn-ghost px-4 py-2 text-sm font-medium capitalize'}>
              {f} ({counts[f]})
            </button>
          ))}
          <button className="btn-ghost ml-auto inline-flex items-center gap-2 px-4 py-2 text-sm font-medium" title="Refresh guestbook"
            onClick={() => void loadExtras()}><RefreshCw size={14} /> Refresh</button>
        </div>
        <div className="mt-6 space-y-4">
          {visibleEntries.length === 0 && (
            <p className="card p-8 text-center" style={{ color: 'var(--muted)' }}>
              {guestbook.length === 0 ? 'No guestbook entries yet.' : `No ${guestbookFilter} entries.`}
            </p>
          )}
          {visibleEntries.map((g) => {
            const status = guestbookStatus(g);
            const id = String(g._id || g.id || '');
            return (
              <article key={id} className="card p-6" style={status === 'pending' ? { borderColor: 'var(--accent)' } : undefined}>
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0">
                    <h2 className="font-heading font-semibold">{String(g.name || 'Anonymous')}</h2>
                    <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                      {g.email ? `${g.email} · ` : ''}{fmtDate(g.createdAt)} · <span className="capitalize">{status}</span>
                    </p>
                  </div>
                  <div className="ml-auto flex flex-wrap gap-2">
                    {status !== 'approved' && (
                      <button disabled={busy} className="btn-primary px-3.5 py-2 text-[13px] disabled:opacity-60"
                        onClick={() => void moderate(g, 'approve')}>Approve</button>
                    )}
                    {status !== 'rejected' && (
                      <button disabled={busy} className="btn-ghost px-3.5 py-2 text-[13px] font-medium disabled:opacity-60"
                        onClick={() => void moderate(g, 'reject')}>Reject</button>
                    )}
                    <button aria-label="Delete guestbook entry" title="Delete entry" className="btn-ghost px-3 py-2"
                      onClick={() => setConfirm({
                        title: 'Delete this guestbook entry?',
                        body: `The entry from ${String(g.name || 'Anonymous')} will be permanently deleted.`,
                        label: 'Delete',
                        action: async () => {
                          try { await deleteGuestbookEntry(id); await loadExtras(); notify('Guestbook entry deleted.'); }
                          catch (err) { fail(err); }
                        },
                      })}><Trash2 size={15} /></button>
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-line text-sm" style={{ color: 'var(--muted)' }}>{String(g.message || '')}</p>
              </article>
            );
          })}
        </div>
      </section>
    );
  };

  const renderSettings = () => (
    <section className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Settings</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
          Signed in as {email}. Account security lives here — it is never editable from the public site.
        </p>
      </div>
      <ChangePasswordPanel onSuccess={notify} onError={(m) => fail(new Error(m))} />
      <Card title="Editor preferences">
        <div className="space-y-4">
          <Toggle label="Autosave draft while editing" checked={autosaveEnabled} onChange={setAutosaveEnabled} />
          <Toggle label="Show live preview panel" checked={previewOpen} onChange={setPreviewOpen} />
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            Keyboard shortcuts: <strong>Ctrl+S</strong> save draft · <strong>Ctrl+Shift+P</strong> publish ·
            <strong> Ctrl+Z</strong> undo · <strong>Ctrl+Shift+Z / Ctrl+Y</strong> redo.
            Click an element in the preview to open its editor.
          </p>
        </div>
      </Card>
      <Card title="Session">
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Admin ID: {email}. There is no public registration; only this account can sign in.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/" className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium"><Eye size={15} /> View public site</Link>
          <button onClick={logout} className="btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium"><LogOut size={15} /> Log out</button>
        </div>
      </Card>
    </section>
  );

  const renderModule = (): ReactNode => {
    switch (module) {
      case 'dashboard': return renderDashboard();
      case 'pages': return renderPages();
      case 'sections': return renderSections();
      case 'appearance': return renderAppearance();
      case 'photo': return renderPhoto();
      case 'colours': return renderColours();
      case 'typography': return renderTypography();
      case 'animation': return renderAnimation();
      case 'threed': return renderThreeD();
      case 'templates': return <TemplateLibrary theme={theme as AnyObj} setTheme={(patch) => setTMany(Object.entries(patch))} notify={notify} openPicker={openPicker} />;
      case 'customize': return renderCustomize();
      case 'graphs': return renderGraphs();
      case 'sound': return renderSound();
      case 'cursor': return renderCursor();
      case 'projects': return renderProjects();
      case 'skills': return renderSkills();
      case 'experience': return renderExperience();
      case 'certificates': return renderCertificates();
      case 'education': return renderEducation();
      case 'events': return renderEvents();
      case 'shelf': return renderShelf();
      case 'files': return renderFiles();
      case 'seo': return renderSeo();
      case 'website': return renderWebsite();
      case 'publish': return renderPublish();
      case 'versions': return renderVersions();
      case 'inbox': return renderInbox();
      case 'guestbook': return renderGuestbook();
      case 'settings': return renderSettings();
      default: return renderDashboard();
    }
  };

  const pendingGuestbookCount = guestbook.filter((g) => guestbookStatus(g) === 'pending').length;
  const sidebarGroups = MODULE_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((i) => i.label.toLowerCase().includes(moduleSearch.trim().toLowerCase())),
  })).filter((g) => g.items.length > 0);
  const previewInnerWidth = previewMode === 'mobile' ? 390 : previewMode === 'tablet' ? 768 : undefined;

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* ---------- left sidebar ---------- */}
      <aside className="shrink-0 border-b p-4 lg:flex lg:h-full lg:w-60 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r"
        style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}>
        <p className="font-heading text-lg font-semibold">
          Aranyan <span className="italic" style={{ color: 'var(--sand, var(--accent-3))' }}>T.</span>{' '}
          <span className="text-xs italic" style={{ color: 'var(--muted)' }}>admin studio</span>
        </p>
        <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--muted)' }}>{email}</p>
        <span className="relative mt-4 block">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} aria-hidden />
          <input className="input" style={{ paddingLeft: 34 }} placeholder="Search modules…" aria-label="Search modules"
            value={moduleSearch} onChange={(e) => setModuleSearch(e.target.value)} />
        </span>
        <nav className="mt-4 flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="Admin modules">
          {sidebarGroups.map((group) => (
            <div key={group.group} className="contents lg:block">
              <p className="mb-1 mt-4 hidden px-3 text-[11px] font-bold uppercase tracking-widest lg:block" style={{ color: 'var(--muted)' }}>
                {group.group}
              </p>
              {group.items.map((item) => (
                <button key={item.id} onClick={() => setModule(item.id)} aria-current={module === item.id}
                  title={item.label}
                  className="flex shrink-0 items-center gap-2 px-3 py-2 text-left text-sm font-medium transition lg:w-full"
                  style={module === item.id
                    ? { background: 'var(--accent)', color: '#FFFFFF', borderRadius: 10 }
                    : { color: 'var(--muted)', borderRadius: 10 }}>
                  <span className="truncate">{item.label}</span>
                  {item.id === 'inbox' && unread > 0 && (
                    <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">{unread}</span>
                  )}
                  {item.id === 'guestbook' && pendingGuestbookCount > 0 && (
                    <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">{pendingGuestbookCount}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
          {sidebarGroups.length === 0 && (
            <p className="px-3 py-2 text-sm" style={{ color: 'var(--muted)' }}>No modules match “{moduleSearch}”.</p>
          )}
        </nav>
        <div className="mt-5 space-y-2 border-t pt-4 lg:mt-auto" style={{ borderColor: 'var(--border)' }}>
          <p className="flex items-center gap-2 text-xs" role="status" style={{ color: dirty ? '#fbbf24' : 'var(--accent-2)' }}>
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dirty ? '#fbbf24' : 'var(--accent-2)' }} aria-hidden />
            {autosaveStatus === 'saving' ? 'Autosaving draft…'
              : dirty ? 'Unsaved draft changes'
              : `Draft saved${lastSavedAt ? ` ${new Date(lastSavedAt).toLocaleTimeString()}` : ''}`}
          </p>
          <div className="flex gap-2">
            <button onClick={undo} disabled={undoStack.current.length === 0} title="Undo (Ctrl+Z)"
              className="btn-ghost flex flex-1 items-center justify-center gap-1.5 px-2 py-2 text-[13px] font-medium disabled:opacity-40"><Undo2 size={14} /> Undo</button>
            <button onClick={redo} disabled={redoStack.current.length === 0} title="Redo (Ctrl+Shift+Z)"
              className="btn-ghost flex flex-1 items-center justify-center gap-1.5 px-2 py-2 text-[13px] font-medium disabled:opacity-40"><Redo2 size={14} /> Redo</button>
          </div>
          <button onClick={() => void saveDraft(false)} disabled={busy || !dirty} title="Save draft (Ctrl+S)"
            className="btn-ghost flex w-full items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium disabled:opacity-50"><Save size={15} /> Save draft</button>
          <button onClick={askPublish} disabled={busy} title="Publish (Ctrl+Shift+P)"
            className="btn-primary flex w-full items-center justify-center gap-2 px-3 py-2.5 text-sm disabled:opacity-60"><Send size={15} /> Publish</button>
          <div className="flex gap-2">
            <Link to="/" title="View public site" className="btn-ghost flex flex-1 items-center justify-center gap-1.5 px-2 py-2 text-[13px] font-medium"><Eye size={14} /> Site</Link>
            <button onClick={() => setPreviewOpen((v) => !v)} title={previewOpen ? 'Hide live preview' : 'Show live preview'}
              className="btn-ghost flex flex-1 items-center justify-center gap-1.5 px-2 py-2 text-[13px] font-medium">
              {previewOpen ? <EyeOff size={14} /> : <Eye size={14} />} Preview
            </button>
            <button onClick={logout} title="Log out" className="btn-ghost flex flex-1 items-center justify-center gap-1.5 px-2 py-2 text-[13px] font-medium"><LogOut size={14} /> Out</button>
          </div>
          <p className="pt-1 text-[11px] leading-relaxed" style={{ color: 'var(--muted)' }}>
            Ctrl+S save · Ctrl+Shift+P publish · Ctrl+Z undo
          </p>
        </div>
      </aside>

      {/* ---------- central workspace ---------- */}
      <main className="min-w-0 flex-1 p-5 sm:p-7 lg:h-full lg:overflow-y-auto">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <span className="tag">Admin Studio / {MODULE_LABEL[module]}</span>
          {selectedElement && <span className="tag">selected: {selectedElement}</span>}
          <span className="ml-auto flex items-center gap-2 text-xs" role="status" style={{ color: dirty ? '#fbbf24' : 'var(--accent-2)' }}>
            <span className="h-2 w-2 rounded-full" style={{ background: dirty ? '#fbbf24' : 'var(--accent-2)' }} aria-hidden />
            {dirty ? 'Unsaved changes' : 'Saved'} · {diffs.length} vs published
          </span>
        </div>
        {renderModule()}
      </main>

      {/* ---------- right live preview ---------- */}
      {previewOpen && (
        <>
          <div role="separator" aria-label="Resize preview panel" title="Drag to resize preview"
            onMouseDown={startPreviewDrag}
            className="hidden w-1.5 shrink-0 cursor-col-resize lg:block"
            style={{ background: 'var(--border)' }} />
          <aside className="flex shrink-0 flex-col border-t lg:h-full lg:border-l lg:border-t-0"
            style={{ borderColor: 'var(--border)', background: 'var(--bg-2)', width: previewWidth, maxWidth: '100%' }}
            aria-label="Live preview">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
              <span className="font-heading font-semibold">Live preview</span>
              <span className="tag">{previewSource}{dirty && previewSource === 'draft' ? ' · unsaved' : ''}</span>
              <span className="ml-auto flex gap-1.5">
                <button title="Desktop preview" aria-pressed={previewMode === 'desktop'} onClick={() => setPreviewMode('desktop')}
                  className={previewMode === 'desktop' ? 'btn-primary p-2' : 'btn-ghost p-2'}><Monitor size={15} /></button>
                <button title="Tablet preview (768px)" aria-pressed={previewMode === 'tablet'} onClick={() => setPreviewMode('tablet')}
                  className={previewMode === 'tablet' ? 'btn-primary p-2' : 'btn-ghost p-2'}><Tablet size={15} /></button>
                <button title="Mobile preview (390px)" aria-pressed={previewMode === 'mobile'} onClick={() => setPreviewMode('mobile')}
                  className={previewMode === 'mobile' ? 'btn-primary p-2' : 'btn-ghost p-2'}><Smartphone size={15} /></button>
                <button title="Refresh preview" className="btn-ghost p-2"
                  onClick={() => { setPreviewKey((n) => n + 1); notify('Preview refreshed.'); }}><RefreshCw size={15} /></button>
                <button title="Hide preview" className="btn-ghost p-2" onClick={() => setPreviewOpen(false)}><X size={15} /></button>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 text-[13px]" style={{ borderColor: 'var(--border)' }}>
              <span className="flex overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }} role="group" aria-label="Preview source">
                <button aria-pressed={previewSource === 'draft'} onClick={() => setPreviewSource('draft')}
                  className="px-3 py-1.5 font-medium"
                  style={previewSource === 'draft' ? { background: 'var(--accent)', color: '#fff' } : { color: 'var(--muted)' }}>Draft</button>
                <button aria-pressed={previewSource === 'published'} onClick={() => setPreviewSource('published')}
                  className="px-3 py-1.5 font-medium"
                  style={previewSource === 'published' ? { background: 'var(--accent)', color: '#fff' } : { color: 'var(--muted)' }}>Published</button>
              </span>
              <button aria-pressed={compare} onClick={() => setCompare((v) => !v)} title="Compare draft vs published"
                className={compare ? 'btn-primary px-3 py-1.5 text-[13px]' : 'btn-ghost px-3 py-1.5 text-[13px] font-medium'}>
                Compare ({diffs.length})
              </button>
              <label className="ml-auto flex items-center gap-2" style={{ color: 'var(--muted)' }}>
                Width
                <select className="input" style={{ width: 96, padding: '4px 8px' }} aria-label="Preview panel width" title="Preview panel width"
                  value={String(previewWidth)} onChange={(e) => setPreviewWidth(Number(e.target.value))}>
                  {[420, 560, 720, 900].map((w) => <option key={w} value={w}>{w}px</option>)}
                  {![420, 560, 720, 900].includes(previewWidth) && <option value={previewWidth}>{previewWidth}px</option>}
                </select>
              </label>
            </div>
            {compare && (
              <div className="max-h-52 overflow-y-auto border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
                <p className="mb-2 text-[13px] font-semibold">Draft vs published — {diffs.length} difference{diffs.length === 1 ? '' : 's'}</p>
                {diffList(40)}
              </div>
            )}
            <p className="border-b px-4 py-2 text-xs" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
              Click a headline or section in the preview to open its editor.
            </p>
            <div className="min-h-[60vh] flex-1 overflow-auto lg:min-h-0">
              <div
                key={previewKey}
                onClickCapture={onPreviewClick}
                className="mx-auto transition-all"
                style={{
                  width: previewInnerWidth ? previewInnerWidth : '100%',
                  minWidth: previewMode === 'desktop' ? 320 : undefined,
                  maxWidth: previewMode === 'desktop' ? previewWidth : undefined,
                  ...themeVars(previewTheme),
                }}>
                <PreviewSiteView
                  site={previewSite}
                  preview
                  onSelectElement={(el: unknown) => normaliseSelection(el, 'element')}
                  onSelectSection={(sec: unknown) => normaliseSelection(sec, 'section')}
                />
              </div>
            </div>
          </aside>
        </>
      )}

      {/* ---------- file picker modal ---------- */}
      {picker && (
        <FilePickerModal
          title={picker.title}
          files={files}
          loading={filesLoading}
          initialKind={picker.kind}
          onClose={() => setPicker(null)}
          onPick={(file) => {
            pickerCb.current?.(fileUrl(file), file);
            setPicker(null);
          }}
          onUpload={async (file) => {
            if (file.size > 4 * 1024 * 1024) { fail(new Error('File is too large — the maximum upload size is 4 MB.')); return; }
            try {
              const { url, file: record } = await uploadFileRecord(file, uploadFolder.trim());
              await loadFiles();
              pickerCb.current?.(url, record || { url, name: file.name });
              setPicker(null);
              notify(`Uploaded and selected "${file.name}".`);
            } catch (err) { fail(err); }
          }}
        />
      )}

      {/* ---------- confirm dialog ---------- */}
      {confirm && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/70 px-5" role="dialog" aria-modal="true" aria-label={confirm.title}>
          <div className="card w-full max-w-md p-8" style={{ background: 'var(--bg-2)' }}>
            <h2 className="font-heading text-xl font-bold">{confirm.title}</h2>
            <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>{confirm.body}</p>
            <div className="mt-7 flex gap-3">
              <button disabled={busy} className="btn-primary flex-1 px-5 py-3 text-sm disabled:opacity-60"
                onClick={async () => { const action = confirm.action; setConfirm(null); await action(); }}>
                {confirm.label}
              </button>
              <button onClick={() => setConfirm(null)} className="btn-ghost flex-1 px-5 py-3 text-sm font-medium">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- toasts ---------- */}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-80 max-w-[calc(100vw-40px)] flex-col gap-2" aria-live="polite">
        {toasts.map((toast) => (
          <p key={toast.id} role="status"
            className="pointer-events-auto flex items-start gap-2 rounded-2xl border px-4 py-3 text-sm shadow-lg"
            style={{
              background: 'var(--bg-2)',
              borderColor: toast.kind === 'ok' ? 'var(--accent-2)' : '#f87171',
              color: toast.kind === 'ok' ? 'var(--text)' : '#fca5a5',
            }}>
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" style={{ color: toast.kind === 'ok' ? 'var(--accent-2)' : '#f87171' }} />
            <span className="min-w-0 flex-1">{toast.text}</span>
            <button aria-label="Dismiss notification" className="shrink-0"
              onClick={() => setToasts((t) => t.filter((x) => x.id !== toast.id))}><X size={14} /></button>
          </p>
        ))}
      </div>
    </div>
  );
}
