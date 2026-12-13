import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import type { Theme } from '../lib/types';

/* ------------------------------------------------------------------ */
/* Paper & Ink — light editorial palette (designVersion 7 defaults).   */
/* Cream paper, ink text, vermilion / mustard / deep-teal accents,     */
/* warm-white cards, dark ink sections for contrast. All pairs below   */
/* meet WCAG AA for normal text on their intended background.          */
/* ------------------------------------------------------------------ */
export const PAPER = {
  bg: '#F4EFE6', bgSecondary: '#EDE4D3', card: '#FFFBF2',
  text: '#1A1D21', muted: '#4E4A42', border: '#D8CDB8',
  accent: '#B93A1E', accent2: '#8A6414', accent3: '#0F5C5C',
  gradientFrom: '#B93A1E', gradientTo: '#0F5C5C',
  buttonBg: '#1A1D21', buttonText: '#F4EFE6', hover: '#B93A1E',
  shadow: 'rgba(26,29,33,0.28)',
} as const;

/** Dark ink section tokens (skills / contact) — cream text on ink. */
export const INK_SECTION = {
  bg: '#1A1D21', bgSecondary: '#22262C', card: '#23272E',
  text: '#F4EFE6', muted: '#D8D0BE', border: '#3A3F47',
  accent: '#FF9A76', accent2: '#E9C46A', accent3: '#7FC8BC',
  buttonBg: '#B93A1E', buttonText: '#FFF7EA', hover: '#0F5C5C',
} as const;

export type AnyRecord = Record<string, any>;
export type SelectHandler = (id: string) => void;
export interface EditContext {
  editable: boolean;
  onSelectElement?: SelectHandler;
  onSelectSection?: SelectHandler;
}

export const asRecord = (v: unknown): AnyRecord =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as AnyRecord) : {};
/** Defensive access to new nested theme fields (old + new themes both work). */
export const themeAny = (theme: Theme): AnyRecord => theme as unknown as AnyRecord;
const num = (v: unknown, fallback: number): number => {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? n : fallback;
};
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' && v.trim() ? v : fallback);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Parse #rgb/#rrggbb/rgb()/rgba() to [r,g,b] 0-255, or null. */
export function parseColor(value: unknown): [number, number, number] | null {
  if (typeof value !== 'string') return null;
  const s = value.trim().toLowerCase();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const rgb = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}
export function isDarkColor(value: unknown): boolean {
  const c = parseColor(value);
  if (!c) return false;
  const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18;
}
/** Hue in degrees (0-360) + saturation 0-1, for purple-family detection. */
function hueSat(value: unknown): { hue: number; sat: number } | null {
  const c = parseColor(value);
  if (!c) return null;
  const [r, g, b] = c.map((v) => v / 255);
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const d = max - min;
  if (d === 0) return { hue: 0, sat: 0 };
  let hue = 0;
  if (max === r) hue = ((g - b) / d) % 6;
  else if (max === g) hue = (b - r) / d + 2;
  else hue = (r - g) / d + 4;
  hue *= 60; if (hue < 0) hue += 360;
  return { hue, sat: max === 0 ? 0 : d / max };
}
const isPurpleFamily = (value: unknown): boolean => {
  const hs = hueSat(value);
  return !!hs && hs.hue >= 238 && hs.hue <= 325 && hs.sat >= 0.18;
};

/**
 * Known pre-v7 preset palettes still sitting in the DB (violet/lavender
 * family first, plus the other retired dark presets). Exact signatures are
 * mapped to Paper & Ink client-side as belt-and-braces — the server
 * migration is primary, but a stale DB theme must never repaint the site
 * purple. A deliberate v7 custom palette (not an exact old signature) is
 * respected.
 */
const OLD_PRESET_SIGNATURES: Array<[string, string]> = [
  ['#0b0714', '#a78bfa'], // Violet Mono
  ['#090b10', '#8b5cf6'], // Midnight Neon / V3 electric violet
  ['#081114', '#2dd4bf'], // Vibrant Coastal Dusk (periwinkle accent2)
  ['#050a12', '#22d3ee'], // Cyan Abyss
  ['#101613', '#e08a63'], // Editorial Clay & Sage (v6 default)
  ['#0b0d10', '#c7cbd1'], // Charcoal Cinematic
  ['#0f1416', '#6fa8a0'], // Coastal Dusk legacy
];
const OLD_PURPLE_MARKERS = new Set(['#a78bfa', '#8b5cf6', '#7c3aed', '#c4b5fd', '#e879f9', '#818cf8', '#8b9dff']);
const norm = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : '');

/** True when the stored theme is a retired palette that must become Paper & Ink. */
export function isLegacyPalette(theme: Theme): boolean {
  const t = themeAny(theme);
  const version = num(t.designVersion, 0);
  const bg = norm(t.bg); const accent = norm(t.accent);
  if (OLD_PRESET_SIGNATURES.some(([b, a]) => b === bg && a === accent)) return true;
  if (version >= 7) return false; // deliberate new palette — respect it
  // Pre-v7: any purple/lavender family colour, or a dark retired background.
  const purple = [t.bg, t.bgSecondary, t.card, t.accent, t.accent2, t.gradientFrom, t.gradientTo]
    .some((c) => OLD_PURPLE_MARKERS.has(norm(c)) || isPurpleFamily(c));
  if (purple) return true;
  return isDarkColor(t.bg);
}

/** Map an individual retired colour (e.g. in section overrides) to Paper & Ink. */
const OLD_COLOR_MAP: Record<string, string> = {
  '#a78bfa': PAPER.accent, '#8b5cf6': PAPER.accent, '#7c3aed': PAPER.accent,
  '#c4b5fd': PAPER.bgSecondary, '#e879f9': PAPER.accent2, '#818cf8': PAPER.accent3,
  '#8b9dff': PAPER.accent3, '#22d3ee': PAPER.accent3, '#2dd4bf': PAPER.accent3,
  '#0b0714': PAPER.bg, '#140d24': PAPER.bgSecondary, '#1b1230': PAPER.card,
  '#090b10': PAPER.bg, '#111622': PAPER.bgSecondary, '#191f2d': PAPER.card,
};
export const mapLegacyColor = (value: unknown): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return OLD_COLOR_MAP[norm(value)] || value;
};

