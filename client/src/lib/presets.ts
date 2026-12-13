import type { Theme } from './types';

/** Admin Studio presets. Applying one writes the token set into the draft
 *  theme (undoable; publish to go live). Every colour preset is
 *  designVersion 8 so the server/client migration never overrides a deliberate
 *  choice, and text/muted/accent colours are chosen for WCAG AA on `bg`. */
export interface DesignPreset { id: string; name: string; blurb: string; theme: Partial<Theme> }
export interface TypographyPreset { id: string; name: string; blurb: string; theme: Partial<Theme> }
export interface AnimationPreset { id: string; name: string; blurb: string; theme: Partial<Theme> }

const inter = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const spaceGrotesk = "'Space Grotesk', 'Inter', system-ui, sans-serif";
const fraunces = "'Fraunces', Georgia, 'Times New Roman', serif";
const sora = "'Sora', 'Inter', system-ui, sans-serif";
const manrope = "'Manrope', 'Inter', system-ui, sans-serif";
const dmSans = "'DM Sans', 'Inter', system-ui, sans-serif";

type Palette = Pick<Theme, 'bg' | 'bgSecondary' | 'accent' | 'accent2' | 'accent3' | 'text' | 'muted' | 'card' | 'border' | 'gradientFrom' | 'gradientTo'> &
  Partial<Theme>;

const colorPreset = (
  id: string, name: string, blurb: string, p: Palette,
): DesignPreset => ({
  id, name, blurb,
  theme: {
    designVersion: 11, colorPreset: id,
    sectionBg: p.bgSecondary, buttonBg: p.accent, buttonText: p.card,
    hoverColor: p.accent, shadowColor: 'rgba(26,29,33,0.18)',
    gradientAngle: 135, cardRadius: 16, glassOpacity: 0.92, blurIntensity: 6,
    glowIntensity: 0.03, particleDensity: 0.25, shadowIntensity: 0.22, transitionSpeed: 350,
    animationPreset: 'cinematic', scrollAnimation: 'fade-up', animationsEnabled: true,
    particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
    cursor: { color: p.accent, outline: p.accent },
    ...p,
  },
});

