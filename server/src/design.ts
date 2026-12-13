/**
 * Editorial Clay & Sage design tokens — deep green-charcoal ink, warm cream,
 * terracotta clay, sage and brass. No neon; text colours meet WCAG AA.
 */
export const EDITORIAL_THEME = {
  designVersion: 6,
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  baseFontSize: 16, headingSize: 52, fontWeight: 400, headingFontWeight: 600, lineHeight: 1.65, letterSpacing: -0.2,
  bg: '#101613', bgSecondary: '#171F1A', accent: '#E08A63', accent2: '#A9C29A', accent3: '#D6B47C',
  text: '#F2EDE4', muted: '#C9C0AC', card: '#1C2620', border: '#35443A',
  gradientFrom: '#C96F4A', gradientTo: '#C9A86A', gradientAngle: 135,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 16, gridColumns: 2,
  glassOpacity: 0.9, blurIntensity: 8, glowIntensity: 0.04, particleDensity: 0.35, shadowIntensity: 0.35,
  transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out',
  scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
  cursorEnabled: true, cursorSize: 36, cursorStyle: 'ring',
  heroSize: 125, buttonStyle: 'solid', buttonRadius: 10, borderWidth: 1,
  cursorSpeed: 1, cursorHoverScale: 1.55, heroAnimation: 'chars',
  imageBlendEnabled: true, imageBlendOpacity: 0.32, imageBlendPosition: 78, imageBlendSize: 62,
  idCardEnabled: true, idCardTilt: 6, pageTransitionStyle: 'mask',
  skillsWheelEnabled: true, skillsWheelSpeed: 1, skillsWheelDirection: 'clockwise',
  terminalEnabled: true, marqueeEnabled: true, marqueeSpeed: 1, magneticEnabled: true, scrollProgressEnabled: true,
} as const;

/** Back-compat alias (seedData imports V3_THEME). */
export const V3_THEME = EDITORIAL_THEME;

/** Untouched V5 charcoal defaults, for upgrade detection. */
const CHARCOAL_DEFAULTS: Record<string, unknown> = {
  bg: '#0B0D10', bgSecondary: '#12151A', accent: '#C7CBD1', accent2: '#B08D57', accent3: '#8A8F98',
  text: '#F4F4F5', muted: '#A1A1AA', card: '#191D23', border: '#292D34',
  gradientFrom: '#2A2E35', gradientTo: '#171A1F',
};

/** Untouched V3 (electric violet/cyan) defaults, for upgrade detection. */
const V3_DEFAULTS: Record<string, unknown> = {
  bg: '#090B10', bgSecondary: '#111622', accent: '#8B5CF6', accent2: '#22D3EE',
  text: '#F1F5F9', muted: '#94A3B8', card: '#191F2D', border: 'rgba(139,92,246,0.2)',
  gradientFrom: '#8B5CF6', gradientTo: '#22D3EE', glowIntensity: 0.5, particleDensity: 1,
};

const PALETTE_KEYS = [
  'fontFamily','headingFont','baseFontSize','headingSize','letterSpacing','bg','bgSecondary',
  'accent','accent2','accent3','text','muted','card','border','gradientFrom','gradientTo','cardRadius',
] as const;

/**
 * Backward-compatible upgrade:
 * - Pre-V3 themes adopt the vibrant coastal palette/typography/radius,
 *   keeping the owner's layout/animation choices.
 * - V3 themes: fields still at untouched V3 defaults move to the vibrant
 *   coastal values; any colour the admin actually chose is preserved.
 * - Current themes only gain missing fields.
 */
const V4_DEFAULTS: Record<string, unknown> = {
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  bg: '#081114', bgSecondary: '#0C1A1E', accent: '#2DD4BF', accent2: '#8B9DFF', accent3: '#EFC27F',
  text: '#F2F0E9', muted: '#B7C4C0', card: '#122227', border: 'rgba(45,212,191,0.32)',
  gradientFrom: '#2DD4BF', gradientTo: '#8B9DFF', cardRadius: 18,
  glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.75, particleDensity: 1.2,
  particlesEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
};

export function normalizeTheme(input: unknown): Record<string, unknown> {
  const theme = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const version = Number(theme.designVersion) || 0;
  if (version >= 6) return { ...EDITORIAL_THEME, ...theme };
  const upgraded: Record<string, unknown> = { ...EDITORIAL_THEME, ...theme, designVersion: 6 };
  if (version === 5) {
    for (const [key, oldDefault] of Object.entries(CHARCOAL_DEFAULTS)) {
      if (theme[key] === oldDefault) upgraded[key] = EDITORIAL_THEME[key as keyof typeof EDITORIAL_THEME];
    }
    return upgraded;
  }
  // Fields still at untouched old defaults adopt charcoal V3; admin-chosen
  // values are preserved. Pre-V3 themes adopt the full palette.
  if (version === 3 || version === 4) {
    const defaults = version === 4 ? V4_DEFAULTS : V3_DEFAULTS;
    for (const [key, oldDefault] of Object.entries(defaults)) {
      if (theme[key] === oldDefault) upgraded[key] = EDITORIAL_THEME[key as keyof typeof EDITORIAL_THEME];
    }
    if (version === 4 && theme.headingFont === V4_DEFAULTS.headingFont) upgraded.headingFont = EDITORIAL_THEME.headingFont;
  } else {
    for (const key of PALETTE_KEYS) upgraded[key] = EDITORIAL_THEME[key];
    upgraded.particlesEnabled = EDITORIAL_THEME.particlesEnabled;
    upgraded.tiltEnabled = EDITORIAL_THEME.tiltEnabled;
    upgraded.glowEnabled = EDITORIAL_THEME.glowEnabled;
    upgraded.shapesEnabled = EDITORIAL_THEME.shapesEnabled;
  }
  return upgraded;
}