export function themeVars(theme: Theme): CSSProperties {
  const t = themeAny(theme);
  const legacy = isLegacyPalette(theme);
  const core = legacy
    ? { ...PAPER }
    : {
        bg: str(t.bg, PAPER.bg), bgSecondary: str(t.bgSecondary, PAPER.bgSecondary),
        card: str(t.card, PAPER.card), text: str(t.text, PAPER.text),
        muted: str(t.muted, PAPER.muted), border: str(t.border, PAPER.border),
        accent: str(t.accent, PAPER.accent), accent2: str(t.accent2, PAPER.accent2),
        accent3: str(t.accent3, PAPER.accent3),
        gradientFrom: str(t.gradientFrom, PAPER.gradientFrom),
        gradientTo: str(t.gradientTo, PAPER.gradientTo),
      };
  const cursor = asRecord(t.cursor);
  const threeD = asRecord(t.threeD);
  const layout = asRecord(t.layout);
  const buttonBg = legacy ? PAPER.buttonBg : str(t.buttonBg, str(layout.buttonBg, core.text));
  const buttonText = legacy ? PAPER.buttonText : str(t.buttonText, str(layout.buttonText, core.bg));
  const hover = legacy ? PAPER.hover : str(t.hoverColor, str(t.hover, core.accent));
  const shadowColor = str(t.shadowColor, PAPER.shadow);
  const headingFont = str(t.headingFont, "'Space Grotesk', 'Inter', system-ui, sans-serif");
  const bodyFont = str(t.fontFamily, "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif");
  const align = str(t.textAlign, str(layout.alignment, str(layout.textAlign, '')));
  const layoutWidth = num(layout.width, num(layout.containerWidth, num(t.containerWidth, 1200)));
  const gradientAngle = num(t.gradientAngle, 92);
  const gradient = str(t.backgroundGradient,
    `linear-gradient(${gradientAngle}deg, ${core.gradientFrom}, ${core.gradientTo})`);
  return {
    '--bg': core.bg, '--bg-2': core.bgSecondary, '--section-bg': str(t.sectionBg, core.bgSecondary),
    '--accent': core.accent, '--accent-2': core.accent2, '--accent-3': core.accent3,
    '--text': core.text, '--muted': core.muted, '--card': core.card, '--border': core.border,
    '--ink': PAPER.text, '--paper': PAPER.bg, '--vermilion': PAPER.accent,
    '--mustard': PAPER.accent2, '--teal': PAPER.accent3,
    '--gradient-from': core.gradientFrom, '--gradient-to': core.gradientTo,
    '--gradient-angle': `${gradientAngle}deg`, '--site-gradient': gradient,
    '--button-bg': buttonBg, '--button-text': buttonText, '--hover-color': hover,
    '--shadow-color': shadowColor,
    '--radius': `${num(t.cardRadius, 16)}px`,
    '--section-spacing': `${num(layout.sectionSpacing, num(t.sectionSpacing, 112))}px`,
    '--container': `${num(t.containerWidth, 1200)}px`, '--layout-width': `${layoutWidth}px`,
    '--layout-padding-x': `${num(layout.paddingX, num(layout.padding, 0))}px`,
    '--layout-margin-y': `${num(layout.marginY, num(layout.margin, 0))}px`,
    '--layout-gap': `${num(layout.gap, num(layout.gridGap, 24))}px`,
    '--layout-margin-inline': align === 'left' ? '0 auto' : align === 'right' ? 'auto 0' : 'auto',
    '--heading-font': headingFont, '--display-font': str(t.displayFont, headingFont),
    '--nav-font': str(t.navFont, bodyFont), '--button-font': str(t.buttonFont, bodyFont),
    '--glass-opacity': String(num(t.glassOpacity, 0.96)), '--blur': `${num(t.blurIntensity, 8)}px`,
    '--heading-weight': String(num(t.headingFontWeight, 600)),
    '--shadow': String(num(t.shadowIntensity, 0.35)), '--glow': String(num(t.glowIntensity, 0.04)),
    '--transition-speed': `${num(t.transitionSpeed, 350)}ms`,
    '--heading-size': `${num(t.headingSize, 52)}px`,
    '--heading-size-tablet': `${num(t.tabletHeadingSize, num(t.headingSize, 52) * 0.82)}px`,
    '--heading-size-mobile': `${num(t.mobileHeadingSize, num(t.headingSize, 52) * 0.64)}px`,
    '--hero-size': `${num(t.heroSize, 125)}px`,
    '--hero-size-tablet': `${num(t.tabletHeroSize, num(t.heroSize, 125) * 0.72)}px`,
    '--hero-size-mobile': `${num(t.mobileHeroSize, num(t.heroSize, 125) * 0.52)}px`,
    '--btn-radius': `${num(t.buttonRadius, 10)}px`, '--border-width': `${num(t.borderWidth, 1)}px`,
    '--text-align': ['left', 'center', 'right', 'justify'].includes(align) ? align : 'left',
    '--text-transform': str(t.textTransform, 'none'),
    '--text-decoration': str(t.textDecoration, 'none'),
    '--text-opacity': String(clamp(num(t.textOpacity, 1), 0.3, 1)),
    '--anim-delay': `${num(t.animationDelay, 0)}s`,
    '--anim-distance': `${num(t.animationDistance, 26)}px`,
    '--anim-stagger': `${num(t.animationStagger, num(t.stagger, 0.08))}s`,
    '--anim-intensity': String(clamp(num(t.animationIntensity, num(t.intensity, 1)), 0, 2)),
    '--cursor-color': str(cursor.color, core.accent),
    '--cursor-outline': str(cursor.outline, str(cursor.outlineColor, core.accent3)),
    '--tilt-perspective': `${num(threeD.perspective, 1100)}px`,
    '--tilt-depth': `${num(threeD.depth, 0)}px`,
    '--tilt-duration': `${num(threeD.duration, 450)}ms`,
    fontFamily: bodyFont, fontSize: `${num(t.baseFontSize, 16)}px`,
    fontWeight: num(t.fontWeight, 400), lineHeight: num(t.lineHeight, 1.65),
    letterSpacing: `${num(t.letterSpacing, 0)}px`,
    background: core.bg, color: core.text,
  } as CSSProperties;
}

