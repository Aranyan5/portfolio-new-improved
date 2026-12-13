/**
 * Deep Graphite design tokens (designVersion 8) — near-black graphite,
 * silver, steel blue and a restrained warm accent. This is the current
 * default theme. The Paper & Ink palette (designVersion 7) is retained
 * below as the base token set / a deliberate admin preset; untouched or
 * preset-derived pre-V8 themes (including the live V7 Paper & Ink theme
 * and mixed navy/paper signatures) migrate to Deep Graphite on read,
 * while truly custom colours and deliberate V8 choices are preserved.
 */
const inter = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const spaceGrotesk = "'Space Grotesk', 'Inter', system-ui, sans-serif";

/** Default 3D hero scene (theme.scene3d). Every control is admin-editable
 *  and range/enum-validated in validation.ts (scene3dSchema). */
export const DEFAULT_SCENE3D = {
  enabled: false,
  background: '#0B0E12',
  lighting: 'studio',
  cameraX: 0, cameraY: 0, cameraZ: 9,
  cameraMovement: 1, depth: 1,
  objects: [
    { id: 'scene-sphere', type: 'sphere', material: 'metal', color: '#B6C2CE', scale: 1.2, rotation: 0, speed: 0.6, positionX: -3.2, positionY: 1.4, positionZ: -1, hover: true },
    { id: 'scene-torus', type: 'torus', material: 'glass', color: '#728CA5', scale: 1, rotation: 45, speed: 0.4, positionX: 3.4, positionY: 1.8, positionZ: -2, hover: true },
    { id: 'scene-icosahedron', type: 'icosahedron', material: 'wireframe', color: '#B6C2CE', scale: 0.9, rotation: 20, speed: 0.8, positionX: 2.6, positionY: -1.6, positionZ: -0.5, hover: true },
    { id: 'scene-box', type: 'box', material: 'matte', color: '#3A4656', scale: 0.8, rotation: -25, speed: 0.5, positionX: -2.8, positionY: -1.8, positionZ: -1.5, hover: true },
    { id: 'scene-ring', type: 'ring', material: 'metal', color: '#B18C68', scale: 1.1, rotation: 70, speed: 0.35, positionX: 0.4, positionY: 2.4, positionZ: -3, hover: true },
    { id: 'scene-panel', type: 'panel', material: 'glass', color: '#728CA5', scale: 1.3, rotation: -15, speed: 0.3, positionX: -0.6, positionY: -2.2, positionZ: -2.5, hover: true },
  ],
  ambientLight: 0.55, directionalLight: 1.4, pointLight: 1, lightIntensity: 1,
  shadowIntensity: 0.4, reflection: 0.6,
  mouseSensitivity: 1, scrollSensitivity: 1,
  hoverEffects: true, clickInteractions: true,
  rotationIntensity: 1, parallaxIntensity: 1,
  duration: 1, speed: 1, easing: 'ease-out',
  scrollTriggers: true, objectMovement: true, cameraAnimation: true,
  quality: 'auto',
};

/** Default sound config (theme.sound). Off by default; UI sounds opt-in
 *  via `enabled`, ambient audio stays off unless explicitly enabled. */
export const DEFAULT_AURA = {
  enabled: true, intensity: 0.65, speed: 1,
  color1: '#B6C2CE', color2: '#728CA5', color3: '#B18C68',
};
export const DEFAULT_SOUND = {
  enabled: true, theme: 'minecraft', defaultVolume: 0.65, ambient: true, uiSounds: true,
  customUrls: { click: '', hover: '', transition: '', success: '', ambient: '' },
  volumes: { click: 1, hover: 1, transition: 1, success: 1, ambient: 1 },
};

