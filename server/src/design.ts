/**
 * Paper & Ink design tokens (designVersion 7) — warm cream paper, near-black
 * ink, vermilion, deep teal and mustard. Light by default; every text colour
 * meets WCAG AA on the cream background. The previous Editorial Clay & Sage
 * palette remains available as an admin preset (client/src/lib/presets.ts);
 * untouched V6 defaults migrate here, admin-chosen colours are preserved.
 */
const inter = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const spaceGrotesk = "'Space Grotesk', 'Inter', system-ui, sans-serif";

export const PAPER_INK_THEME = {
  designVersion: 7,
  colorPreset: 'paper-ink',
  typographyPreset: 'editorial',
  fontFamily: inter,
  headingFont: spaceGrotesk,
  displayFont: spaceGrotesk,
  navFont: inter,
  buttonFont: inter,
  baseFontSize: 16, headingSize: 52, mobileHeadingSize: 36, tabletHeadingSize: 44,
  mobileBaseFontSize: 15, tabletBaseFontSize: 16,
  fontWeight: 400, headingFontWeight: 600, lineHeight: 1.65, letterSpacing: -0.2,
  textAlign: 'left', textTransform: 'none', textDecoration: 'none', textOpacity: 1,
  bg: '#F4EFE6', bgSecondary: '#EDE4D3', sectionBg: '#EDE4D3',
  accent: '#B63A1F', accent2: '#14665A', accent3: '#8A5F0E',
  text: '#1A1D21', muted: '#5C5548', card: '#FFFDF8', border: '#D8CDB8',
  buttonBg: '#B63A1F', buttonText: '#FFFDF8', hoverColor: '#93300F',
  shadowColor: 'rgba(26,29,33,0.18)',
  gradientFrom: '#B63A1F', gradientTo: '#8A5F0E', gradientAngle: 135,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 16, gridColumns: 2,
  glassOpacity: 0.92, blurIntensity: 6, glowIntensity: 0.03, particleDensity: 0.25, shadowIntensity: 0.22,
  transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out',
  scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  animationDelay: 0, animationDistance: 24, staggerInterval: 0.08,
  scrollThreshold: 0.15, animationOnce: true, animationIntensity: 1,
  perSectionAnimation: {} as Record<string, unknown>,
  elementAnimations: {} as Record<string, unknown>,
  animationPresets: [] as unknown[],
  savedAnimationPresets: [] as unknown[],
  palettes: [] as unknown[],
  sectionPalettes: {} as Record<string, unknown>,
  sectionColors: {} as Record<string, unknown>,
  sectionStyles: {} as Record<string, unknown>,
  typographyPresets: [] as unknown[],
  savedTypographyPresets: [] as unknown[],
  particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
  cursorEnabled: true, cursorSize: 36, cursorStyle: 'ring',
  cursorSpeed: 1, cursorHoverScale: 1.55,
  cursor: {
    enabled: true, mode: 'ring', style: 'ring',
    color: '#B63A1F', outline: '#B63A1F', size: 36, speed: 1, hoverScale: 1.55,
    trailIntensity: 0, clickFeedback: true,
  },
  threeD: {
    enabled: false, perspective: 1000, rotationIntensity: 1,
    rotateX: 0, rotateY: 0, rotateZ: 0, scale: 1, speed: 1,
    floatingIntensity: 0.5, mouseSensitivity: 0.5,
    lightingDirection: 'top-left', shadowIntensity: 0.35,
    depth: 24, duration: 0.6, performance: 'balanced',
    playfulEnabled: true, idCardFlip: true, floatingShapes: true, projectFan: true, wheelDepth: true, certLift: true, buttonPress: true, scrollReveal3d: true, mouseParallax: true, confetti: true, playfulIntensity: 0.7, cube3d: true, paperStack: true, timelineFlip: true, ticketFold: true, footerMonogram: true, scrollRing: true, galleryCarousel: false, graphEnabled: true, graphStyle: 'paper', graphHeight: 180, graphRotation: -8, graphColourMode: 'palette',
  },
  layout: {
    sectionPadding: 112, sectionMargin: 0, sectionWidth: 1200,
    alignment: 'left', cardLayout: 'grid', customSections: [] as unknown[],
  },
  seo: {
    title: 'Aranyan T. — Building Intelligent Systems',
    description: 'Portfolio of Aranyan T., B.Tech CSE (Big Data Analytics) student at SRM Institute of Science and Technology, Tiruchirappalli, working across AI/ML, big data and software development.',
    ogTitle: 'Aranyan T. — Building Intelligent Systems',
    ogDescription: 'AI/ML, big data and software development portfolio of Aranyan T. (SRM Tiruchirappalli, expected 2027).',
    ogImageUrl: '', faviconUrl: '',
  },
  settings: {
    siteTitle: 'Aranyan T.', navEnabled: true,
    footerText: 'Aranyan T. — Building intelligent systems.',
    reducedMotion: false, performanceMode: false,
    accessibility: { highContrast: false, largeText: false, focusVisible: true },
  },
  resume: {
    url: '/resumes/Aranyan-T-SDE.pdf', buttonText: 'Download Resume PDF',
    placement: 'footer', enabled: true,
  },
  heroSize: 125, buttonStyle: 'solid', buttonRadius: 10, borderWidth: 1,
  heroAnimation: 'chars',
  imageBlendEnabled: true, imageBlendOpacity: 0.12, imageBlendPosition: 86, imageBlendSize: 46,
  idCardEnabled: true, idCardTilt: 6, photoUrl: '', photoZoom: 1, photoFocalX: 50, photoFocalY: 20, photoGrayscale: 0, photoRotate: 0, photoBrightness: 1, photoContrast: 1, photoSaturation: 1, pageTransitionStyle: 'mask',
  skillsWheelEnabled: true, skillsWheelSpeed: 1, skillsWheelDirection: 'clockwise',
  terminalEnabled: true, marqueeEnabled: true, marqueeSpeed: 1, magneticEnabled: true, scrollProgressEnabled: true,
};

