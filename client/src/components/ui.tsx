import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import type { Theme } from '../lib/types';

/* ------------------------------------------------------------------ */
/* Graphite — immersive dark palette (designVersion 8 defaults).       */
/* Near-black blue-grey surfaces, silver / slate / bronze accents,     */
/* glass-metal cards. Pairs below meet WCAG AA on their background.    */
/* ------------------------------------------------------------------ */
export const GRAPHITE = {
  bg: '#0B0E12', bgSecondary: '#131820', card: '#1B222C',
  text: '#F3F4F2', muted: '#A8B0B9', border: '#2A333F',
  accent: '#B6C2CE', accent2: '#728CA5', accent3: '#B18C68',
  gradientFrom: '#B6C2CE', gradientTo: '#728CA5',
  buttonBg: '#C9D2DC', buttonText: '#0B0E12', hover: '#DCE4EC',
  shadow: 'rgba(0,0,0,0.55)',
} as const;
/** Back-compat alias: the default palette is graphite since designVersion 8. */
export const PAPER = GRAPHITE;

/** Graphite section tokens (skills / contact) — light text on graphite. */
export const INK_SECTION = {
  bg: '#131820', bgSecondary: '#0B0E12', card: '#1B222C',
  text: '#F3F4F2', muted: '#A8B0B9', border: '#2A333F',
  accent: '#B6C2CE', accent2: '#93A9BF', accent3: '#C4A075',
  buttonBg: '#C9D2DC', buttonText: '#0B0E12', hover: '#DCE4EC',
} as const;