/**
 * Paper & Ink tokens (designVersion 7) — warm cream paper, near-black ink,
 * vermilion, deep teal and mustard. Retained as the shared token base
 * (typography/layout/animation/studio defaults) and as a deliberate preset;
 * it is no longer the default for fresh or migrated themes.
 */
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
  text: '#1A1D21', muted: '#5C5548', card: '#FFFDF8', elevated: '#FFFDF8', border: '#D8CDB8',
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
    playfulEnabled: true, idCardFlip: true, floatingShapes: true, projectFan: true, wheelDepth: true, certLift: true, buttonPress: true, scrollReveal3d: true, mouseParallax: true, confetti: true, playfulIntensity: 0.7, cube3d: true, paperStack: true, timelineFlip: true, ticketFold: true, footerMonogram: true, scrollRing: true, galleryCarousel: false, graphEnabled: true, graphStyle: 'paper', graphHeight: 200, graphRotation: 0, graphColourMode: 'palette',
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
  imageBlendEnabled: true, imageBlendOpacity: 0.26, imageBlendPosition: 86, imageBlendSize: 46,
  idCardEnabled: true, idCardTilt: 6, photoUrl: '', photoZoom: 1, photoFocalX: 50, photoFocalY: 20, photoGrayscale: 0, photoRotate: 0, photoBrightness: 1, photoContrast: 1, photoSaturation: 1, pageTransitionStyle: 'mask',
  skillsWheelEnabled: true, skillsWheelSpeed: 1, skillsWheelDirection: 'clockwise',
  terminalEnabled: true, marqueeEnabled: true, marqueeSpeed: 1, magneticEnabled: true, scrollProgressEnabled: true,
};

/**
 * Deep Graphite (designVersion 8) — the current default. Inherits the
 * shared typography/layout/animation/studio tokens and overrides the
 * palette, effects, hero photo treatment, cursor, 3D and sound defaults.
 * The ID card and hero image blend are off by default (the photo editor
 * fields remain available); particles/tilt/shapes are on, glow is off.
 */

export const DEFAULT_CUSTOMIZE = {
  hero: { showEyebrow:true, showName:true, showHeadline:true, showSubheadline:true, showIntro:true,
    showAvailability:true, showButtons:true, showSocials:true, nameFirst:true, align:'left',
    minHeight:0, topPadding:128, gap:48, idCardSize:300, idCardRadius:20, flipDuration:720, flipSpring:0.35, auraInHero:true, blendBlur:1 },
  cards: { projectRadius:16, skillRadius:16, certRadius:16, timelineRadius:16, contactRadius:16, shelfRadius:16,
    shadow:0.45, borderWidth:1, padding:24, hoverLift:6, glass:0.72, chipRadius:999 },
  chrome: { navHeight:64, navBlur:18, navOpacity:0.82, navBorder:true, showNavSound:true,
    showFloatingSound:true, showFooterSound:true, showNavContact:true, footerAlign:'left',
    footerPadding:40, showShortcutsHint:true, showPrintResume:true, showBrandMark:true },
  widgets: { guestbookEnabled:true, guestbookHeading:'Leave a note', shelfEnabled:true, shelfHeading:'On my shelf',
    terminalSpeed:24, terminalTitle:'aranyan@portfolio', wheelSize:440, marqueeText:'Python, Apache Spark, Machine Learning, FastAPI, SQL, MongoDB, XGBoost, Big Data',
    marqueeSize:15, graphEnabled:true, cubeEnabled:true, availabilityEnabled:true, easterEggEnabled:true, shortcutsEnabled:true },
  sections: {}, mobile: { heroAlign:'left', idCardWidth:300, sectionSpacing:72, hideBlend:false, hideAura:false, hideFloatingSound:false, baseFontSize:16 },
  rotation: { wheelFriction:0.94, wheelSnap:true, wheelSnapStrength:0.55, wheelThrow:1, autoRotateSpeed:1, flipSpring:0.35, tiltSmoothing:0.16 },
  transitionDuration: 350,
  graphs: { enabled:true, type:'bar3d', source:'skills', placement:'skills', title:'Skills per category',
    height:200, rotation:0, showLabels:true, showValues:true, legend:true, animation:true,
    colourMode:'palette', colours:['#B6C2CE','#728CA5','#B18C68'] },
};