export const DESIGN_PRESETS: DesignPreset[] = [
  colorPreset('graphite-3d', 'Graphite 3D (default)', 'Immersive graphite, silver, slate and restrained bronze', {
    fontFamily: inter, headingFont: spaceGrotesk, displayFont: spaceGrotesk, navFont: inter, buttonFont: inter,
    baseFontSize: 16, headingSize: 52, headingFontWeight: 600, letterSpacing: -0.2,
    bg: '#0B0E12', bgSecondary: '#131820', sectionBg: '#131820',
    accent: '#B6C2CE', accent2: '#728CA5', accent3: '#B18C68',
    text: '#F3F4F2', muted: '#A8B0B9', card: '#1B222C', border: '#2A333F',
    buttonBg: '#C9D2DC', buttonText: '#0B0E12', hoverColor: '#DCE4EC',
    gradientFrom: '#B6C2CE', gradientTo: '#728CA5',
    shadowColor: 'rgba(0,0,0,0.55)', glassOpacity: 0.82, blurIntensity: 14,
    glowIntensity: 0.05, particleDensity: 0.6, shadowIntensity: 0.45,
    particlesEnabled: true, tiltEnabled: true, idCardEnabled: true, imageBlendEnabled: true, shapesEnabled: false,
    aura: { enabled: true, intensity: 0.65, speed: 1, color1: '#B6C2CE', color2: '#728CA5', color3: '#B18C68' },
    scene3d: { enabled: false, quality: 'auto', speed: 1, rotation: 1, easing: 'ease-out',
      mouseParallax: true, scrollCamera: true, hover: true, clickImpulse: true,
      particles: { enabled: true, count: 850, color: '#B6C2CE', size: 0.035, opacity: 0.5 },
      grid: { enabled: true, color: '#2A333F', opacity: 0.16 },
      lights: { intensity: 1, shadow: true, reflection: 0.85 },
      camera: { position: [0, 0.15, 7.2], fov: 42, movement: 0.7 } },
    sound: { enabled: true, theme: 'minecraft', defaultVolume: 0.65, ambient: true, uiSounds: true },
  }),
  colorPreset('paper-ink', 'Paper & Ink', 'Warm cream paper, ink, vermilion, deep teal and mustard', {
    fontFamily: inter, headingFont: spaceGrotesk, displayFont: spaceGrotesk, navFont: inter, buttonFont: inter,
    baseFontSize: 16, headingSize: 52, headingFontWeight: 600, letterSpacing: -0.2,
    bg: '#F4EFE6', bgSecondary: '#EDE4D3', sectionBg: '#EDE4D3',
    accent: '#B63A1F', accent2: '#14665A', accent3: '#8A5F0E',
    text: '#1A1D21', muted: '#5C5548', card: '#FFFDF8', border: '#D8CDB8',
    buttonBg: '#B63A1F', buttonText: '#FFFDF8', hoverColor: '#93300F',
    gradientFrom: '#B63A1F', gradientTo: '#8A5F0E',
  }),
  colorPreset('modern-editorial', 'Modern Editorial', 'Soft ivory, charcoal ink and a rust accent', {
    headingFont: fraunces, displayFont: fraunces,
    bg: '#FAF7F2', bgSecondary: '#F0E9DE', accent: '#9A3412', accent2: '#175E63', accent3: '#7C5C10',
    text: '#171717', muted: '#59524A', card: '#FFFFFF', border: '#DDD3C3',
    buttonText: '#FFFFFF', hoverColor: '#7C2A0E', gradientFrom: '#9A3412', gradientTo: '#7C5C10',
  }),
  colorPreset('swiss-minimal', 'Swiss Minimal', 'White, black and signal red — grid first, no decoration', {
    headingFont: inter, displayFont: inter, cardRadius: 2, letterSpacing: -0.4,
    bg: '#FFFFFF', bgSecondary: '#F4F4F4', accent: '#C8102E', accent2: '#111111', accent3: '#595959',
    text: '#111111', muted: '#525252', card: '#F7F7F7', border: '#D9D9D9',
    buttonText: '#FFFFFF', hoverColor: '#9E0C24', gradientFrom: '#C8102E', gradientTo: '#111111',
    meshEnabled: false, glassOpacity: 1, blurIntensity: 0, shadowIntensity: 0.08,
  }),
  colorPreset('dark-graphite', 'Dark Graphite', 'Graphite surfaces, warm amber and cool silver', {
    bg: '#121417', bgSecondary: '#171A1F', accent: '#E0A458', accent2: '#9FB4C7', accent3: '#C9C2B4',
    text: '#F2F2F0', muted: '#B8BCC2', card: '#1B1E23', border: '#2E333B',
    buttonText: '#17130C', hoverColor: '#C98F3E', gradientFrom: '#E0A458', gradientTo: '#9FB4C7',
    shadowColor: 'rgba(0,0,0,0.45)',
  }),
  colorPreset('warm-minimal', 'Warm Minimal', 'Pale apricot paper with clay and olive', {
    bg: '#FBF3E7', bgSecondary: '#F3E4CF', accent: '#A63D1F', accent2: '#556B2F', accent3: '#8A5A12',
    text: '#2B2118', muted: '#66584A', card: '#FFFDF8', border: '#E3D2B8',
    buttonText: '#FFFDF8', hoverColor: '#863116', gradientFrom: '#A63D1F', gradientTo: '#8A5A12',
  }),
  colorPreset('earthy-creative', 'Earthy Creative', 'Sand, moss green and terracotta', {
    headingFont: fraunces, displayFont: fraunces,
    bg: '#F1EAD9', bgSecondary: '#E4D8BE', accent: '#9C4221', accent2: '#3F6212', accent3: '#8A5A12',
    text: '#26301F', muted: '#55604A', card: '#FBF7EC', border: '#D6C7A8',
    buttonText: '#FBF7EC', hoverColor: '#7E3419', gradientFrom: '#9C4221', gradientTo: '#3F6212',
  }),
  colorPreset('monochrome', 'Monochrome', 'Black, white and greys only', {
    bg: '#F5F5F4', bgSecondary: '#E7E5E4', accent: '#111111', accent2: '#404040', accent3: '#595959',
    text: '#111111', muted: '#525252', card: '#FFFFFF', border: '#D4D4D4',
    buttonText: '#FFFFFF', hoverColor: '#404040', gradientFrom: '#111111', gradientTo: '#525252',
    meshEnabled: false,
  }),
  colorPreset('midnight-slate', 'Midnight Slate', 'Deep slate blue with amber and muted sea-glass', {
    bg: '#0F172A', bgSecondary: '#131E36', accent: '#F0B429', accent2: '#8FC1B5', accent3: '#E5C07B',
    text: '#F1F5F9', muted: '#B6C2D2', card: '#16213A', border: '#2A3A55',
    buttonText: '#1A1405', hoverColor: '#D99A16', gradientFrom: '#F0B429', gradientTo: '#8FC1B5',
    shadowColor: 'rgba(0,0,0,0.5)',
  }),
  colorPreset('editorial-clay-sage', 'Editorial Clay & Sage', 'Green-charcoal ink, warm cream, terracotta, sage and brass', {
    bg: '#101613', bgSecondary: '#171F1A', accent: '#E08A63', accent2: '#A9C29A', accent3: '#D6B47C',
    text: '#F2EDE4', muted: '#C9C0AC', card: '#1C2620', border: '#35443A',
    buttonText: '#1C2620', hoverColor: '#C96F4A', gradientFrom: '#C96F4A', gradientTo: '#C9A86A',
    glassOpacity: 0.9, blurIntensity: 8, glowIntensity: 0.04, particleDensity: 0.35, shadowIntensity: 0.35,
    shadowColor: 'rgba(0,0,0,0.45)',
  }),
  colorPreset('charcoal', 'Charcoal', 'Graphite, silver and restrained bronze', {
    bg: '#0B0D10', bgSecondary: '#12151A', accent: '#C7CBD1', accent2: '#B08D57', accent3: '#A8ADB5',
    text: '#F4F4F5', muted: '#B4B4BC', card: '#191D23', border: '#292D34',
    buttonText: '#0B0D10', hoverColor: '#B08D57', gradientFrom: '#2A2E35', gradientTo: '#171A1F',
    shadowColor: 'rgba(0,0,0,0.5)',
  }),
  {
    id: 'custom', name: 'Custom', blurb: 'Keep your own colours — edit every token by hand',
    theme: { designVersion: 11, colorPreset: 'custom' },
  },
];
/** Alias: these are the Admin Studio colour presets. */
export const COLOR_PRESETS = DESIGN_PRESETS;

