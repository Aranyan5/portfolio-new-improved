/**
 * V3 charcoal design tokens — premium minimal cinematic graphite palette.
 * Restrained silver/bronze accents; text colours meet WCAG AA on bg/card.
 */
export const V3_THEME = {
  designVersion: 5,
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  baseFontSize: 16, headingSize: 52, fontWeight: 400, headingFontWeight: 600, lineHeight: 1.65, letterSpacing: -0.2,
  bg: '#0B0D10', bgSecondary: '#12151A', accent: '#C7CBD1', accent2: '#B08D57', accent3: '#8A8F98',
  text: '#F4F4F5', muted: '#A1A1AA', card: '#191D23', border: '#292D34',
  gradientFrom: '#2A2E35', gradientTo: '#171A1F', gradientAngle: 135,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 16, gridColumns: 2,
  glassOpacity: 0.9, blurIntensity: 8, glowIntensity: 0.08, particleDensity: 0.35, shadowIntensity: 0.35,
  transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out',
  scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
  cursorEnabled: true, cursorSize: 36, cursorStyle: 'ring',
} as const;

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
  if (version >= 5) return { ...V3_THEME, ...theme };
  const upgraded: Record<string, unknown> = { ...V3_THEME, ...theme, designVersion: 5 };
  // Fields still at untouched old defaults adopt charcoal V3; admin-chosen
  // values are preserved. Pre-V3 themes adopt the full palette.
  if (version === 3 || version === 4) {
    const defaults = version === 4 ? V4_DEFAULTS : V3_DEFAULTS;
    for (const [key, oldDefault] of Object.entries(defaults)) {
      if (theme[key] === oldDefault) upgraded[key] = V3_THEME[key as keyof typeof V3_THEME];
    }
    if (version === 4 && theme.headingFont === V4_DEFAULTS.headingFont) upgraded.headingFont = V3_THEME.headingFont;
  } else {
    for (const key of PALETTE_KEYS) upgraded[key] = V3_THEME[key];
    upgraded.particlesEnabled = V3_THEME.particlesEnabled;
    upgraded.tiltEnabled = V3_THEME.tiltEnabled;
    upgraded.glowEnabled = V3_THEME.glowEnabled;
    upgraded.shapesEnabled = V3_THEME.shapesEnabled;
  }
  return upgraded;
}