export const GRAPHITE_THEME = {
  ...PAPER_INK_THEME,
  designVersion: 11,
  colorPreset: 'graphite-3d',
  containerWidth: 1400,
  layout: { ...PAPER_INK_THEME.layout, sectionWidth: 1400, containerWidth: 1400, width: 1400 },
  bg: '#0B0E12', bgSecondary: '#131820', sectionBg: '#131820',
  accent: '#B6C2CE', accent2: '#728CA5', accent3: '#B18C68',
  text: '#F3F4F2', muted: '#A8B0B9', card: '#1B222C', elevated: '#232C38', border: '#2A333F',
  buttonBg: '#B6C2CE', buttonText: '#0B0E12', hoverColor: '#D3DCE5',
  shadowColor: 'rgba(0,0,0,0.45)',
  gradientFrom: '#242D38', gradientTo: '#131820', gradientAngle: 135,
  glassOpacity: 0.72, blurIntensity: 14, glowIntensity: 0.08, particleDensity: 0.5, shadowIntensity: 0.45,
  particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: false, shapesEnabled: false,
  cursor: {
    ...PAPER_INK_THEME.cursor,
    color: '#B6C2CE', outline: '#B6C2CE',
  },
  threeD: {
    ...PAPER_INK_THEME.threeD,
    enabled: true, graphStyle: 'paper', floatingShapes: false,
  },
  scene3d: structuredClone(DEFAULT_SCENE3D),
  templateLibrary: { favourites: [], recent: [], custom: [], sectionAssignments: {}, activeTemplate: '',
    material: { type: 'chrome', roughness: 0.25, metallicness: 0.9, transparency: 0.15, reflectivity: 0.8, opacity: 1, color: '#B6C2CE', texture: 'none', shadow: 0.4 },
    objects: [], animation: { preset: 'float', duration: 1, speed: 1, direction: 'normal', delay: 0, easing: 'ease-out' },
    performance: { quality: 'auto', particleMax: 600, textureRes: 1024, shadowQuality: 'medium', fpsCap: 60, pauseInactive: true } },
  sound: { ...DEFAULT_SOUND },
  aura: { ...DEFAULT_AURA },
  customize: structuredClone(DEFAULT_CUSTOMIZE),
  imageBlendEnabled: true, imageBlendOpacity: 0.26, imageBlendPosition: 80, imageBlendSize: 52,
  idCardEnabled: true,
};

/** Current default theme, kept under its historical names for existing imports. */
export const EDITORIAL_THEME = GRAPHITE_THEME;
export const DEFAULT_THEME = GRAPHITE_THEME;
/** Back-compat alias (tests import V3_THEME). */
export const V3_THEME = GRAPHITE_THEME;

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
 * pre-V8 theme whose colours match one of these families is preset-derived,
 * not a deliberate custom design — e.g. the live V7 Paper & Ink theme, an
 * older purple preset, or a mixed dark-navy/paper theme (ink-navy bg with
 * cream cards) must not override the Deep Graphite default forever. Such
 * themes get their whole palette/effects replaced on read (draft +
 * published); colours matching no known signature are truly custom and kept.
 * `colors` lists every signature colour of the family, so mixed themes
 * combining signatures from different families are still detected.
 */