/** Current default theme, kept under its historical name for existing imports. */
export const EDITORIAL_THEME = PAPER_INK_THEME;
export const DEFAULT_THEME = PAPER_INK_THEME;
/** Back-compat alias (seedData/tests import V3_THEME). */
export const V3_THEME = PAPER_INK_THEME;

/** Untouched V6 Editorial Clay & Sage defaults, for upgrade detection. */
const CLAY_DEFAULTS: Record<string, unknown> = {
  bg: '#101613', bgSecondary: '#171F1A', accent: '#E08A63', accent2: '#A9C29A', accent3: '#D6B47C',
  text: '#F2EDE4', muted: '#C9C0AC', card: '#1C2620', border: '#35443A',
  gradientFrom: '#C96F4A', gradientTo: '#C9A86A', gradientAngle: 135,
  glassOpacity: 0.9, blurIntensity: 8, glowIntensity: 0.04, particleDensity: 0.35, shadowIntensity: 0.35,
};
/** Untouched V5 charcoal defaults. */
const CHARCOAL_DEFAULTS: Record<string, unknown> = {
  bg: '#0B0D10', bgSecondary: '#12151A', accent: '#C7CBD1', accent2: '#B08D57', accent3: '#8A8F98',
  text: '#F4F4F5', muted: '#A1A1AA', card: '#191D23', border: '#292D34',
  gradientFrom: '#2A2E35', gradientTo: '#171A1F',
};
/** Untouched V3 (electric violet/cyan) defaults. */
const V3_DEFAULTS: Record<string, unknown> = {
  bg: '#090B10', bgSecondary: '#111622', accent: '#8B5CF6', accent2: '#22D3EE',
  text: '#F1F5F9', muted: '#94A3B8', card: '#191F2D', border: 'rgba(139,92,246,0.2)',
  gradientFrom: '#8B5CF6', gradientTo: '#22D3EE', glowIntensity: 0.5, particleDensity: 1,
};
const V4_DEFAULTS: Record<string, unknown> = {
  fontFamily: inter, headingFont: inter,
  bg: '#081114', bgSecondary: '#0C1A1E', accent: '#2DD4BF', accent2: '#8B9DFF', accent3: '#EFC27F',
  text: '#F2F0E9', muted: '#B7C4C0', card: '#122227', border: 'rgba(45,212,191,0.32)',
  gradientFrom: '#2DD4BF', gradientTo: '#8B9DFF', cardRadius: 18,
  glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.75, particleDensity: 1.2,
  particlesEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
};
const PALETTE_KEYS = [
  'fontFamily', 'headingFont', 'baseFontSize', 'headingSize', 'letterSpacing', 'bg', 'bgSecondary',
  'accent', 'accent2', 'accent3', 'text', 'muted', 'card', 'border', 'gradientFrom', 'gradientTo', 'cardRadius',
] as const;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Deep-merge overrides onto defaults: plain objects merge recursively (nested
 *  studio objects gain missing sub-fields); arrays/scalars replace outright. */