/** Resolve a palette reference (name/id string or inline object) to colour tokens. */
function resolvePalette(theme: Theme, ref: unknown): AnyRecord {
  if (!ref) return {};
  if (typeof ref === 'object') {
    const r = asRecord(ref);
    return { ...asRecord(r.colors), ...r };
  }
  const palettes = themeAny(theme).palettes;
  if (Array.isArray(palettes)) {
    const found = palettes.find((p) => asRecord(p).id === ref || asRecord(p).name === ref);
    if (found) return { ...asRecord(asRecord(found).colors), ...asRecord(found) };
  } else if (palettes && typeof palettes === 'object') {
    const found = asRecord(palettes)[ref as string];
    if (found) return { ...asRecord(asRecord(found).colors), ...asRecord(found) };
  }
  if (ref === 'paper' || ref === 'paper-ink' || ref === 'light') return { ...PAPER };
  if (ref === 'ink' || ref === 'dark') return { ...INK_SECTION };
  return {};
}

/**
 * Per-section style: dark-ink default for contrast sections, overridden by
 * theme.sectionPalettes[id] / theme.sectionColors[id] (bg/text/accent/…)
 * and theme.layout.sections[id] (padding/margin/width/alignment).
 * Retired purple values inside overrides are mapped to Paper & Ink too.
 */
export function sectionStyle(theme: Theme, id: string, opts?: { dark?: boolean }): CSSProperties {
  const t = themeAny(theme);
  const palette = resolvePalette(theme, asRecord(t.sectionPalettes)[id]);
  const colors = asRecord(asRecord(t.sectionColors)[id]);
  const merged: AnyRecord = { ...palette, ...colors };
  const layoutSec = { ...asRecord(asRecord(t.layout).sections)[id], ...asRecord(asRecord(t.layout)[id]) };
  const style: AnyRecord = {};
  if (opts?.dark && !merged.bg && !merged.background && !merged.sectionBg) {
    Object.assign(style, {
      background: INK_SECTION.bg, color: INK_SECTION.text,
      '--bg': INK_SECTION.bg, '--bg-2': INK_SECTION.bgSecondary, '--section-bg': INK_SECTION.bg,
      '--card': INK_SECTION.card, '--text': INK_SECTION.text, '--muted': INK_SECTION.muted,
      '--border': INK_SECTION.border, '--accent': INK_SECTION.accent,
      '--accent-2': INK_SECTION.accent2, '--accent-3': INK_SECTION.accent3,
      // A paper-theme ink button would vanish on ink — use vermilion there.
      '--button-bg': isDarkColor(str(t.buttonBg, '')) || !str(t.buttonBg, '') ? INK_SECTION.buttonBg : str(t.buttonBg, INK_SECTION.buttonBg),
      '--button-text': isDarkColor(str(t.buttonBg, '')) || !str(t.buttonBg, '') ? INK_SECTION.buttonText : str(t.buttonText, INK_SECTION.buttonText),
      '--hover-color': str(t.hoverColor, '') && norm(t.hoverColor) !== INK_SECTION.bg.toLowerCase() ? str(t.hoverColor, INK_SECTION.hover) : INK_SECTION.hover,
    });
  }
  const set = (cssVar: string, ...keys: string[]) => {
    for (const k of keys) {
      const v = mapLegacyColor(merged[k]);
      if (v) { style[cssVar] = v; return v; }
    }
    return undefined;
  };
  const rawBg = merged.sectionBg || merged.bg || merged.background;
  const bg = set('--section-bg', 'sectionBg', 'bg', 'background');
  if (bg) { style.background = bg; style['--bg'] = bg; }
  // If a retired dark/purple bg was mapped to paper, its near-white text
  // must become ink too — otherwise it is invisible on cream.
  const bgWasMapped = !!rawBg && norm(rawBg) !== norm(bg);
  let text = set('--text', 'text', 'color', 'foreground');
  if (bgWasMapped && text && !isDarkColor(text)) {
    text = PAPER.text; style['--text'] = text;
  }
  if (text) style.color = text;
  if (bgWasMapped) {
    const muted = mapLegacyColor(merged.muted);
    if (muted && !isDarkColor(muted)) style['--muted'] = PAPER.muted;
  }
  set('--bg-2', 'bgSecondary', 'secondaryBg');
  if (!style['--muted']) set('--muted', 'muted');
  set('--card', 'card'); set('--border', 'border');
  set('--accent', 'accent'); set('--accent-2', 'accent2'); set('--accent-3', 'accent3');
  set('--button-bg', 'buttonBg'); set('--button-text', 'buttonText');
  set('--hover-color', 'hoverColor', 'hover'); set('--shadow-color', 'shadowColor');
  set('--gradient-from', 'gradientFrom'); set('--gradient-to', 'gradientTo');
  if (merged.gradient) style.background = String(merged.gradient);
  // Layout overrides for this section.
  if (layoutSec.padding != null) style.paddingBlock = typeof layoutSec.padding === 'number' ? `${layoutSec.padding}px` : layoutSec.padding;
  if (layoutSec.paddingX != null) style.paddingInline = typeof layoutSec.paddingX === 'number' ? `${layoutSec.paddingX}px` : layoutSec.paddingX;
  if (layoutSec.margin != null) style.marginBlock = typeof layoutSec.margin === 'number' ? `${layoutSec.margin}px` : layoutSec.margin;
  if (layoutSec.maxWidth != null) style['--layout-width'] = typeof layoutSec.maxWidth === 'number' ? `${layoutSec.maxWidth}px` : layoutSec.maxWidth;
  if (layoutSec.width != null) style['--layout-width'] = typeof layoutSec.width === 'number' ? `${layoutSec.width}px` : layoutSec.width;
  const align = str(layoutSec.alignment, str(layoutSec.textAlign, str(merged.textAlign, '')));
  if (align) { style.textAlign = align; style['--text-align'] = align; }
  return style as CSSProperties;
}

/** Client-side visibility: unpublished / hidden items never render publicly. */
export const isVisibleItem = (item: unknown): boolean => {
  const r = asRecord(item);
  return r.published !== false && r.visible !== false && r.enabled !== false && r.hidden !== true;
};

/** Single gate for every decorative effect: admin toggle + OS reduced-motion. */
export function useMotionEnabled(theme: Theme): boolean {
  const reduce = useReducedMotion();
  return theme.animationsEnabled && !reduce;
}