const KNOWN_PALETTE_FAMILIES: { name: string; bg: string; accent: string; text: string; colors: string[] }[] = [
  { name: 'paper-ink', bg: '#F4EFE6', accent: '#B63A1F', text: '#1A1D21',
    colors: ['#F4EFE6', '#EDE4D3', '#B63A1F', '#14665A', '#8A5F0E', '#1A1D21', '#5C5548', '#FFFDF8', '#D8CDB8', '#93300F'] },
  { name: 'editorial-clay-sage', bg: '#101613', accent: '#E08A63', text: '#F2EDE4',
    colors: ['#101613', '#171F1A', '#E08A63', '#A9C29A', '#D6B47C', '#F2EDE4', '#C9C0AC', '#1C2620', '#35443A', '#C96F4A', '#C9A86A'] },
  { name: 'charcoal-cinematic', bg: '#0B0D10', accent: '#C7CBD1', text: '#F4F4F5',
    colors: ['#0B0D10', '#12151A', '#C7CBD1', '#B08D57', '#8A8F98', '#F4F4F5', '#A1A1AA', '#191D23', '#292D34', '#2A2E35', '#171A1F'] },
  { name: 'vibrant-coastal', bg: '#081114', accent: '#2DD4BF', text: '#F2F0E9',
    colors: ['#081114', '#0C1A1E', '#2DD4BF', '#8B9DFF', '#EFC27F', '#F2F0E9', '#B7C4C0', '#122227'] },
  { name: 'cyan-abyss', bg: '#050A12', accent: '#22D3EE', text: '#EAF6FF',
    colors: ['#050A12', '#22D3EE', '#EAF6FF'] },
  { name: 'violet-mono', bg: '#0B0714', accent: '#A78BFA', text: '#F3EFFF',
    colors: ['#0B0714', '#A78BFA', '#F3EFFF', '#7C3AED', '#140D24', '#1B1230', '#C4B5FD'] },
  { name: 'midnight-neon', bg: '#090B10', accent: '#8B5CF6', text: '#F1F5F9',
    colors: ['#090B10', '#111622', '#8B5CF6', '#22D3EE', '#F1F5F9', '#94A3B8', '#191F2D'] },
  { name: 'coastal-dusk', bg: '#0F1416', accent: '#6FA8A0', text: '#E8E6DF',
    colors: ['#0F1416', '#6FA8A0', '#E8E6DF'] },
  // Ink-navy surfaces seen mixed with Paper & Ink cream cards/text.
  { name: 'ink-navy', bg: '#0E1626', accent: '#B63A1F', text: '#F5F1E8',
    colors: ['#0E1626', '#16233A', '#1B2A44', '#F5F1E8'] },
  // Graphite applied before the version bump is still preset-derived, so
  // its effects/ID-card/blend defaults are normalised too.
  { name: 'deep-graphite', bg: '#0B0E12', accent: '#B6C2CE', text: '#F3F4F2',
    colors: ['#0B0E12', '#131820', '#B6C2CE', '#728CA5', '#B18C68', '#F3F4F2', '#A8B0B9', '#1B222C', '#232C38', '#2A333F', '#D3DCE5', '#242D38'] },
];

/** Preset ids that mark a stored theme as preset-derived (pre-V8 only). */
const KNOWN_PRESET_NAMES = new Set([
  'paper-ink', 'editorial-clay-sage', 'clay-sage', 'charcoal', 'charcoal-cinematic',
  'vibrant-coastal', 'coastal', 'cyan-abyss', 'violet-mono', 'midnight-neon',
  'coastal-dusk', 'lavender-dark', 'ink-navy', 'deep-graphite', 'graphite',
]);

const SIGNATURE_COLORS = new Set(
  KNOWN_PALETTE_FAMILIES.flatMap((f) => f.colors.map((c) => c.toLowerCase())),
);

/** Palette-bearing fields scanned for known signature colours. */
const SIGNATURE_FIELDS = [
  'bg', 'bgSecondary', 'sectionBg', 'accent', 'accent2', 'accent3', 'text', 'muted',
  'card', 'elevated', 'border', 'buttonBg', 'buttonText', 'hoverColor',
  'gradientFrom', 'gradientTo',
] as const;

const normColor = (v: unknown): string => (typeof v === 'string' ? v.trim().toLowerCase() : '');

/** Distinct known signature colours present anywhere in the palette
 *  (including cursor / scene background), across all families. */
function signatureHits(theme: Record<string, unknown>): Set<string> {
  const hits = new Set<string>();
  const check = (v: unknown) => {
    const c = normColor(v);
    if (c && SIGNATURE_COLORS.has(c)) hits.add(c);
  };
  for (const key of SIGNATURE_FIELDS) check(theme[key]);
  if (isPlainObject(theme.cursor)) { check(theme.cursor.color); check(theme.cursor.outline); }
  if (isPlainObject(theme.scene3d)) check(theme.scene3d.background);
  return hits;
}

/** Name of the known palette family this theme derives from, if any.
 *  A family matches when at least two of bg/accent/text match exactly
 *  (case-insensitive). Failing that, two or more distinct signature
 *  colours from any known families (a mixed theme, e.g. ink-navy bg +
 *  cream card) also count as preset-derived, as does a known preset id
 *  backed by at least one signature colour. A single coincidentally-equal
 *  custom colour is never enough on its own. */