const typePreset = (
  id: string, name: string, blurb: string, theme: Partial<Theme>,
): TypographyPreset => ({ id, name, blurb, theme: { typographyPreset: id, ...theme } });

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
  typePreset('editorial', 'Editorial', 'Fraunces serif display with Inter body', {
    fontFamily: inter, headingFont: fraunces, displayFont: fraunces, navFont: inter, buttonFont: inter,
    baseFontSize: 16, headingSize: 54, mobileHeadingSize: 36, tabletHeadingSize: 44,
    fontWeight: 400, headingFontWeight: 600, lineHeight: 1.65, letterSpacing: -0.2,
    textAlign: 'left', textTransform: 'none', textDecoration: 'none', textOpacity: 1,
  }),
  typePreset('minimal', 'Minimal', 'Inter throughout, quiet and neutral', {
    fontFamily: inter, headingFont: inter, displayFont: inter, navFont: inter, buttonFont: inter,
    baseFontSize: 16, headingSize: 48, mobileHeadingSize: 34, tabletHeadingSize: 40,
    fontWeight: 400, headingFontWeight: 600, lineHeight: 1.6, letterSpacing: -0.3,
    textAlign: 'left', textTransform: 'none',
  }),
  typePreset('modern', 'Modern', 'Sora headings with DM Sans body', {
    fontFamily: dmSans, headingFont: sora, displayFont: sora, navFont: dmSans, buttonFont: dmSans,
    baseFontSize: 16, headingSize: 52, mobileHeadingSize: 36, tabletHeadingSize: 44,
    fontWeight: 400, headingFontWeight: 700, lineHeight: 1.6, letterSpacing: -0.4,
    textAlign: 'left', textTransform: 'none',
  }),
  typePreset('geometric', 'Geometric', 'Space Grotesk display with Manrope body', {
    fontFamily: manrope, headingFont: spaceGrotesk, displayFont: spaceGrotesk, navFont: manrope, buttonFont: manrope,
    baseFontSize: 16, headingSize: 52, mobileHeadingSize: 36, tabletHeadingSize: 44,
    fontWeight: 400, headingFontWeight: 600, lineHeight: 1.65, letterSpacing: -0.2,
    textAlign: 'left', textTransform: 'none',
  }),
  typePreset('classic', 'Classic', 'Fraunces with DM Sans, generous line height', {
    fontFamily: dmSans, headingFont: fraunces, displayFont: fraunces, navFont: dmSans, buttonFont: dmSans,
    baseFontSize: 17, headingSize: 50, mobileHeadingSize: 35, tabletHeadingSize: 42,
    fontWeight: 400, headingFontWeight: 500, lineHeight: 1.75, letterSpacing: 0,
    textAlign: 'left', textTransform: 'none',
  }),
  typePreset('bold', 'Bold', 'Heavy Sora display, tight tracking', {
    fontFamily: inter, headingFont: sora, displayFont: sora, navFont: inter, buttonFont: inter,
    baseFontSize: 16, headingSize: 60, mobileHeadingSize: 40, tabletHeadingSize: 50,
    fontWeight: 400, headingFontWeight: 800, lineHeight: 1.5, letterSpacing: -0.8,
    textAlign: 'left', textTransform: 'none',
  }),
  typePreset('creative', 'Creative', 'Expressive serif display, uppercase micro-labels', {
    fontFamily: manrope, headingFont: fraunces, displayFont: spaceGrotesk, navFont: manrope, buttonFont: spaceGrotesk,
    baseFontSize: 16, headingSize: 56, mobileHeadingSize: 38, tabletHeadingSize: 46,
    fontWeight: 400, headingFontWeight: 600, lineHeight: 1.6, letterSpacing: -0.1,
    textAlign: 'left', textTransform: 'none',
  }),
];