/** Duration scaled by the admin speed setting (higher speed = shorter). */
export function scaledDuration(theme: Theme, base: number): number {
  return base / Math.max(theme.animationSpeed || 1, 0.1);
}

function pointerFine(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/** Merged per-section animation config (global fields + perSectionAnimation). */
export function sectionAnimation(theme: Theme, sectionId?: string): AnyRecord {
  const t = themeAny(theme);
  const per = sectionId ? asRecord(t.perSectionAnimation)[sectionId] : undefined;
  const perObj = typeof per === 'string' ? { type: per } : asRecord(per);
  return {
    type: str(perObj.type, str(perObj.animation, str(t.scrollAnimation, 'fade-up'))),
    delay: num(perObj.delay, num(perObj.animationDelay, num(t.animationDelay, 0))),
    distance: num(perObj.distance, num(perObj.animationDistance, num(t.animationDistance, 26))),
    stagger: num(perObj.stagger, num(perObj.animationStagger, num(t.animationStagger, num(t.stagger, 0.08)))),
    threshold: num(perObj.threshold, num(perObj.scrollThreshold, num(t.scrollThreshold, 0.15))),
    once: perObj.once ?? t.animationOnce ?? t.once ?? true,
    intensity: clamp(num(perObj.intensity, num(perObj.animationIntensity, num(t.animationIntensity, num(t.intensity, 1)))), 0, 2),
    duration: num(perObj.duration, num(t.animationDuration, 0.6)),
  };
}

export function Reveal({ children, theme, delay = 0, className, variant, sectionId, index = 0 }: {
  children: ReactNode; theme: Theme; delay?: number; className?: string;
  variant?: 'card'; sectionId?: string; index?: number;
}) {
  const enabled = useMotionEnabled(theme);
  const cfg = sectionAnimation(theme, sectionId);
  const d = cfg.distance * cfg.intensity;
  const variants: Record<string, AnyRecord> = {
    'fade-up': { y: d }, 'fade-down': { y: -d }, 'fade': {},
    'slide-left': { x: -d }, 'slide-right': { x: d },
    'zoom': { scale: 1 - 0.04 * cfg.intensity },
    'blur': { y: d * 0.5 }, 'rotate': { y: d * 0.6, rotate: 2 * cfg.intensity },
    'flip': { rotateX: 10 * cfg.intensity, y: d * 0.5 }, 'none': {},
  };
  const from = variant === 'card'
    ? { y: 44 * cfg.intensity, rotateX: 7 * cfg.intensity, scale: 0.975 }
    : (variants[cfg.type] || variants['fade-up']);
  const threshold = cfg.threshold > 1 ? cfg.threshold / 100 : cfg.threshold;
  const totalDelay = delay + cfg.delay + index * cfg.stagger;
  return (
    <motion.div
      className={className}
      data-anim={cfg.type} data-anim-section={sectionId || undefined}
      data-anim-delay={totalDelay} data-anim-distance={cfg.distance}
      data-anim-stagger={cfg.stagger} data-anim-threshold={threshold}
      data-anim-once={String(cfg.once !== false)} data-anim-intensity={cfg.intensity}
      style={variant === 'card' ? { transformPerspective: num(asRecord(themeAny(theme).threeD).perspective, 1100) } : undefined}
      initial={enabled && cfg.type !== 'none'
        ? { opacity: 0, filter: `blur(${6 * cfg.intensity}px)`, clipPath: 'inset(6% 0% 6% 0% round 18px)', ...from }
        : false}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, rotateX: 0, filter: 'blur(0px)', clipPath: 'inset(0% 0% 0% 0% round 18px)' }}
      viewport={{ once: cfg.once !== false, amount: clamp(threshold, 0.01, 0.9) }}
      transition={{ duration: scaledDuration(theme, cfg.duration * 1.25), delay: totalDelay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Cursor-following luminous glow; fine pointers + motion-enabled only. */
export function CursorGlow({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme) && (theme.glowEnabled ?? true);
  const x = useMotionValue(-600); const y = useMotionValue(-600);
  const sx = useSpring(x, { stiffness: 55, damping: 18, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 55, damping: 18, mass: 0.6 });
  useEffect(() => {
    if (!enabled || !pointerFine()) return;
    const onMove = (e: globalThis.MouseEvent) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [enabled, x, y]);
  if (!enabled) return null;
  return <motion.div aria-hidden className="cursor-glow" style={{ x: sx, y: sy }} />;
}

/** Kinetic marquee of real skill names; static wrap when motion is off. */
export function Marquee({ items, theme }: { items: string[]; theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  if (!items.length) return null;
  if (!enabled) {
    return (
      <div className="flex flex-wrap gap-x-8 gap-y-2 py-4" aria-hidden>
        {items.map((t) => <span key={t} className="marquee-item">{t}</span>)}
      </div>
    );
  }
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee-track" style={{ animationDuration: `${34 / Math.max(theme.marqueeSpeed ?? 1, 0.1)}s` }}>
        {row.map((t, i) => <span key={`${t}-${i}`} className="marquee-item">{t} ✦</span>)}
      </div>
    </div>
  );
}

/** Subtle magnetic pull toward the cursor; fine pointers only. */
export function Magnetic({ children, theme }: { children: ReactNode; theme?: Theme }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const enabled = !reduce && (theme ? theme.animationsEnabled && (theme.magneticEnabled ?? true) : true);
  const onMove = (e: MouseEvent) => {
    if (!enabled || !ref.current || !pointerFine()) return;
    const r = ref.current.getBoundingClientRect();
    const x = Math.max(-6, Math.min(6, (e.clientX - r.left - r.width / 2) * 0.16));
    const y = Math.max(-5, Math.min(5, (e.clientY - r.top - r.height / 2) * 0.24));
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ''; };
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={reset}
      style={{ transition: 'transform .3s cubic-bezier(.22,1,.36,1)', display: 'inline-block', willChange: 'transform' }}>
      {children}
    </div>
  );
}

/**
 * Ripple on .btn-primary/.btn-ghost clicks, delegated so every public button
 * gets it without markup changes. Call only on public pages (not admin).
 */
export function useButtonRipple(theme: Theme) {
  const enabled = useMotionEnabled(theme);
  useEffect(() => {
    if (!enabled) return;
    const onClick = (e: globalThis.MouseEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('.btn-primary, .btn-ghost');
      if (!target || target.hasAttribute('disabled')) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const span = document.createElement('span');
      span.className = 'btn-ripple';
      span.setAttribute('aria-hidden', 'true');
      const cx = e.detail === 0 ? rect.width / 2 : e.clientX - rect.left;
      const cy = e.detail === 0 ? rect.height / 2 : e.clientY - rect.top;
      span.style.width = span.style.height = `${size}px`;
      span.style.left = `${cx - size / 2}px`;
      span.style.top = `${cy - size / 2}px`;
      target.appendChild(span);
      window.setTimeout(() => span.remove(), 650);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [enabled]);
}

/** Character-by-character hero reveal. Screen readers get the plain text once. */
export function CharReveal({ text, theme, animate }: { text: string; theme: Theme; animate: boolean }) {
  if (!animate) return <>{text}</>;
  let charIndex = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, wi, words) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {[...word].map((ch, ci) => {
              const i = charIndex++;
              return (
                <motion.span key={ci} className="inline-block"
                  initial={{ opacity: 0, y: '0.35em', rotate: 2 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ duration: scaledDuration(theme, 0.55), delay: 0.08 + i * scaledDuration(theme, 0.028), ease: [0.22, 1, 0.36, 1] }}>
                  {ch}
                </motion.span>
              );
            })}
            {wi < words.length - 1 ? '\u00A0' : ''}
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * 3D tilt + sheen, driven by theme.threeD {enabled, perspective,
 * rotationX/Y/Z, scale, floating, mouseSensitivity, shadow, depth,
 * duration, performance}. Fine pointers only; performance:"low" disables.
 */
export function Tilt({ children, theme, className }: { children: ReactNode; theme: Theme; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const td = asRecord(themeAny(theme).threeD);
  const perfLow = td.performance === 'low' || td.performanceMode === 'low';
  const enabled = useMotionEnabled(theme) && (td.enabled ?? theme.tiltEnabled ?? true)
    && theme.hoverAnimation !== 'none' && !perfLow;
  const perspective = num(td.perspective, 1100);
  const rotX = num(td.rotationX, num(td.maxRotationX, 3.2));
  const rotY = num(td.rotationY, num(td.maxRotationY, 4));
  const rotZ = num(td.rotationZ, 0);
  const scale = num(td.scale, 1);
  const sensitivity = clamp(num(td.mouseSensitivity, num(td.sensitivity, 1)), 0.1, 3);
  const onMove = (e: MouseEvent) => {
    const el = ref.current;
    if (!enabled || !el || !pointerFine()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(${perspective}px) rotateX(${((0.5 - py) * rotX * 2 * sensitivity).toFixed(2)}deg) rotateY(${((px - 0.5) * rotY * 2 * sensitivity).toFixed(2)}deg) rotateZ(${rotZ}deg) scale(${scale})`;
    el.style.setProperty('--tilt-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--tilt-y', `${(py * 100).toFixed(1)}%`);
    if (td.shadow) el.style.boxShadow = typeof td.shadow === 'string' ? td.shadow : '0 30px 56px -28px var(--shadow-color)';
    el.classList.add('tilt-active');
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = ''; el.style.boxShadow = '';
    el.classList.remove('tilt-active');
  };
  const floating = enabled && (td.floating === true || td.floatingEnabled === true);
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={reset}
      data-three-d={enabled ? 'tilt' : 'off'} data-performance={perfLow ? 'low' : 'auto'}
      className={`tilt ${floating ? 'tilt-floating' : ''} ${className || ''}`}
      style={{ transitionDuration: `${num(td.duration, 450)}ms`, ['--tilt-depth' as any]: `${num(td.depth, 0)}px` }}>
      {children}
    </div>
  );
}

/** Floating geometric shapes (theme.threeD.floatingShapes / shapesEnabled). */
export function FloatingShapes({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const td = asRecord(themeAny(theme).threeD);
  const on = enabled && td.performance !== 'low'
    && (td.floatingShapes === true || td.floating === true || td.playfulEnabled === true || (theme.shapesEnabled ?? false));
  if (!on) return null;
  const count = clamp(Math.round(num(td.shapeCount, 4)), 1, 8);
  const shapes = ['ring', 'square', 'diamond', 'plus', 'ring', 'diamond', 'square', 'plus'];
  return (
    <div aria-hidden className="float-shapes">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`float-shape float-shape-${shapes[i]}`}
          style={{ animationDelay: `${i * 1.7}s`, animationDuration: `${13 + i * 3}s` }} />
      ))}
    </div>
  );
}

const PARTICLE_COLORS = ['185,58,30', '138,100,20', '15,92,92'];

/**
 * Fixed ambient backdrop: paper-toned gradient mesh, floating outlines and a
 * capped particle field. Pauses when hidden; static when motion is off.
 */
export function AmbientBackground({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { scrollY } = useScroll();
  const meshY = useTransform(scrollY, [0, 2400], [0, enabled ? 130 : 0]);
  const shapeY = useTransform(scrollY, [0, 2400], [0, enabled ? -90 : 0]);
  const td = asRecord(themeAny(theme).threeD);
  const perfLow = td.performance === 'low' || td.performanceMode === 'low';
  const particlesOn = enabled && (theme.particlesEnabled ?? true) && !perfLow;
  const shapesOn = enabled && !perfLow
    && (td.floatingShapes === true || (theme.shapesEnabled ?? true));

  useEffect(() => {
    if (!particlesOn) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    type P = { x: number; y: number; r: number; vx: number; vy: number; c: string; a: number };
    let particles: P[] = [];
    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      const density = Math.max(0, Math.min(2, theme.particleDensity ?? 1));
      const cap = Math.round((window.innerWidth < 640 ? 26 : 52) * density);
      const count = Math.min(cap, Math.floor((window.innerWidth * window.innerHeight) / 26000));
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: (0.8 + Math.random() * 1.6) * dpr,
        vx: (Math.random() - 0.5) * 0.14 * dpr,
        vy: (-0.05 - Math.random() * 0.16) * dpr,
        c: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        a: 0.14 + Math.random() * 0.3,
      }));
    };
    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -4) { p.y = canvas.height + 4; p.x = Math.random() * canvas.width; }
        if (p.x < -4) p.x = canvas.width + 4;
        if (p.x > canvas.width + 4) p.x = -4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.c},${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      running = !document.hidden;
      cancelAnimationFrame(raf);
      if (running) raf = requestAnimationFrame(tick);
    };
    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [particlesOn, theme.particleDensity]);

  return (
    <div aria-hidden className="ambient-bg">
      {(theme.meshEnabled ?? true) && <motion.div style={{ y: meshY }} className={`ambient-mesh ${enabled ? 'ambient-mesh-animated' : ''}`} />}
      {shapesOn && (
        <motion.div style={{ y: shapeY }} className="absolute inset-0">
          <span className="ambient-shape ambient-shape-ring" />
          <span className="ambient-shape ambient-shape-square" />
          <span className="ambient-shape ambient-shape-diamond" />
          <span className="ambient-shape ambient-shape-plus" />
        </motion.div>
      )}
      {particlesOn && <canvas ref={canvasRef} className="ambient-particles" />}
    </div>
  );
}

/** Props that make an element click-to-edit in admin preview (inert publicly). */
export function editableProps(id: string, edit?: EditContext): AnyRecord {
  if (!edit?.editable || !edit.onSelectElement) return { 'data-editable': id };
  const select = () => edit.onSelectElement?.(id);
  return {
    'data-editable': id, tabIndex: 0, role: 'button',
    'aria-label': `Edit ${id}`,
    onClick: (e: MouseEvent) => { e.stopPropagation(); select(); },
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
    },
  };
}

export function SectionHeading({ eyebrow, title, theme, sectionId, edit }: {
  eyebrow: string; title: string; theme: Theme; sectionId?: string; edit?: EditContext;
}) {
  const enabled = useMotionEnabled(theme);
  const label = eyebrow.includes('·') ? eyebrow.split('·').slice(1).join('·').trim() : eyebrow;
  const editId = sectionId ? `${sectionId}.heading` : undefined;
  return (
    <Reveal theme={theme} sectionId={sectionId}>
      <motion.div className="section-rule mb-6" aria-hidden
        initial={enabled ? { scaleX: 0 } : false}
        whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: scaledDuration(theme, 0.9), ease: [0.22, 1, 0.36, 1] }} />
      <p className="eyebrow">{label}</p>
      <h2 className="font-heading section-title mt-2 font-semibold leading-[1.08]"
        {...(editId ? editableProps(editId, edit) : {})}>{title}</h2>
    </Reveal>
  );
}

/** Thin reading-progress rule at the very top; honours admin + OS motion settings. */
export function ScrollProgress({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme) && (theme.scrollProgressEnabled ?? true);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const ringRotate = useTransform(scrollYProgress, [0, 1], [0, 360]);
  const td = asRecord(themeAny(theme).threeD);
  if (!enabled) return null;
  return (
    <>
      <motion.div aria-hidden className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left"
        style={{ scaleX, background: 'var(--site-gradient, linear-gradient(90deg,var(--accent),var(--accent-3)))' }} />
      {td.scrollRing !== false && td.playfulEnabled !== false && td.performance !== 'low' && (
        <motion.span aria-hidden className="scroll-ring" style={{ rotate: ringRotate }}>AT ·</motion.span>
      )}
    </>
  );
}

export function Container({ children, className = '', style }: {
  children: ReactNode; className?: string; style?: CSSProperties;
}) {
  return (
    <div className={`mx-auto w-full px-5 sm:px-8 ${className}`}
      style={{ maxWidth: 'var(--layout-width, var(--container))', marginInline: 'var(--layout-margin-inline, auto)', ...style }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rich text: **bold**, *italic*, `code`, [label](url), lists,        */
/* paragraphs — parsed to React nodes, never raw HTML.                 */
/* ------------------------------------------------------------------ */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0]; const key = `${keyPrefix}-${i++}`;
    if (tok.startsWith('**')) out.push(<strong key={key}>{renderInline(tok.slice(2, -2), key)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={key} className="rich-code">{tok.slice(1, -1)}</code>);
    else if (tok.startsWith('[')) {
      const close = tok.indexOf('](');
      const label = tok.slice(1, close); const href = tok.slice(close + 2, -1);
      if (/^(https?:\/\/|mailto:|\/|#)/i.test(href)) {
        const external = /^https?:\/\//i.test(href);
        out.push(<a key={key} href={href} className="text-link"
          {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>{label}</a>);
      } else out.push(label);
    } else out.push(<em key={key}>{renderInline(tok.slice(1, -1), key)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, className = '', style }: {
  text?: string | null; className?: string; style?: CSSProperties;
}) {
  if (!text?.trim()) return null;
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className={`rich-text ${className}`} style={style}>
      {blocks.map((block, bi) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const isUl = lines.length > 0 && lines.every((l) => /^[-*•]\s+/.test(l));
        const isOl = lines.length > 0 && lines.every((l) => /^\d+[.)]\s+/.test(l));
        if (isUl || isOl) {
          const items = lines.map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, ''));
          const List = isOl ? 'ol' : 'ul';
          return (
            <List key={bi} className={isOl ? 'rich-list rich-list-ol' : 'rich-list'}>
              {items.map((item, ii) => <li key={ii}>{renderInline(item, `${bi}-${ii}`)}</li>)}
            </List>
          );
        }
        return (
          <p key={bi}>
            {lines.map((line, li) => (
              <span key={li}>{li > 0 && <br />}{renderInline(line, `${bi}-${li}`)}</span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* SEO / settings applied to the document (Home effect; no photo OG).  */
/* ------------------------------------------------------------------ */
function upsertMeta(attr: 'name' | 'property', key: string, content?: string) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!content) { el?.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

export function applySeo(theme: Theme, fallback?: { title?: string; description?: string }) {
  if (typeof document === 'undefined') return;
  const t = themeAny(theme);
  const seo = asRecord(t.seo); const settings = asRecord(t.settings);
  const title = str(seo.title, str(settings.siteTitle, str(fallback?.title, '')));
  if (title) document.title = title;
  const description = str(seo.description, str(settings.description, str(fallback?.description, '')));
  if (description) upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', str(seo.keywords, '') || undefined);
  upsertMeta('name', 'author', str(seo.author, str(settings.author, '')) || undefined);
  upsertMeta('name', 'robots', seo.noIndex ? 'noindex, nofollow' : str(seo.robots, '') || undefined);
  upsertMeta('property', 'og:title', str(seo.ogTitle, title) || undefined);
  upsertMeta('property', 'og:description', str(seo.ogDescription, description) || undefined);
  upsertMeta('property', 'og:type', str(seo.ogType, 'website'));
  upsertMeta('property', 'og:site_name', str(seo.siteName, str(settings.siteName, '')) || undefined);
  // No personal photograph in link previews, ever.
  upsertMeta('property', 'og:image', undefined);
  upsertMeta('name', 'twitter:image', undefined);
  upsertMeta('name', 'twitter:card', 'summary');
  upsertMeta('name', 'twitter:title', str(seo.twitterTitle, str(seo.ogTitle, title)) || undefined);
  upsertMeta('name', 'twitter:description', str(seo.twitterDescription, str(seo.ogDescription, description)) || undefined);
  upsertMeta('name', 'theme-color', str(seo.themeColor, str(settings.themeColor, PAPER.bg)));
  const canonical = str(seo.canonicalUrl, str(seo.canonical, ''));
  if (canonical) {
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = canonical;
  }
  const favicon = str(seo.favicon, str(settings.favicon, ''));
  if (favicon && !/profile|photo/i.test(favicon)) {
    let icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); }
    icon.href = favicon;
  }
}

/**
 * Custom cursor: theme.cursor {mode, color, outline, trailIntensity,
 * clickFeedback, enabled, size, speed, hoverScale} with flat-field
 * fallbacks. Modes: ring | dot | ring-dot | crosshair | blend | trail |
 * none. Fine pointers only; native cursor stays visible.
 */
export function CustomCursor({ theme }: { theme: Theme }) {
  const t = themeAny(theme);
  const cfg = asRecord(t.cursor);
  const mode = str(cfg.mode, str(theme.cursorStyle, 'ring')).toLowerCase();
  const enabled = useMotionEnabled(theme) && (cfg.enabled ?? theme.cursorEnabled ?? true)
    && !['none', 'hidden', 'off', 'default'].includes(mode);
  const size = clamp(num(cfg.size, num(theme.cursorSize, 36)), 16, 72);
  const color = mapLegacyColor(str(cfg.color, '')) || 'var(--cursor-color, var(--accent))';
  const outline = mapLegacyColor(str(cfg.outline, str(cfg.outlineColor, ''))) || 'var(--cursor-outline, var(--accent-3))';
  const trailIntensity = clamp(num(cfg.trailIntensity, mode === 'trail' ? 0.6 : 0), 0, 1);
  const clickFeedback = cfg.clickFeedback === true;
  const x = useMotionValue(-100); const y = useMotionValue(-100);
  const speed = clamp(num(cfg.speed, num(theme.cursorSpeed, 1)), 0.2, 3);
  const ringX = useSpring(x, { stiffness: 260 * speed, damping: 24, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 260 * speed, damping: 24, mass: 0.5 });
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);
  const [trail, setTrail] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [pulses, setPulses] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const lastTrail = useRef(0);
  const idRef = useRef(0);

  useEffect(() => {
    if (!enabled || !pointerFine()) return;
    const onMove = (e: globalThis.MouseEvent) => {
      x.set(e.clientX); y.set(e.clientY); setVisible(true);
      const target = e.target as HTMLElement | null;
      setHovering(Boolean(target?.closest('a, button, input, select, textarea, [role="button"], summary, label')));
      if (trailIntensity > 0) {
        const now = performance.now();
        if (now - lastTrail.current > 90 - trailIntensity * 65) {
          lastTrail.current = now;
          const id = ++idRef.current;
          setTrail((prev) => [...prev.slice(-Math.round(6 + trailIntensity * 18)), { id, x: e.clientX, y: e.clientY }]);
          window.setTimeout(() => setTrail((prev) => prev.filter((p) => p.id !== id)), 520);
        }
      }
    };
    const onDown = (e: globalThis.MouseEvent) => {
      if (!clickFeedback) return;
      const id = ++idRef.current;
      setPulses((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => setPulses((prev) => prev.filter((p) => p.id !== id)), 560);
    };
    const onLeave = () => setVisible(false);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, x, y, trailIntensity, clickFeedback]);

  if (!enabled) return null;
  const ringScale = hovering ? clamp(num(cfg.hoverScale, num(theme.cursorHoverScale, 1.55)), 1, 3) : 1;
  const showRing = ['ring', 'ring-dot', 'blend', 'trail'].includes(mode);
  const showDot = ['dot', 'ring-dot', 'ring', 'blend', 'trail'].includes(mode);
  return (
    <>
      {trail.map((p) => (
        <span key={p.id} aria-hidden className="cursor-trail-dot"
          style={{ left: p.x, top: p.y, background: color, opacity: 0.35 * trailIntensity + 0.1 }} />
      ))}
      {pulses.map((p) => (
        <span key={p.id} aria-hidden className="cursor-click-pulse"
          style={{ left: p.x, top: p.y, borderColor: outline }} />
      ))}
      {showRing && (
        <motion.div aria-hidden className={`custom-cursor-ring${mode === 'blend' ? ' cursor-blend' : ''}`}
          style={{
            x: ringX, y: ringY, width: size, height: size,
            marginLeft: -size / 2, marginTop: -size / 2, opacity: visible ? 1 : 0,
            borderColor: outline,
          }}
          animate={{ scale: ringScale }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} />
      )}
      {mode === 'crosshair' && (
        <motion.div aria-hidden className="custom-cursor-crosshair"
          style={{ x, y, opacity: visible ? 1 : 0, ['--cursor-color' as any]: color }} />
      )}
      {showDot && (
        <motion.div aria-hidden className="custom-cursor-dot"
          style={{ x, y, opacity: visible ? 1 : 0, background: color }} />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Extras: view beacon, keyboard shortcuts, "naruto" easter egg.       */
/* ------------------------------------------------------------------ */

/** POST /api/public/view once per route. No personal data — route only. */
export function useViewBeacon(route: string, enabled = true) {
  const sent = useRef('');
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || sent.current === route) return;
    sent.current = route;
    const key = `view-beacon:${route}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch { /* storage unavailable — still send once per mount */ }
    try {
      void fetch('/api/public/view', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ route }),
      }).catch(() => undefined);
    } catch { /* beacon is best-effort */ }
  }, [route, enabled]);
}

const isTypingTarget = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  return !!el?.closest('input, textarea, select, [contenteditable="true"]');
};

/** g+p/a/s/c/h section jumps + "?" overlay. Ignores typing and modifiers. */
export function KeyboardShortcuts({ navigate }: { navigate: (hash: string) => void }) {
  const [open, setOpen] = useState(false);
  const pendingG = useRef(0);
  useEffect(() => {
    const targets: Record<string, string> = {
      p: '#projects', a: '#about', s: '#skills', c: '#contact', h: '#hero',
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key === '?') { setOpen((v) => !v); return; }
      const key = e.key.toLowerCase();
      if (key === 'g') { pendingG.current = Date.now(); return; }
      if (targets[key] && Date.now() - pendingG.current < 1200) {
        pendingG.current = 0; setOpen(false); navigate(targets[key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
  if (!open) return null;
  const rows: Array<[string, string]> = [
    ['g then h', 'Top / hero'], ['g then a', 'About'], ['g then s', 'Skills'],
    ['g then p', 'Projects'], ['g then c', 'Contact'], ['?', 'This overlay'], ['Esc', 'Close'],
  ];
  return (
    <div className="shortcuts-overlay" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts"
      onClick={() => setOpen(false)}>
      <div className="card shortcuts-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-heading text-xl font-semibold">Keyboard shortcuts</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {rows.map(([keys, label]) => (
            <li key={keys} className="flex items-center justify-between gap-8">
              <span style={{ color: 'var(--muted)' }}>{label}</span>
              <kbd className="shortcut-key">{keys}</kbd>
            </li>
          ))}
        </ul>
        <button type="button" className="btn-ghost mt-5 px-4 py-2 text-sm font-medium"
          onClick={() => setOpen(false)}>Close</button>
      </div>
    </div>
  );
}

/** Typing "naruto" (outside form fields) summons a narutomaki. 🍥 */
export function EasterEgg() {
  const [shown, setShown] = useState(false);
  const buffer = useRef('');
  const reduce = useReducedMotion();
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (!/^[a-z]$/i.test(e.key)) return;
      buffer.current = (buffer.current + e.key.toLowerCase()).slice(-6);
      if (buffer.current === 'naruto') {
        buffer.current = '';
        setShown(true);
        window.setTimeout(() => setShown(false), 2600);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  if (!shown) return null;
  return (
    <div className="easter-egg" role="status" aria-live="polite" aria-label="Narutomaki easter egg">
      <span aria-hidden className={reduce ? 'easter-egg-static' : 'easter-egg-spin'}>🍥</span>
      <span className="easter-egg-text">Believe it.</span>
    </div>
  );
}

/** Tasteful paper confetti burst (palette colours). Render with a changing
 *  `burst` key; pieces are transform/opacity only and auto-remove via CSS. */
export function Confetti({ burst, theme }: { burst: number; theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const td = asRecord(themeAny(theme).threeD);
  if (!burst || !enabled || td.confetti === false || td.playfulEnabled === false || td.performance === 'low') return null;
  const colours = ['var(--accent)', 'var(--accent-2)', 'var(--accent-3, #8A5F0E)'];
  return (
    <span key={burst} aria-hidden className="confetti-burst">
      {Array.from({ length: 26 }, (_, i) => (
        <span key={i} className="confetti-piece" style={{
          background: colours[i % 3],
          ['--cx' as any]: `${(i % 9 - 4) * 34 + (i % 3) * 9}px`,
          ['--cy' as any]: `${-70 - (i % 5) * 26}px`,
          ['--cr' as any]: `${(i * 47) % 360}deg`,
          animationDelay: `${(i % 6) * 35}ms`,
        }} />
      ))}
    </span>
  );
}

/** Small rotating paper cube with skill initials — physical-object 3D, not neon. */
export function SkillCube({ theme, labels }: { theme: Theme; labels: string[] }) {
  const enabled = useMotionEnabled(theme);
  const td = asRecord(themeAny(theme).threeD);
  if (td.cube3d === false || td.playfulEnabled === false || td.performance === 'low') return null;
  const faces = (labels.length ? labels : ['Python', 'Spark', 'ML', 'SQL', 'FastAPI', 'Data']).slice(0, 6);
  while (faces.length < 6) faces.push(faces[faces.length % Math.max(1, labels.length)] || 'Data');
  return (
    <div aria-hidden className="skill-cube-scene">
      <div className={`skill-cube${enabled ? '' : ' is-still'}`}>
        {faces.map((f, i) => <span key={i} className={`skill-cube-face face-${i}`}>{f}</span>)}
      </div>
    </div>
  );
}

/** 3D column graph from real counts only. Hover tooltip via title, plus an
 *  accessible list alternative. Reduced-motion / performance-low = flat bars. */
export function BarChart3D({ data, theme, title }: {
  data: { label: string; value: number }[]; theme: Theme; title: string;
}) {
  const td = asRecord(themeAny(theme).threeD);
  if (td.graphEnabled === false || !data.length) return null;
  const max = Math.max(1, ...data.map((d) => d.value));
  const height = Math.min(340, Math.max(100, num(td.graphHeight, 180)));
  const flat = td.performance === 'low' || td.graphStyle === 'flat';
  const colours = td.graphColourMode === 'mono'
    ? ['var(--text)'] : td.graphColourMode === 'accent'
      ? ['var(--accent)'] : ['var(--accent)', 'var(--accent-2)', 'var(--accent-3, #8A5F0E)'];
  return (
    <figure className="bar3d" aria-label={title}>
      <div className="bar3d-stage" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}
        style={{ height, transform: flat ? undefined : `rotateX(8deg) rotateY(${num(td.graphRotation, -8)}deg)` }}>
        {data.map((d, i) => (
          <div key={d.label} className="bar3d-col" title={`${d.label}: ${d.value}`}>
            <span className="bar3d-value">{d.value}</span>
            <span className={`bar3d-bar${flat ? ' is-flat' : ''}`} style={{
              height: `${Math.max(4, (d.value / max) * 100)}%`,
              background: colours[i % colours.length],
            }} />
            <span className="bar3d-label">{d.label}</span>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        <ul>{data.map((d) => <li key={d.label}>{d.label}: {d.value}</li>)}</ul>
      </figcaption>
    </figure>
  );
}