export function knownPaletteFamily(theme: Record<string, unknown>): string | null {
  for (const fam of KNOWN_PALETTE_FAMILIES) {
    const matches = [normColor(theme.bg) === normColor(fam.bg),
      normColor(theme.accent) === normColor(fam.accent),
      normColor(theme.text) === normColor(fam.text)].filter(Boolean).length;
    if (matches >= 2) return fam.name;
  }
  const hits = signatureHits(theme);
  if (hits.size >= 2) return 'mixed-known-signatures';
  const preset = typeof theme.colorPreset === 'string' ? theme.colorPreset.trim().toLowerCase() : '';
  if (preset && KNOWN_PRESET_NAMES.has(preset) && hits.size >= 1) return preset;
  return null;
}

/** Palette + effects keys replaced wholesale for preset-derived themes. */
const PALETTE_REPLACE_KEYS = [
  'bg', 'bgSecondary', 'sectionBg', 'accent', 'accent2', 'accent3', 'text', 'muted',
  'card', 'elevated', 'border', 'buttonBg', 'buttonText', 'hoverColor', 'shadowColor',
  'gradientFrom', 'gradientTo', 'gradientAngle',
  'glassOpacity', 'blurIntensity', 'glowIntensity', 'particleDensity', 'shadowIntensity',
  'particlesEnabled', 'meshEnabled', 'tiltEnabled', 'glowEnabled', 'shapesEnabled', 'cardRadius',
  'idCardEnabled', 'imageBlendEnabled',
] as const;

const graphite = GRAPHITE_THEME as unknown as Record<string, unknown>;

/**
 * Backward-compatible upgrade to Deep Graphite (designVersion 8):
 * - V8+: only gains missing fields (deep-merged nested studio objects), so
 *   a deliberate V8 Paper & Ink preset choice is preserved as-is.
 * - Pre-V8 preset-derived (known family / mixed known signatures / known
 *   preset id — including the live V7 Paper & Ink theme): the whole
 *   palette, effects, ID-card/blend defaults, cursor colour and scene3d
 *   are replaced with Deep Graphite, keeping layout/animation/typography
 *   and photo-editor choices.
 * - Pre-V8 truly custom colours (no known signature): colours and choices
 *   such as idCardEnabled/imageBlendEnabled are preserved; the theme is
 *   version-bumped and gains the scene3d/sound (and other missing) defaults.
 */