export function deepMergeTheme(
  defaults: Record<string, unknown>,
  overrides: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...defaults };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    const base = defaults[key];
    out[key] = isPlainObject(base) && isPlainObject(value) ? deepMergeTheme(base, value) : value;
  }
  return out;
}


/**
 * Known historical palettes (old defaults AND old admin presets). A stored
 * theme whose bg/accent/text match one of these families is preset-derived,
 * not a deliberate custom design — e.g. a deployed DB still carrying the old
 * purple/violet preset must not override the Paper & Ink default forever.
 * Such themes get their whole palette replaced on read (draft + published);
 * colours matching no known family are treated as truly custom and kept.
 */
const KNOWN_PALETTE_FAMILIES: { name: string; bg: string; accent: string; text: string }[] = [
  { name: 'editorial-clay-sage', bg: '#101613', accent: '#E08A63', text: '#F2EDE4' },
  { name: 'charcoal-cinematic', bg: '#0B0D10', accent: '#C7CBD1', text: '#F4F4F5' },
  { name: 'vibrant-coastal', bg: '#081114', accent: '#2DD4BF', text: '#F2F0E9' },
  { name: 'cyan-abyss', bg: '#050A12', accent: '#22D3EE', text: '#EAF6FF' },
  { name: 'violet-mono', bg: '#0B0714', accent: '#A78BFA', text: '#F3EFFF' },
  { name: 'midnight-neon', bg: '#090B10', accent: '#8B5CF6', text: '#F1F5F9' },
  { name: 'coastal-dusk', bg: '#0F1416', accent: '#6FA8A0', text: '#E8E6DF' },
  // Lavender/purple variants seen in older deployed themes.
  { name: 'lavender-dark', bg: '#0B0714', accent: '#8B5CF6', text: '#F3EFFF' },
  { name: 'lavender-dark-2', bg: '#090B10', accent: '#A78BFA', text: '#F1F5F9' },
];

const normColor = (v: unknown): string => (typeof v === 'string' ? v.trim().toLowerCase() : '');

/** Name of the known palette family this theme derives from, if any.
 *  Requires at least two of bg/accent/text to match exactly (case-insensitive),
 *  so a single coincidentally-equal custom colour is never enough. */
export function knownPaletteFamily(theme: Record<string, unknown>): string | null {
  for (const fam of KNOWN_PALETTE_FAMILIES) {
    const matches = [normColor(theme.bg) === normColor(fam.bg),
      normColor(theme.accent) === normColor(fam.accent),
      normColor(theme.text) === normColor(fam.text)].filter(Boolean).length;
    if (matches >= 2) return fam.name;
  }
  return null;
}

const PALETTE_REPLACE_KEYS = [
  'bg', 'bgSecondary', 'sectionBg', 'accent', 'accent2', 'accent3', 'text', 'muted',
  'card', 'border', 'buttonBg', 'buttonText', 'hoverColor', 'shadowColor',
  'gradientFrom', 'gradientTo', 'gradientAngle',
  'glassOpacity', 'blurIntensity', 'glowIntensity', 'particleDensity', 'shadowIntensity',
  'particlesEnabled', 'tiltEnabled', 'glowEnabled', 'shapesEnabled', 'cardRadius',
] as const;