/** Deliberate Paper & Ink tokens, only when a v8 preset/palette asks for them. */
const PAPER_TOKENS = {
  bg: '#F4EFE6', bgSecondary: '#EDE4D3', card: '#FFFDF8',
  text: '#1A1D21', muted: '#5C5548', border: '#D8CDB8',
  accent: '#B63A1F', accent2: '#14665A', accent3: '#8A5F0E',
  buttonBg: '#B63A1F', buttonText: '#FFFDF8', hover: '#93300F',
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
/** WCAG relative luminance 0..1, or null for unparseable colours. */
export function luminance(value: unknown): number | null {
  const c = parseColor(value);
  if (!c) return null;
  const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(a: unknown, b: unknown): number {
  const la = luminance(a); const lb = luminance(b);
  if (la == null || lb == null) return 0;
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
/** Pick the readable foreground for a background (light vs dark ink). */
export function readableOn(bg: unknown, light = '#F3F4F2', dark = '#14181E'): string {
  return contrastRatio(light, bg) >= contrastRatio(dark, bg) ? light : dark;
}
/** Keep `preferred` if it is AA on `bg`, otherwise derive a readable colour. */
export function ensureContrast(preferred: string, bg: string, min = 4.5): string {
  if (contrastRatio(preferred, bg) >= min) return preferred;
  const darkBg = isDarkColor(bg);
  const candidates = darkBg
    ? ['#F3F4F2', '#D8DEE6', '#B6C2CE', '#A8B0B9']
    : ['#14181E', '#2A333F', '#43505E', '#5C5548'];
  return candidates.find((c) => contrastRatio(c, bg) >= min) || readableOn(bg);
}
/** On-card foreground tokens derived from the card background itself, so
 *  card text stays AA for every preset/custom palette combination. */
export function cardTokens(card: string, text: string, muted: string, accent: string) {
  const cardText = ensureContrast(text, card);
  return {
    cardText,
    cardMuted: ensureContrast(muted, card),
    cardAccent: contrastRatio(accent, card) >= 4.5 ? accent : cardText,
  };
}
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
 * Known pre-v8 preset palettes still sitting in the DB (paper, clay & sage,
 * purple/violet, charcoal, coastal and the other retired presets). Exact
 * signatures (or a known preset id) map to graphite client-side as
 * belt-and-braces — the server migration is primary, but a stale DB theme
 * must never repaint the site cream/purple. A deliberate v8 palette —
 * including a v8 Paper & Ink preset choice — is always respected, and an
 * unknown pre-v8 custom palette is preserved as-is.
 */
const OLD_PRESET_SIGNATURES: Array<[string, string]> = [
  ['#f4efe6', '#b63a1f'], ['#f4efe6', '#b93a1e'], // Paper & Ink
  ['#faf7f2', '#9a3412'], // Modern Editorial
  ['#ffffff', '#c8102e'], // Swiss Minimal
  ['#121417', '#e0a458'], // Dark Graphite (amber)
  ['#fbf3e7', '#a63d1f'], // Warm Minimal
  ['#f1ead9', '#9c4221'], // Earthy Creative
  ['#f5f5f4', '#111111'], // Monochrome
  ['#0f172a', '#f0b429'], // Midnight Slate
  ['#101613', '#e08a63'], // Editorial Clay & Sage
  ['#0b0d10', '#c7cbd1'], // Charcoal Cinematic
  ['#0b0714', '#a78bfa'], // Violet Mono
  ['#090b10', '#8b5cf6'], // Midnight Neon / electric violet
  ['#081114', '#2dd4bf'], // Vibrant Coastal Dusk
  ['#050a12', '#22d3ee'], // Cyan Abyss
  ['#0f1416', '#6fa8a0'], // Coastal Dusk legacy
];
const OLD_PRESET_IDS = new Set([
  'paper-ink', 'editorial-clay-sage', 'charcoal', 'violet-mono',
  'midnight-neon', 'vibrant-coastal', 'coastal-dusk', 'cyan-abyss',
]);
const OLD_BG_MARKERS = new Set(['#f4efe6', '#101613', '#0b0d10', '#0b0714', '#090b10']);
const OLD_PURPLE_MARKERS = new Set(['#a78bfa', '#8b5cf6', '#7c3aed', '#c4b5fd', '#e879f9', '#818cf8', '#8b9dff']);
const norm = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : '');

/** True when the stored theme is a retired pre-v8 palette that must become graphite. */
export function isLegacyPalette(theme: Theme): boolean {
  const t = themeAny(theme);
  // Explicit admin save after the graphite migration is deliberate — respect
  // it. Unmarked themes (incl. live modern-editorial) migrate to graphite.
  if (typeof t.themeUpdatedByAdminAt === 'string' && t.themeUpdatedByAdminAt) return false;
  if (norm(t.colorPreset) !== 'graphite-3d') return true;
  if (norm(t.bg) !== '#0b0e12' || norm(t.accent) !== '#b6c2ce') return true;
  const bg = norm(t.bg); const accent = norm(t.accent);
  if (OLD_PRESET_SIGNATURES.some(([b, a]) => b === bg && a === accent)) return true;
  if (OLD_PRESET_IDS.has(norm(t.colorPreset))) return true;
  if (OLD_BG_MARKERS.has(bg)) return true;
  const purple = [t.bg, t.bgSecondary, t.card, t.accent, t.accent2, t.gradientFrom, t.gradientTo]
    .some((c) => OLD_PURPLE_MARKERS.has(norm(c)) || isPurpleFamily(c));
  return purple;
}

/** Map an individual retired colour (section overrides, cursor) to graphite.
 *  Deliberate v8 themes pass through untouched. */
const OLD_COLOR_MAP: Record<string, string> = {
  '#f4efe6': GRAPHITE.bg, '#ede4d3': GRAPHITE.bgSecondary, '#fffdf8': GRAPHITE.card,
  '#fffbf2': GRAPHITE.card, '#1a1d21': GRAPHITE.text, '#5c5548': GRAPHITE.muted,
  '#4e4a42': GRAPHITE.muted, '#d8cdb8': GRAPHITE.border,
  '#b63a1f': GRAPHITE.accent3, '#b93a1e': GRAPHITE.accent3, '#93300f': GRAPHITE.accent3,
  '#e08a63': GRAPHITE.accent3, '#c96f4a': GRAPHITE.accent3,
  '#14665a': GRAPHITE.accent2, '#0f5c5c': GRAPHITE.accent2, '#a9c29a': GRAPHITE.accent2,
  '#8a5f0e': GRAPHITE.accent3, '#8a6414': GRAPHITE.accent3, '#d6b47c': GRAPHITE.accent3,
  '#101613': GRAPHITE.bg, '#171f1a': GRAPHITE.bgSecondary, '#1c2620': GRAPHITE.card,
  '#35443a': GRAPHITE.border, '#f2ede4': GRAPHITE.text, '#c9c0ac': GRAPHITE.muted,
  '#0b0d10': GRAPHITE.bg, '#12151a': GRAPHITE.bgSecondary, '#191d23': GRAPHITE.card,
  '#292d34': GRAPHITE.border, '#c7cbd1': GRAPHITE.accent, '#b08d57': GRAPHITE.accent3,
  '#a78bfa': GRAPHITE.accent2, '#8b5cf6': GRAPHITE.accent2, '#7c3aed': GRAPHITE.accent2,
  '#c4b5fd': GRAPHITE.accent, '#e879f9': GRAPHITE.accent3, '#818cf8': GRAPHITE.accent2,
  '#8b9dff': GRAPHITE.accent2, '#22d3ee': GRAPHITE.accent2, '#2dd4bf': GRAPHITE.accent2,
  '#0b0714': GRAPHITE.bg, '#140d24': GRAPHITE.bgSecondary, '#1b1230': GRAPHITE.card,
  '#090b10': GRAPHITE.bg, '#111622': GRAPHITE.bgSecondary, '#191f2d': GRAPHITE.card,
};
export const mapLegacyColor = (value: unknown, theme?: Theme): string | undefined => {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  if (theme && typeof themeAny(theme).themeUpdatedByAdminAt === 'string' && themeAny(theme).themeUpdatedByAdminAt) return value;
  return OLD_COLOR_MAP[norm(value)] || value;
};

export function themeVars(theme: Theme): CSSProperties {
  const t = themeAny(theme);
  const legacy = isLegacyPalette(theme);
  const core = legacy
    ? { ...GRAPHITE }
    : {
        bg: str(t.bg, GRAPHITE.bg), bgSecondary: str(t.bgSecondary, GRAPHITE.bgSecondary),
        card: str(t.card, GRAPHITE.card), text: str(t.text, GRAPHITE.text),
        muted: str(t.muted, GRAPHITE.muted), border: str(t.border, GRAPHITE.border),
        accent: str(t.accent, GRAPHITE.accent), accent2: str(t.accent2, GRAPHITE.accent2),
        accent3: str(t.accent3, GRAPHITE.accent3),
        gradientFrom: str(t.gradientFrom, GRAPHITE.gradientFrom),
        gradientTo: str(t.gradientTo, GRAPHITE.gradientTo),
      };
  const cursor = asRecord(t.cursor);
  const cz = asRecord(t.customize); const czHero = asRecord(cz.hero); const czCards = asRecord(cz.cards);
  const czChrome = asRecord(cz.chrome); const czWidgets = asRecord(cz.widgets); const czMobile = asRecord(cz.mobile);
  const threeD = asRecord(t.threeD);
  const layout = asRecord(t.layout);
  const rawButtonBg = legacy ? GRAPHITE.buttonBg : str(t.buttonBg, str(layout.buttonBg, core.text));
  const buttonBg = rawButtonBg;
  const buttonText = ensureContrast(
    legacy ? GRAPHITE.buttonText : str(t.buttonText, str(layout.buttonText, core.bg)), buttonBg);
  const hover = legacy ? GRAPHITE.hover : str(t.hoverColor, str(t.hover, core.accent));
  const shadowColor = legacy ? GRAPHITE.shadow : str(t.shadowColor, GRAPHITE.shadow);
  const headingFont = str(t.headingFont, "'Space Grotesk', 'Inter', system-ui, sans-serif");
  const bodyFont = str(t.fontFamily, "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif");
  const align = str(t.textAlign, str(layout.alignment, str(layout.textAlign, '')));
  const layoutWidth = legacy ? 1400 : num(layout.width, num(layout.containerWidth, num(t.containerWidth, 1400)));
  const gradientAngle = num(t.gradientAngle, 135);
  const gradient = legacy
    ? `linear-gradient(${gradientAngle}deg, ${GRAPHITE.gradientFrom}, ${GRAPHITE.gradientTo})`
    : str(t.backgroundGradient,
      `linear-gradient(${gradientAngle}deg, ${core.gradientFrom}, ${core.gradientTo})`);
  const sectionBg = legacy ? GRAPHITE.bgSecondary
    : (mapLegacyColor(str(t.sectionBg, ''), theme) || core.bgSecondary);
  const { cardText, cardMuted, cardAccent } = cardTokens(core.card, core.text, core.muted, core.accent);
  return {
    '--bg': core.bg, '--bg-2': core.bgSecondary, '--section-bg': sectionBg,
    '--accent': core.accent, '--accent-2': core.accent2, '--accent-3': core.accent3,
    '--text': ensureContrast(core.text, core.bg), '--muted': ensureContrast(core.muted, core.bg),
    '--card': core.card, '--border': core.border,
    '--card-text': cardText, '--card-muted': cardMuted, '--card-accent': cardAccent,
    '--on-accent': readableOn(core.accent), '--on-accent-2': readableOn(core.accent2),
    '--on-accent-3': readableOn(core.accent3),
    '--ink': core.text, '--paper': core.bg, '--vermilion': core.accent3,
    '--mustard': core.accent3, '--teal': core.accent2,
    '--gradient-from': core.gradientFrom, '--gradient-to': core.gradientTo,
    '--gradient-angle': `${gradientAngle}deg`, '--site-gradient': gradient,
    '--button-bg': buttonBg, '--button-text': buttonText, '--hover-color': hover,
    '--hover-text': ensureContrast(buttonText, hover),
    '--shadow-color': shadowColor,
    '--radius': `${num(t.cardRadius, 16)}px`,
    '--section-spacing': `${num(layout.sectionSpacing, num(t.sectionSpacing, 112))}px`,
    '--container': `${legacy ? 1400 : num(t.containerWidth, 1400)}px`, '--layout-width': `${layoutWidth}px`,
    '--layout-padding-x': `${num(layout.paddingX, num(layout.padding, 0))}px`,
    '--layout-margin-y': `${num(layout.marginY, num(layout.margin, 0))}px`,
    '--layout-gap': `${num(layout.gap, num(layout.gridGap, 24))}px`,
    '--layout-margin-inline': 'auto', // container always centred; alignment is text-only
    '--heading-font': headingFont, '--display-font': str(t.displayFont, headingFont),
    '--nav-font': str(t.navFont, bodyFont), '--button-font': str(t.buttonFont, bodyFont),
    '--glass-opacity': String(num(t.glassOpacity, 0.82)), '--blur': `${num(t.blurIntensity, 14)}px`,
    '--heading-weight': String(num(t.headingFontWeight, 600)),
    '--shadow': String(num(t.shadowIntensity, 0.45)), '--glow': String(num(t.glowIntensity, 0.05)),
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
    '--cursor-color': legacy ? GRAPHITE.accent : (mapLegacyColor(str(cursor.color, ''), theme) || core.accent),
    '--cursor-outline': legacy ? GRAPHITE.accent2
      : (mapLegacyColor(str(cursor.outline, str(cursor.outlineColor, '')), theme) || core.accent2),
    '--id-card-size': `${num(czHero.idCardSize, 300)}px`,
    '--id-card-radius': `${num(czHero.idCardRadius, 20)}px`,
    '--flip-duration': `${num(czHero.flipDuration, 720)}ms`,
    '--hero-gap': `${num(czHero.gap, 48)}px`,
    '--hero-top': `${num(czHero.topPadding, 128)}px`,
    '--hero-min-height': czHero.minHeight ? `${num(czHero.minHeight, 0)}svh` : 'auto',
    '--blend-blur': `${num(czHero.blendBlur, 1)}px`,
    '--project-radius': `${num(czCards.projectRadius, num(t.cardRadius, 16))}px`,
    '--skill-radius': `${num(czCards.skillRadius, num(t.cardRadius, 16))}px`,
    '--cert-radius': `${num(czCards.certRadius, num(t.cardRadius, 16))}px`,
    '--timeline-radius': `${num(czCards.timelineRadius, num(t.cardRadius, 16))}px`,
    '--contact-radius': `${num(czCards.contactRadius, num(t.cardRadius, 16))}px`,
    '--shelf-radius': `${num(czCards.shelfRadius, num(t.cardRadius, 16))}px`,
    '--card-shadow-strength': String(num(czCards.shadow, num(t.shadowIntensity, 0.45))),
    '--card-border-width': `${num(czCards.borderWidth, num(t.borderWidth, 1))}px`,
    '--card-padding': `${num(czCards.padding, 24)}px`,
    '--card-hover-lift': `${num(czCards.hoverLift, 6)}px`,
    '--card-glass': String(num(czCards.glass, num(t.glassOpacity, 0.72))),
    '--chip-radius': `${num(czCards.chipRadius, 999)}px`,
    '--nav-height': `${num(czChrome.navHeight, 64)}px`,
    '--nav-blur': `${num(czChrome.navBlur, 18)}px`,
    '--nav-opacity': String(num(czChrome.navOpacity, 0.82)),
    '--footer-padding': `${num(czChrome.footerPadding, 40)}px`,
    '--wheel-size': `${num(czWidgets.wheelSize, 440)}px`,
    '--marquee-size': `${num(czWidgets.marqueeSize, 15)}px`,
    '--mobile-section-spacing': `${num(czMobile.sectionSpacing, 72)}px`,
    '--mobile-id-width': `${num(czMobile.idCardWidth, 300)}px`,
    '--tilt-perspective': `${num(threeD.perspective, 1100)}px`,
    '--tilt-depth': `${num(threeD.depth, 0)}px`,
    '--tilt-duration': `${num(threeD.duration, 450)}ms`,
    fontFamily: bodyFont, fontSize: `${num(t.baseFontSize, 16)}px`,
    fontWeight: num(t.fontWeight, 400), lineHeight: num(t.lineHeight, 1.65),
    letterSpacing: `${num(t.letterSpacing, 0)}px`,
    background: core.bg, color: ensureContrast(core.text, core.bg),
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
  const v8 = typeof themeAny(theme).themeUpdatedByAdminAt === 'string' && !!themeAny(theme).themeUpdatedByAdminAt;
  if (ref === 'paper' || ref === 'paper-ink' || ref === 'light') {
    return v8 ? { ...PAPER_TOKENS } : { ...GRAPHITE };
  }
  if (ref === 'ink' || ref === 'dark' || ref === 'graphite') return { ...INK_SECTION };
  return {};
}

/**
 * Per-section style. Dark sections (skills/contact) blend into the unified
 * background with a faded gradient instead of a hard seam: graphite themes
 * use their own section tokens, light deliberate themes keep a graphite
 * contrast section. Overrides come from theme.sectionPalettes[id] /
 * theme.sectionColors[id] / theme.layout.sections[id]; retired pre-v8
 * colours inside overrides are mapped to graphite, and text/card tokens
 * are contrast-derived against whatever background wins.
 */
export function sectionStyle(theme: Theme, id: string, opts?: { dark?: boolean }): CSSProperties {
  const t = themeAny(theme);
  const palette = resolvePalette(theme, asRecord(t.sectionPalettes)[id]);
  const colors = asRecord(asRecord(t.sectionColors)[id]);
  const merged: AnyRecord = { ...palette, ...colors };
  const czSec = asRecord(asRecord(asRecord(t.customize).sections)[id]);
  const layoutSec = { ...asRecord(asRecord(t.layout).sections)[id], ...asRecord(asRecord(t.layout)[id]), ...czSec };
  const style: AnyRecord = {};
  const legacy = isLegacyPalette(theme);
  const coreBg = legacy ? GRAPHITE.bg : str(t.bg, GRAPHITE.bg);
  if (opts?.dark && !merged.bg && !merged.background && !merged.sectionBg) {
    const darkTheme = legacy || isDarkColor(coreBg);
    const tok = darkTheme
      ? {
          bg: legacy ? GRAPHITE.bgSecondary : str(t.bgSecondary, GRAPHITE.bgSecondary),
          card: legacy ? GRAPHITE.card : str(t.card, GRAPHITE.card),
          text: legacy ? GRAPHITE.text : str(t.text, GRAPHITE.text),
          muted: legacy ? GRAPHITE.muted : str(t.muted, GRAPHITE.muted),
          border: legacy ? GRAPHITE.border : str(t.border, GRAPHITE.border),
          accent: legacy ? GRAPHITE.accent : str(t.accent, GRAPHITE.accent),
          accent2: INK_SECTION.accent2, accent3: INK_SECTION.accent3,
          buttonBg: legacy ? GRAPHITE.buttonBg : str(t.buttonBg, GRAPHITE.buttonBg),
          buttonText: legacy ? GRAPHITE.buttonText : str(t.buttonText, GRAPHITE.buttonText),
          hover: legacy ? GRAPHITE.hover : str(t.hoverColor, GRAPHITE.hover),
        }
      : { ...INK_SECTION, accent2: INK_SECTION.accent2 };
    const ct = cardTokens(tok.card, tok.text, tok.muted, tok.accent);
    Object.assign(style, {
      background: `linear-gradient(180deg, transparent, ${tok.bg} 9%, ${tok.bg} 91%, transparent)`,
      color: ensureContrast(tok.text, tok.bg),
      '--bg': tok.bg, '--bg-2': tok.bg, '--section-bg': tok.bg,
      '--card': tok.card, '--text': ensureContrast(tok.text, tok.bg),
      '--muted': ensureContrast(tok.muted, tok.bg),
      '--card-text': ct.cardText, '--card-muted': ct.cardMuted, '--card-accent': ct.cardAccent,
      '--border': tok.border, '--accent': tok.accent,
      '--accent-2': ensureContrast(tok.accent2, tok.bg, 3),
      '--accent-3': ensureContrast(tok.accent3, tok.bg, 3),
      '--button-bg': tok.buttonBg,
      '--button-text': ensureContrast(tok.buttonText, tok.buttonBg),
      '--hover-color': tok.hover, '--hover-text': ensureContrast(tok.buttonText, tok.hover),
    });
  }
  const set = (cssVar: string, ...keys: string[]) => {
    for (const k of keys) {
      const v = mapLegacyColor(merged[k], theme);
      if (v) { style[cssVar] = v; return v; }
    }
    return undefined;
  };
  const bg = set('--section-bg', 'sectionBg', 'bg', 'background');
  if (bg) {
    style.background = `linear-gradient(180deg, transparent, ${bg} 9%, ${bg} 91%, transparent)`;
    style['--bg'] = bg;
  }
  let text = set('--text', 'text', 'color', 'foreground');
  if (bg) {
    text = ensureContrast(text || str(t.text, GRAPHITE.text), bg);
    style['--text'] = text;
    const muted = mapLegacyColor(merged.muted, theme);
    style['--muted'] = ensureContrast(muted || str(t.muted, GRAPHITE.muted), bg);
  }
  if (text) style.color = text;
  set('--bg-2', 'bgSecondary', 'secondaryBg');
  if (!style['--muted']) set('--muted', 'muted');
  const card = set('--card', 'card')
    || (bg && isDarkColor(bg) !== isDarkColor(coreBg)
      ? (isDarkColor(bg) ? INK_SECTION.card : PAPER_TOKENS.card) : undefined);
  if (card) {
    style['--card'] = card;
    const ct = cardTokens(card,
      style['--text'] || str(t.text, GRAPHITE.text),
      style['--muted'] || str(t.muted, GRAPHITE.muted),
      mapLegacyColor(merged.accent, theme) || str(t.accent, GRAPHITE.accent));
    style['--card-text'] = ct.cardText;
    style['--card-muted'] = ct.cardMuted;
    style['--card-accent'] = ct.cardAccent;
  }
  set('--border', 'border');
  set('--accent', 'accent'); set('--accent-2', 'accent2'); set('--accent-3', 'accent3');
  const btnBg = set('--button-bg', 'buttonBg');
  const btnText = set('--button-text', 'buttonText');
  if (btnBg) style['--button-text'] = ensureContrast(btnText || str(t.buttonText, GRAPHITE.buttonText), btnBg);
  set('--hover-color', 'hoverColor', 'hover'); set('--shadow-color', 'shadowColor');
  set('--gradient-from', 'gradientFrom'); set('--gradient-to', 'gradientTo');
  if (merged.gradient && typeof t.themeUpdatedByAdminAt === 'string' && t.themeUpdatedByAdminAt) style.background = String(merged.gradient);
  if (layoutSec.padding != null) style.paddingBlock = typeof layoutSec.padding === 'number' ? `${layoutSec.padding}px` : layoutSec.padding;
  if (layoutSec.paddingX != null) style.paddingInline = typeof layoutSec.paddingX === 'number' ? `${layoutSec.paddingX}px` : layoutSec.paddingX;
  if (layoutSec.margin != null) style.marginBlock = typeof layoutSec.margin === 'number' ? `${layoutSec.margin}px` : layoutSec.margin;
  if (layoutSec.maxWidth != null) style['--layout-width'] = typeof layoutSec.maxWidth === 'number' ? `${layoutSec.maxWidth}px` : layoutSec.maxWidth;
  if (layoutSec.width != null) style['--layout-width'] = typeof layoutSec.width === 'number' ? `${layoutSec.width}px` : layoutSec.width;
  if (czSec.bg) { style.background = czSec.gradientFrom && czSec.gradientTo
      ? `linear-gradient(${num(czSec.gradientAngle,135)}deg, ${czSec.gradientFrom}, ${czSec.gradientTo})`
      : String(czSec.bg); style['--bg'] = String(czSec.bg);
    // Re-derive every foreground token against the new section background,
    // otherwise inherited --text/--card-text can land white-on-white (or
    // dark-on-dark) in category rows, chips and graph labels.
    const secBg = String(czSec.bg);
    const secText = ensureContrast(style['--text'] || str(t.text, GRAPHITE.text), secBg);
    const secMuted = ensureContrast(style['--muted'] || str(t.muted, GRAPHITE.muted), secBg);
    style['--text'] = secText; style['--muted'] = secMuted; style.color = secText;
    if (!merged.card) {
      const secCard = isDarkColor(secBg) ? INK_SECTION.card : PAPER_TOKENS.card;
      const ct = cardTokens(secCard, secText, secMuted, style['--accent'] || str(t.accent, GRAPHITE.accent));
      style['--card'] = secCard; style['--card-text'] = ct.cardText;
      style['--card-muted'] = ct.cardMuted; style['--card-accent'] = ct.cardAccent;
    }
    style['--button-text'] = ensureContrast(style['--button-text'] || str(t.buttonText, GRAPHITE.buttonText),
      style['--button-bg'] || str(t.buttonBg, GRAPHITE.buttonBg));
  }
  if (czSec.padding != null) style['--section-pad'] = `${num(czSec.padding, 96)}px`;
  if (czSec.headingScale != null) style['--section-heading-scale'] = String(num(czSec.headingScale, 1));
  if (czSec.eyebrowSpacing != null) style['--eyebrow-spacing'] = `${num(czSec.eyebrowSpacing, 3)}px`;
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
  const baseFrom = variant === 'card'
    ? { y: 44 * cfg.intensity, rotateX: 7 * cfg.intensity, scale: 0.975 }
    : (variants[cfg.type] || variants['fade-up']);
  // Scroll depth: every entrance carries a slight perspective tilt.
  const from = cfg.type === 'none' ? baseFrom
    : { rotateX: 4 * cfg.intensity, ...baseFrom };
  const threshold = cfg.threshold > 1 ? cfg.threshold / 100 : cfg.threshold;
  const totalDelay = delay + cfg.delay + index * cfg.stagger;
  return (
    <motion.div
      className={className}
      data-anim={cfg.type} data-anim-section={sectionId || undefined}
      data-anim-delay={totalDelay} data-anim-distance={cfg.distance}
      data-anim-stagger={cfg.stagger} data-anim-threshold={threshold}
      data-anim-once={String(cfg.once !== false)} data-anim-intensity={cfg.intensity}
      style={{ transformPerspective: num(asRecord(themeAny(theme).threeD).perspective, 1100) }}
      initial={enabled && cfg.type !== 'none'
        ? { opacity: 0, filter: `blur(${4 * cfg.intensity}px)`, ...from }
        : false}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, rotateX: 0, filter: 'blur(0px)' }}
      viewport={{ once: cfg.once !== false, amount: clamp(threshold, 0.01, 0.9) }}
      transition={{ duration: scaledDuration(theme, cfg.duration * 1.25), delay: totalDelay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Cursor-following luminous glow; fine pointers + motion-enabled only. */
export function CursorGlow({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme) && theme.glowEnabled === true;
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
  const ref = useRef<HTMLDivElement>(null); // inner (transformed); handlers on static outer
  const reduce = useReducedMotion();
  const td = theme ? asRecord(themeAny(theme).threeD) : {};
  const enabled = !reduce && td.performance !== 'low' && (theme ? theme.animationsEnabled && (theme.magneticEnabled ?? true) : true);
  const st = useRef({ raf: 0, tx: 0, ty: 0, cx: 0, cy: 0, rect: null as DOMRect | null, hovering: false });
  const loop = () => {
    const el = ref.current; const s = st.current; if (!el) { s.raf = 0; return; }
    s.cx += (s.tx - s.cx) * 0.18; s.cy += (s.ty - s.cy) * 0.18;
    el.style.transform = `translate3d(${s.cx.toFixed(2)}px, ${s.cy.toFixed(2)}px, 0)`;
    if (s.hovering || Math.abs(s.tx - s.cx) > 0.05 || Math.abs(s.ty - s.cy) > 0.05) s.raf = requestAnimationFrame(loop);
    else { s.raf = 0; el.style.transform = ''; el.style.willChange = ''; }
  };
  const kick = () => { if (!st.current.raf) st.current.raf = requestAnimationFrame(loop); };
  const onEnter = () => { const el = ref.current; if (!enabled || !el || !pointerFine()) return;
    st.current.rect = el.getBoundingClientRect(); st.current.hovering = true; el.style.willChange = 'transform'; };
  const onMove = (e: MouseEvent) => { const s = st.current; if (!enabled || !s.hovering || !s.rect) return;
    s.tx = clamp((e.clientX - s.rect.left - s.rect.width / 2) * 0.16, -6, 6);
    s.ty = clamp((e.clientY - s.rect.top - s.rect.height / 2) * 0.24, -5, 5); kick(); };
  const reset = () => { const s = st.current; s.hovering = false; s.tx = 0; s.ty = 0; s.rect = null; kick(); };
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  return (
    <div onMouseEnter={onEnter} onMouseMove={onMove} onMouseLeave={reset}
      style={{ display: 'inline-block' }}>
      <div ref={ref} style={{ display: 'inline-block' }}>{children}</div>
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
  const ref = useRef<HTMLDivElement>(null); // inner transformed layer; handlers stay on static outer
  const td = asRecord(themeAny(theme).threeD);
  const perfLow = td.performance === 'low' || td.performanceMode === 'low'
    || (typeof navigator !== 'undefined' && ((navigator as any).hardwareConcurrency || 8) <= 2);
  const enabled = useMotionEnabled(theme) && (td.enabled ?? theme.tiltEnabled ?? true)
    && theme.hoverAnimation !== 'none' && !perfLow;
  const perspective = num(td.perspective, 1100);
  const intensity = clamp(num(td.playfulIntensity, 1), 0, 2);
  const rotX = Math.min(6, num(td.rotationX, num(td.maxRotationX, 3.2)) * intensity);
  const rotY = Math.min(7, num(td.rotationY, num(td.maxRotationY, 4)) * intensity);
  const rotZ = num(td.rotationZ, 0);
  const scale = num(td.scale, 1);
  const sensitivity = clamp(num(td.mouseSensitivity, num(td.sensitivity, 1)), 0.1, 2);
  const st = useRef({ raf: 0, tx: 0, ty: 0, cx: 0, cy: 0, px: 50, py: 50, rect: null as DOMRect | null, hovering: false });
  const loop = () => {
    const el = ref.current; const s = st.current;
    if (!el) { s.raf = 0; return; }
    s.cx += (s.tx - s.cx) * 0.14; s.cy += (s.ty - s.cy) * 0.14;
    el.style.transform = `perspective(${perspective}px) rotateX(${s.cx.toFixed(2)}deg) rotateY(${s.cy.toFixed(2)}deg) rotateZ(${rotZ}deg) scale(${scale}) translateZ(0)`;
    // Sheen vars repaint the gradient: only update on a visible change.
    if (Math.abs(s.px - ((s as any).sx ?? -99)) > 1.5 || Math.abs(s.py - ((s as any).sy ?? -99)) > 1.5) {
      (s as any).sx = s.px; (s as any).sy = s.py;
      el.style.setProperty('--tilt-x', `${s.px.toFixed(1)}%`);
      el.style.setProperty('--tilt-y', `${s.py.toFixed(1)}%`);
    }
    if (s.hovering || Math.abs(s.tx - s.cx) > 0.02 || Math.abs(s.ty - s.cy) > 0.02) {
      s.raf = requestAnimationFrame(loop);
    } else {
      s.raf = 0; el.style.transform = ''; el.style.willChange = ''; el.classList.remove('tilt-active');
    }
  };
  const kick = () => { if (!st.current.raf) st.current.raf = requestAnimationFrame(loop); };
  const onEnter = () => {
    const el = ref.current; if (!enabled || !el || !pointerFine()) return;
    st.current.rect = el.getBoundingClientRect(); st.current.hovering = true;
    el.style.willChange = 'transform'; el.style.transition = 'none'; el.classList.add('tilt-active');
  };
  const onMove = (e: MouseEvent) => {
    const s = st.current;
    if (!enabled || !s.hovering || !s.rect) return;
    const px = clamp((e.clientX - s.rect.left) / s.rect.width, 0, 1);
    const py = clamp((e.clientY - s.rect.top) / s.rect.height, 0, 1);
    s.px = px * 100; s.py = py * 100;
    s.tx = (0.5 - py) * rotX * 2 * sensitivity;
    s.ty = (px - 0.5) * rotY * 2 * sensitivity;
    kick();
  };
  const reset = () => {
    const s = st.current; s.hovering = false; s.tx = 0; s.ty = 0; s.rect = null; kick();
  };
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  return (
    <div onMouseEnter={onEnter} onMouseMove={onMove} onMouseLeave={reset}
      data-three-d={enabled ? 'tilt' : 'off'} data-performance={perfLow ? 'low' : 'auto'}
      className={className || ''}>
      <div ref={ref} className="tilt h-full"
        style={{ ['--tilt-depth' as any]: `${num(td.depth, 0)}px` }}>
        {children}
      </div>
    </div>
  );
}

/** Floating geometric shapes (theme.threeD.floatingShapes / shapesEnabled). */
export function FloatingShapes({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const td = asRecord(themeAny(theme).threeD);
  const on = enabled && td.performance !== 'low'
    && (td.floatingShapes === true || td.floating === true || theme.shapesEnabled === true);
  if (!on) return null;
  const count = clamp(Math.round(num(td.shapeCount, 3)), 1, 6);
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

const PARTICLE_COLORS = ['182,194,206', '114,140,165', '177,140,104'];

/**
 * Fixed ambient backdrop: paper-toned gradient mesh, floating outlines and a
 * capped particle field. Pauses when hidden; static when motion is off.
 */
export function AmbientBackground({ theme }: { theme: Theme }) {
  const enabled = useMotionEnabled(theme);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { scrollY } = useScroll();
  const meshY = useTransform(scrollY, [0, 2400], [0, enabled ? 130 : 0]);
  const td = asRecord(themeAny(theme).threeD);
  const perfLow = td.performance === 'low' || td.performanceMode === 'low';
  const particlesOn = enabled && (theme.particlesEnabled ?? true) && !perfLow;
  const aura = asRecord(themeAny(theme).aura);
  const auraOn = aura.enabled !== false;
  const auraIntensity = clamp(num(aura.intensity, 0.65), 0, 1.5);
  const auraSpeed = clamp(num(aura.speed, 1), 0, 3);
  const mx = useMotionValue(0); const my = useMotionValue(0);
  const auraX = useSpring(mx, { stiffness: 28, damping: 18, mass: 0.8 });
  const auraY = useSpring(my, { stiffness: 28, damping: 18, mass: 0.8 });
  useEffect(() => {
    if (!enabled || !auraOn || !pointerFine()) return;
    let raf = 0;
    const onMove = (e: globalThis.MouseEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0;
        mx.set(((e.clientX / window.innerWidth) - 0.5) * 90);
        my.set(((e.clientY / window.innerHeight) - 0.5) * 70);
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, [enabled, auraOn, mx, my]);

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
        a: 0.1 + Math.random() * 0.22,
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
      {auraOn && (
        <motion.div aria-hidden className="aura-bg" style={{
          x: enabled ? auraX : 0, y: enabled ? auraY : 0,
          ['--aura-i' as any]: auraIntensity, ['--aura-speed' as any]: auraSpeed || 0.001,
          ['--aura-1' as any]: str(aura.color1, '#B6C2CE'),
          ['--aura-2' as any]: str(aura.color2, '#728CA5'),
          ['--aura-3' as any]: str(aura.color3, '#B18C68'),
          animationPlayState: enabled && auraSpeed > 0 ? 'running' : 'paused',
        }}>
          <span className="aura-blob aura-blob-1" /><span className="aura-blob aura-blob-2" />
          <span className="aura-blob aura-blob-3" /><span className="aura-blob aura-blob-4" />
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
    <div className={`mx-auto w-full min-w-0 px-5 sm:px-8 ${className}`}
      style={{ maxWidth: 'min(100%, var(--layout-width, var(--container, 1400px)))', marginInline: 'auto', boxSizing: 'border-box', ...style }}>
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
  upsertMeta('name', 'theme-color', str(seo.themeColor, str(settings.themeColor, isLegacyPalette(theme) ? GRAPHITE.bg : str(themeAny(theme).bg, GRAPHITE.bg))));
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
  const color = mapLegacyColor(str(cfg.color, ''), theme) || 'var(--cursor-color, var(--accent))';
  const outline = mapLegacyColor(str(cfg.outline, str(cfg.outlineColor, '')), theme) || 'var(--cursor-outline, var(--accent-2))';
  const trailIntensity = clamp(num(cfg.trailIntensity, mode === 'trail' ? 0.6 : 0), 0, 1);
  const clickFeedback = cfg.clickFeedback === true;
  const speed = clamp(num(cfg.speed, num(theme.cursorSpeed, 1)), 0.2, 3);
  const hoverScale = clamp(num(cfg.hoverScale, num(theme.cursorHoverScale, 1.55)), 1, 3);
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled || !pointerFine()) return;
    // Single rAF lerp loop, plain DOM writes only — no React state on
    // pointermove (the old setState-per-move + framer scale animation
    // re-rendered/flickered whenever the element under the cursor moved).
    const st = {
      raf: 0, tx: -100, ty: -100, x: -100, y: -100,
      scale: 1, targetScale: 1, visible: false, hoverEl: null as Element | null,
      lastTrail: 0,
    };
    const lerpK = clamp(0.24 * speed, 0.08, 0.5);
    const apply = () => {
      const ring = ringRef.current; const dot = dotRef.current; const cross = crossRef.current;
      if (ring) {
        ring.style.transform = `translate3d(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${st.scale.toFixed(3)})`;
        ring.style.opacity = st.visible ? '1' : '0';
      }
      if (dot) {
        dot.style.transform = `translate3d(${st.tx.toFixed(1)}px, ${st.ty.toFixed(1)}px, 0) translate(-50%, -50%)`;
        dot.style.opacity = st.visible ? '1' : '0';
      }
      if (cross) {
        cross.style.transform = `translate3d(${st.tx.toFixed(1)}px, ${st.ty.toFixed(1)}px, 0) translate(-50%, -50%)`;
        cross.style.opacity = st.visible ? '1' : '0';
      }
    };
    const loop = () => {
      st.x += (st.tx - st.x) * lerpK;
      st.y += (st.ty - st.y) * lerpK;
      st.scale += (st.targetScale - st.scale) * 0.18;
      apply();
      if (Math.abs(st.tx - st.x) > 0.1 || Math.abs(st.ty - st.y) > 0.1
        || Math.abs(st.targetScale - st.scale) > 0.002) {
        st.raf = requestAnimationFrame(loop);
      } else { st.raf = 0; st.x = st.tx; st.y = st.ty; st.scale = st.targetScale; apply(); }
    };
    const kick = () => { if (!st.raf) st.raf = requestAnimationFrame(loop); };
    const interactiveSel = 'a, button, input, select, textarea, [role="button"], summary, label';
    const setHover = (el: Element | null) => {
      if (el === st.hoverEl) return; // stable: no scale jitter within one element
      st.hoverEl = el;
      st.targetScale = el ? hoverScale : 1;
      kick();
    };
    const spawn = (cls: string, x: number, y: number, extra: Partial<CSSStyleDeclaration>, life: number) => {
      const layer = layerRef.current; if (!layer) return;
      const span = document.createElement('span');
      span.className = cls; span.setAttribute('aria-hidden', 'true');
      span.style.left = `${x}px`; span.style.top = `${y}px`;
      Object.assign(span.style, extra);
      layer.appendChild(span);
      window.setTimeout(() => span.remove(), life);
    };
    const onMove = (e: globalThis.PointerEvent) => {
      st.tx = e.clientX; st.ty = e.clientY;
      if (!st.visible) { st.visible = true; st.x = st.tx; st.y = st.ty; }
      kick();
      if (trailIntensity > 0) {
        const now = performance.now();
        if (now - st.lastTrail > 90 - trailIntensity * 65) {
          st.lastTrail = now;
          spawn('cursor-trail-dot', e.clientX, e.clientY,
            { background: color, opacity: String(0.35 * trailIntensity + 0.1) }, 520);
        }
      }
    };
    // Hover via pointerover/out with relatedTarget containment, so moving
    // across children of one control (or a tilting/magnetic element shifting
    // under a still cursor) never toggles the ring scale back and forth.
    const onOver = (e: globalThis.PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(interactiveSel) ?? null;
      setHover(el);
    };
    const onOut = (e: globalThis.PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(interactiveSel) ?? null;
      if (!el || el !== st.hoverEl) return;
      const rel = e.relatedTarget as Node | null;
      if (rel && el.contains(rel)) return;
      setHover(rel instanceof Element ? rel.closest(interactiveSel) : null);
    };
    const onDown = (e: globalThis.PointerEvent) => {
      if (!clickFeedback) return;
      spawn('cursor-click-pulse', e.clientX, e.clientY, { borderColor: outline }, 560);
    };
    const onLeave = () => { st.visible = false; setHover(null); apply(); };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(st.raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerout', onOut);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, speed, hoverScale, trailIntensity, clickFeedback, color, outline]);

  if (!enabled) return null;
  const showRing = ['ring', 'ring-dot', 'blend', 'trail'].includes(mode);
  const showDot = ['dot', 'ring-dot', 'ring', 'blend', 'trail'].includes(mode);
  return (
    <>
      <div ref={layerRef} aria-hidden />
      {showRing && (
        <div ref={ringRef} aria-hidden className={`custom-cursor-ring${mode === 'blend' ? ' cursor-blend' : ''}`}
          style={{ width: size, height: size, opacity: 0, borderColor: outline }} />
      )}
      {mode === 'crosshair' && (
        <div ref={crossRef} aria-hidden className="custom-cursor-crosshair"
          style={{ opacity: 0, ['--cursor-color' as any]: color }} />
      )}
      {showDot && (
        <div ref={dotRef} aria-hidden className="custom-cursor-dot"
          style={{ opacity: 0, background: color }} />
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
  const colours = ['var(--accent)', 'var(--accent-2)', 'var(--accent-3, #B18C68)'];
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

/** Integrated skill-category constellation: upright, readable labels in a
 *  shallow perspective tray (replaces the old mirrored-label cube). */
export function SkillCube({ theme, labels }: { theme: Theme; labels: string[] }) {
  const td = asRecord(themeAny(theme).threeD);
  if (td.cube3d === false || td.playfulEnabled === false || !labels.length) return null;
  return (
    <div className="skill-constellation" aria-label="Skill categories">
      {labels.map((label, i) => (
        <span key={label} className="skill-constellation-node"
          style={{ '--node-i': i } as CSSProperties}>
          <span aria-hidden className="skill-constellation-dot" />
          {label}
        </span>
      ))}
    </div>
  );
}

/** Configurable chart from real counts only (theme.customize.graphs):
 *  3D bar / flat bar / line / area / donut, labels, legend, colours,
 *  height, rotation, animation. Accessible list alternative included. */
export function BarChart3D({ data, theme, title }: {
  data: { label: string; value: number }[]; theme: Theme; title: string;
}) {
  const td = asRecord(themeAny(theme).threeD);
  const g = asRecord(asRecord(themeAny(theme).customize).graphs);
  // Canonical graph config is theme.customize.graphs (Admin → Graphs).
  // theme.threeD.graph* is a legacy mirror, read ONLY when graphs is absent,
  // so the two can never disagree on the public site.
  const hasGraphs = Object.keys(g).length > 0;
  const enabled = hasGraphs ? g.enabled !== false : td.graphEnabled !== false;
  if (!enabled || !data.length) return null;
  const type = String(g.type || (td.graphStyle === 'flat' || td.graphStyle === 'outline' ? 'bar' : 'bar3d'));
  const max = Math.max(1, ...data.map((d) => d.value));
  const height = Math.min(420, Math.max(100, num(g.height, num(td.graphHeight, 200))));
  const rotation = num(g.rotation, num(td.graphRotation, 0));
  const custom = Array.isArray(g.colours) && g.colours.length ? g.colours.map(String) : null;
  const colourMode = String(g.colourMode || td.graphColourMode || 'palette');
  const colours = colourMode === 'custom' && custom ? custom
    : colourMode === 'mono' ? ['var(--text)']
    : colourMode === 'accent' ? ['var(--accent)']
    : ['var(--accent)', 'var(--accent-2)', 'var(--accent-3, #B18C68)'];
  const col = (i: number) => colours[i % colours.length];
  const showLabels = g.showLabels !== false; const showValues = g.showValues !== false;
  const legend = g.legend === true;
  const wrap = (inner: ReactNode) => (
    <figure className={`bar3d${g.animation !== false ? ' bar3d-animated' : ''}`} aria-label={title}
      style={rotation ? { transform: `perspective(900px) rotateX(${rotation}deg)` } : undefined}>
      <div role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>{inner}</div>
      {legend && <figcaption className="chart-legend">{data.map((d, i) => (
        <span key={d.label}><i style={{ background: col(i) }} />{d.label}: {d.value}</span>))}</figcaption>}
      <figcaption className="sr-only"><ul>{data.map((d) => <li key={d.label}>{d.label}: {d.value}</li>)}</ul></figcaption>
    </figure>
  );
  if (type === 'line' || type === 'area') {
    const W = 640; const H = 260; const pad = 34;
    const pts = data.map((d, i) => [pad + (data.length === 1 ? (W - 2 * pad) / 2 : i * (W - 2 * pad) / (data.length - 1)),
      H - pad - (d.value / max) * (H - 2 * pad)] as const);
    const line = pts.map((pt) => pt.join(',')).join(' ');
    return wrap(
      <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} style={{ maxHeight: height }} aria-hidden>
        {type === 'area' && <polygon points={`${pad},${H - pad} ${line} ${W - pad},${H - pad}`}
          fill={col(1)} opacity={0.28} />}
        <polyline points={line} fill="none" stroke={col(0)} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map(([x, y], i) => (
          <g key={data[i].label}>
            <circle cx={x} cy={y} r={5} fill={col(i)}><title>{data[i].label}: {data[i].value}</title></circle>
            {showValues && <text x={x} y={y - 12} textAnchor="middle" fill="var(--text)" fontSize={13}>{data[i].value}</text>}
            {showLabels && <text x={x} y={H - 8} textAnchor="middle" fill="var(--muted)" fontSize={12}>{data[i].label.slice(0, 16)}</text>}
          </g>
        ))}
      </svg>);
  }
  if (type === 'donut') {
    const total = Math.max(1, data.reduce((a, d) => a + d.value, 0));
    const R = 84; const C = 2 * Math.PI * R; let acc = 0;
    return wrap(
      <svg className="chart-svg" viewBox="0 0 260 260" style={{ maxHeight: height, maxWidth: height, marginInline: 'auto' }} aria-hidden>
        {data.map((d, i) => {
          const frac = d.value / total; const dash = `${Math.max(0, frac * C - 3)} ${C}`;
          const el = <circle key={d.label} cx={130} cy={130} r={R} fill="none" stroke={col(i)} strokeWidth={34}
            strokeDasharray={dash} strokeDashoffset={-acc * C} transform="rotate(-90 130 130)">
            <title>{d.label}: {d.value}</title></circle>;
          acc += frac; return el;
        })}
        <text x={130} y={126} textAnchor="middle" fill="var(--text)" fontSize={30} fontWeight={700}>{total}</text>
        <text x={130} y={150} textAnchor="middle" fill="var(--muted)" fontSize={12}>total</text>
      </svg>);
  }
  const flat = type === 'bar' || td.performance === 'low';
  return wrap(
    <div className="bar3d-stage" style={{ minHeight: height }}>
      {data.map((d, i) => (
        <div key={d.label} className="bar3d-col" title={`${d.label}: ${d.value}`}>
          {showValues && <span className="bar3d-value">{d.value}</span>}
          <span className="bar3d-track">
            <span className={`bar3d-bar${flat ? ' is-flat' : ''}`} style={{
              height: `${Math.max(4, (d.value / max) * 100)}%`,
              background: `linear-gradient(180deg, color-mix(in srgb, ${col(i)} 72%, #fff), ${col(i)})`,
            }} />
          </span>
          {showLabels && <span className="bar3d-label">{d.label}</span>}
        </div>
      ))}
    </div>);
}
export { BarChart3D as Chart };