export function normalizeTheme(input: unknown): Record<string, unknown> {
  const theme = (isPlainObject(input) ? input : {}) as Record<string, unknown>;
  const version = Number(theme.designVersion) || 0;
  const preset = typeof theme.colorPreset === 'string' ? theme.colorPreset.trim().toLowerCase() : '';
  const explicitAdminSave = typeof theme.themeUpdatedByAdminAt === 'string'
    && theme.themeUpdatedByAdminAt.trim().length > 0
    && !Number.isNaN(Date.parse(theme.themeUpdatedByAdminAt));
  // One-time graphite migration. Themes stored before the admin-save marker
  // existed cannot prove they were deliberately chosen after designVersion 8
  // (the live DB held modern-editorial #0F172A/#F0B429 with no marker), so
  // any unmarked theme that is not already graphite migrates — regardless of
  // its stored version or preset. Once the admin saves/publishes, the server
  // stamps themeUpdatedByAdminAt and that choice is preserved forever.
  const graphiteColours = normColor(theme.bg) === normColor(GRAPHITE_THEME.bg)
    && normColor(theme.accent) === normColor(GRAPHITE_THEME.accent);
  const needsMigration = !explicitAdminSave
    && (version < 8 || preset !== 'graphite-3d' || !graphiteColours);
  if (!needsMigration) {
    const merged = deepMergeTheme(graphite, theme);
    // designVersion 9: rotating 3D background objects are off by default.
    // A pre-v9 theme (even admin-marked) gets the scene disabled once;
    // an admin who re-enables it in 3D Studio saves at v9 and is preserved.
    if (version < 11) {
      // v10: ID card + blended photo restored, floating aura replaces
      // floating/rotating objects (scene + shapes off once).
      // v11: Minecraft sound preset enabled + visible blended photo once.
      merged.designVersion = 11;
      merged.idCardEnabled = true;
      merged.imageBlendEnabled = true;
      merged.shapesEnabled = false;
      const td = isPlainObject(merged.threeD) ? merged.threeD : {};
      merged.threeD = { ...td, floatingShapes: false };
      const au = isPlainObject(merged.aura) ? merged.aura : {};
      merged.aura = { ...DEFAULT_AURA, ...au, enabled: true };
      const sc = isPlainObject(merged.scene3d) ? merged.scene3d : {};
      merged.scene3d = { ...sc, enabled: false };
      const snd = isPlainObject(merged.sound) ? merged.sound : {};
      merged.sound = { ...DEFAULT_SOUND, ...snd, enabled: true, theme: 'minecraft', uiSounds: true, ambient: true,
        defaultVolume: typeof snd.defaultVolume === 'number' && snd.defaultVolume >= 0.5 ? snd.defaultVolume : 0.65 };
      const blendOpacity = Number(merged.imageBlendOpacity);
      if (!Number.isFinite(blendOpacity) || blendOpacity <= 0.15) merged.imageBlendOpacity = 0.26;
    }
    return merged;
  }
  const migrated: Record<string, unknown> = { ...theme, designVersion: 11, colorPreset: 'graphite-3d' };
  for (const key of PALETTE_REPLACE_KEYS) migrated[key] = graphite[key];
  migrated.containerWidth = 1400;
  const layout = isPlainObject(theme.layout) ? theme.layout : {};
  migrated.layout = { ...layout, sectionWidth: 1400, containerWidth: 1400, width: 1400 };
  const cursor = isPlainObject(theme.cursor) ? theme.cursor : {};
  migrated.cursor = { ...cursor, color: GRAPHITE_THEME.cursor.color, outline: GRAPHITE_THEME.cursor.outline };
  const threeD = isPlainObject(theme.threeD) ? theme.threeD : {};
  migrated.threeD = { ...threeD, enabled: true, graphStyle: 'flat' };
  migrated.scene3d = structuredClone(DEFAULT_SCENE3D);
  const seo = isPlainObject(theme.seo) ? theme.seo : {};
  migrated.seo = {
    ...seo,
    title: 'Aranyan T. — Curious by Nature. Built to Create.',
    ogTitle: 'Aranyan T. — Curious by Nature. Built to Create.',
  };
  delete migrated.themeUpdatedByAdminAt;
  const mBlend = Number(migrated.imageBlendOpacity);
  if (!Number.isFinite(mBlend) || mBlend <= 0.15) migrated.imageBlendOpacity = 0.26;
  const mSnd = isPlainObject(migrated.sound) ? migrated.sound : {};
  migrated.sound = { ...DEFAULT_SOUND, ...mSnd, enabled: true, theme: 'minecraft', uiSounds: true, ambient: true,
    defaultVolume: typeof mSnd.defaultVolume === 'number' && mSnd.defaultVolume >= 0.5 ? mSnd.defaultVolume : 0.65 };
  return deepMergeTheme(graphite, migrated);
}

/** Stamp an explicit admin save/publish so future reads preserve the
 *  admin's deliberate theme instead of re-running the graphite migration. */
export function markThemeAdminSaved(
  input: unknown, now = new Date(), migrateFirst = false,
): Record<string, unknown> {
  // Draft save: the submitted theme is the admin's explicit choice, so it is
  // preserved as-is (only missing fields filled). Publish of a never-saved
  // legacy draft migrates first, then stamps.
  const raw = (isPlainObject(input) ? input : {}) as Record<string, unknown>;
  const theme = migrateFirst ? normalizeTheme(raw) : deepMergeTheme(graphite, raw);
  return {
    ...theme,
    designVersion: Math.max(11, Number(theme.designVersion) || 11),
    themeUpdatedByAdminAt: now.toISOString(),
  };
}