/** Animation presets: one click sets the whole motion character. */
export const ANIMATION_PRESETS: Record<string, Partial<Theme>> = {
  cinematic: {
    animationPreset: 'cinematic', animationsEnabled: true, animationSpeed: 1, animationDuration: 0.7,
    animationDelay: 0, animationDistance: 28, staggerInterval: 0.09, scrollThreshold: 0.15,
    animationOnce: true, animationIntensity: 1, scrollAnimation: 'fade-up',
    hoverAnimation: 'lift', transitionStyle: 'ease-out', transitionSpeed: 350, heroAnimation: 'chars',
  },
  subtle: {
    animationPreset: 'subtle', animationsEnabled: true, animationSpeed: 1.2, animationDuration: 0.45,
    animationDelay: 0, animationDistance: 14, staggerInterval: 0.05, scrollThreshold: 0.2,
    animationOnce: true, animationIntensity: 0.6, scrollAnimation: 'fade',
    hoverAnimation: 'lift', transitionStyle: 'ease-out', transitionSpeed: 300, heroAnimation: 'words',
  },
  playful: {
    animationPreset: 'playful', animationsEnabled: true, animationSpeed: 1.4, animationDuration: 0.55,
    animationDelay: 0, animationDistance: 36, staggerInterval: 0.12, scrollThreshold: 0.1,
    animationOnce: false, animationIntensity: 1.4, scrollAnimation: 'zoom',
    hoverAnimation: 'scale', transitionStyle: 'spring', transitionSpeed: 280, heroAnimation: 'chars',
  },
  minimal: {
    animationPreset: 'minimal', animationsEnabled: true, animationSpeed: 1.6, animationDuration: 0.3,
    animationDelay: 0, animationDistance: 8, staggerInterval: 0.03, scrollThreshold: 0.25,
    animationOnce: true, animationIntensity: 0.4, scrollAnimation: 'fade',
    hoverAnimation: 'none', transitionStyle: 'linear', transitionSpeed: 200, heroAnimation: 'fade',
  },
  editorial: {
    animationPreset: 'editorial', animationsEnabled: true, animationSpeed: 1, animationDuration: 0.65,
    animationDelay: 0.05, animationDistance: 22, staggerInterval: 0.08, scrollThreshold: 0.15,
    animationOnce: true, animationIntensity: 0.9, scrollAnimation: 'fade-up',
    hoverAnimation: 'underline', transitionStyle: 'ease-in-out', transitionSpeed: 380, heroAnimation: 'words',
  },
  gentle: {
    animationPreset: 'gentle', animationsEnabled: true, animationSpeed: 0.8, animationDuration: 0.9,
    animationDelay: 0.1, animationDistance: 18, staggerInterval: 0.14, scrollThreshold: 0.1,
    animationOnce: true, animationIntensity: 0.7, scrollAnimation: 'blur',
    hoverAnimation: 'lift', transitionStyle: 'ease-in-out', transitionSpeed: 450, heroAnimation: 'fade',
  },
  bold: {
    animationPreset: 'bold', animationsEnabled: true, animationSpeed: 1.2, animationDuration: 0.6,
    animationDelay: 0, animationDistance: 48, staggerInterval: 0.07, scrollThreshold: 0.1,
    animationOnce: true, animationIntensity: 1.6, scrollAnimation: 'slide-left',
    hoverAnimation: 'tilt', transitionStyle: 'spring', transitionSpeed: 300, heroAnimation: 'chars',
  },
  none: {
    animationPreset: 'none', animationsEnabled: false, animationSpeed: 1, animationDuration: 0.05,
    animationDelay: 0, animationDistance: 0, staggerInterval: 0, scrollThreshold: 0,
    animationOnce: true, animationIntensity: 0, scrollAnimation: 'none',
    hoverAnimation: 'none', transitionStyle: 'linear', transitionSpeed: 0, heroAnimation: 'none',
  },
};

export const ANIMATION_PRESET_LIST: AnimationPreset[] = Object.entries(ANIMATION_PRESETS).map(
  ([id, theme]) => ({
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    blurb: id === 'none' ? 'No motion (reduced-motion friendly)' : `${id} motion character`,
    theme,
  }),
);