const paper = PAPER_INK_THEME as unknown as Record<string, unknown>;

/**
 * Backward-compatible upgrade to Paper & Ink (designVersion 7):
 * - V3–V6: fields still at untouched defaults of that version move to Paper
 *   & Ink; any colour the admin actually chose is preserved.
 * - Pre-V3: adopts the full Paper & Ink palette/typography/radius, keeping
 *   layout/animation choices.
 * - V7+: only gains missing fields (deep-merged nested studio objects).
 */
export function normalizeTheme(input: unknown): Record<string, unknown> {
  const theme = (isPlainObject(input) ? input : {}) as Record<string, unknown>;
  const version = Number(theme.designVersion) || 0;
  if (version >= 7) {
    // Retire the old strong hero-blend defaults (ghost portrait behind the
    // ID card): only exact untouched defaults move to the faint wash.
    const t7: Record<string, unknown> = { ...theme };
    if (t7.imageBlendOpacity === 0.32) t7.imageBlendOpacity = paper.imageBlendOpacity;
    if (t7.imageBlendPosition === 78) t7.imageBlendPosition = paper.imageBlendPosition;
    if (t7.imageBlendSize === 62) t7.imageBlendSize = paper.imageBlendSize;
    return deepMergeTheme(paper, t7);
  }

  const migrated: Record<string, unknown> = { ...theme, designVersion: 7 };
  const adoptUntouched = (defaults: Record<string, unknown>) => {
    for (const [key, oldDefault] of Object.entries(defaults)) {
      if (theme[key] === oldDefault && key in paper) migrated[key] = paper[key];
    }
  };

  // Preset-derived old palette (any pre-V7 version): replace the whole
  // palette + effects with Paper & Ink, keeping layout/animation/typography
  // choices. This is what makes Paper & Ink actually go live on a deployed
  // database whose published theme still holds e.g. the purple preset.
  // (V7 themes are exempt above: applying Clay & Sage from the new preset
  // list is a deliberate current choice and is preserved.)
  if (knownPaletteFamily(theme)) {
    for (const key of PALETTE_REPLACE_KEYS) migrated[key] = paper[key];
    migrated.colorPreset = 'paper-ink';
    const cursor = isPlainObject(theme.cursor) ? theme.cursor : {};
    migrated.cursor = { ...cursor, color: PAPER_INK_THEME.cursor.color, outline: PAPER_INK_THEME.cursor.outline };
    return deepMergeTheme(paper, migrated);
  }

  if (version === 6) {
    adoptUntouched(CLAY_DEFAULTS);
    // Studio colour fields did not exist in V6; derive them from an
    // admin-recoloured site instead of forcing vermilion on it.
    if (migrated.accent !== paper.accent && typeof migrated.accent === 'string') {
      migrated.buttonBg = migrated.accent;
      migrated.hoverColor = migrated.accent;
    }
    if (migrated.bgSecondary !== paper.bgSecondary) migrated.sectionBg = migrated.bgSecondary;
  } else if (version === 5) {
    adoptUntouched(CHARCOAL_DEFAULTS);
  } else if (version === 3 || version === 4) {
    adoptUntouched(version === 4 ? V4_DEFAULTS : V3_DEFAULTS);
    if (version === 4 && theme.headingFont === V4_DEFAULTS.headingFont) migrated.headingFont = PAPER_INK_THEME.headingFont;
  } else {
    for (const key of PALETTE_KEYS) migrated[key] = paper[key];
    migrated.particlesEnabled = PAPER_INK_THEME.particlesEnabled;
    migrated.tiltEnabled = PAPER_INK_THEME.tiltEnabled;
    migrated.glowEnabled = PAPER_INK_THEME.glowEnabled;
    migrated.shapesEnabled = PAPER_INK_THEME.shapesEnabled;
  }
  return deepMergeTheme(paper, migrated);
}
