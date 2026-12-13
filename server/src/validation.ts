import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(120),
  email: z.string().trim().email('Enter a valid email address').max(200),
  subject: z.string().trim().max(200).optional().default(''),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().default(''),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export const setupSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(200),
  password: z.string().min(10, 'Password must be at least 10 characters').max(200),
  confirmPassword: z.string().max(200),
}).refine((d) => d.confirmPassword === d.password, {
  message: 'Password and confirmation do not match',
  path: ['confirmPassword'],
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(200),
  newPassword: z.string().min(10, 'New password must be at least 10 characters').max(200),
  confirmPassword: z.string().max(200).optional(),
}).refine((d) => d.confirmPassword === undefined || d.confirmPassword === d.newPassword, {
  message: 'New password and confirmation do not match',
  path: ['confirmPassword'],
}).refine((d) => d.newPassword !== d.currentPassword, {
  message: 'New password must be different from the current password',
  path: ['newPassword'],
});

/** '' , an absolute URL, or a site-relative path (e.g. /api/uploads/<id>). */
const urlOrPath = z.union([
  z.literal(''),
  z.string().url().max(1000),
  z.string().max(1000).regex(/^\/(?!\/)[^\s]*$/, 'Must be a URL or site-relative path'),
]);
const order = z.number().int().min(-999).max(999).optional().default(0);

export const projectSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be kebab-case'),
  title: z.string().trim().min(2).max(200),
  summary: z.string().max(600).optional().default(''),
  description: z.string().max(8000).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  category: z.string().trim().min(1).max(80).optional().default('Software'),
  githubUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  liveUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  imageUrl: z.string().max(1000).optional().default(''),
  gallery: z.array(z.string().max(1000)).max(20).optional().default([]),
  featured: z.boolean().optional().default(false),
  order,
  published: z.boolean().optional().default(true),
  visible: z.boolean().optional().default(true),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(120),
  level: z.number().min(0).max(100).optional().default(0),
  description: z.string().max(600).optional().default(''),
  visible: z.boolean().optional().default(true),
  order,
});

export const experienceSchema = z.object({
  role: z.string().trim().min(1).max(200),
  organisation: z.string().trim().min(1).max(300),
  period: z.string().max(120).optional().default(''),
  type: z.string().max(80).optional().default('Experience'),
  description: z.string().max(4000).optional().default(''),
  responsibilities: z.array(z.string().trim().min(1).max(500)).max(20).optional().default([]),
  linkUrl: urlOrPath.optional().default(''),
  imageUrl: z.string().max(1000).optional().default(''),
  visible: z.boolean().optional().default(true),
  order,
});

export const certificateSchema = z.object({
  title: z.string().trim().min(1).max(300),
  issuer: z.string().max(200).optional().default(''),
  year: z.string().max(40).optional().default(''),
  issueDate: z.string().max(40).optional().default(''),
  imageUrl: z.string().max(1000).optional().default(''),
  documentUrl: urlOrPath.optional().default(''),
  credentialUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  visible: z.boolean().optional().default(true),
  order,
});

/* ---------- Admin Studio: theme / content validation ---------- */

const color = z.string().trim().max(60).regex(/^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%]+\)|transparent)$/, 'Invalid colour');
const font = z.string().trim().min(1).max(200).regex(/^[\w\s,'"\-]+$/, 'Invalid font family');
const shortText = (max = 200) => z.string().trim().max(max);
const sectionId = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Section id must be kebab-case').max(60);
const boundedRecord = <T extends z.ZodTypeAny>(value: T, max = 40) =>
  z.record(z.string().max(80), value).refine((r) => Object.keys(r).length <= max, 'Too many entries');

export const animationConfigSchema = z.object({
  enabled: z.boolean().optional(),
  preset: shortText(60).optional(), type: shortText(60).optional(),
  scrollAnimation: shortText(60).optional(), hoverAnimation: shortText(60).optional(),
  duration: z.number().min(0).max(5).optional(), delay: z.number().min(0).max(5).optional(),
  distance: z.number().min(0).max(400).optional(), stagger: z.number().min(0).max(2).optional(),
  staggerInterval: z.number().min(0).max(2).optional(),
  threshold: z.number().min(0).max(1).optional(), scrollThreshold: z.number().min(0).max(1).optional(),
  once: z.boolean().optional(), intensity: z.number().min(0).max(3).optional(),
  speed: z.number().min(0.1).max(4).optional(), easing: shortText(60).optional(),
}).passthrough();

const savedPresetSchema = z.object({
  id: shortText(80).optional(), name: shortText(120).optional(),
}).passthrough();

const paletteSchema = z.object({
  id: shortText(80).optional(), name: shortText(120).optional(),
  colors: boundedRecord(color, 24).optional(),
}).passthrough();

export const customSectionSchema = z.object({
  id: sectionId,
  title: shortText(200).optional().default(''),
  heading: shortText(300).optional().default(''),
  subheading: shortText(300).optional().default(''),
  body: z.string().max(8000).optional().default(''),
  type: z.enum(['text', 'gallery', 'cta', 'stats', 'list', 'image', 'video', 'custom']).optional().default('text'),
  visible: z.boolean().optional().default(true),
  order: z.number().int().min(-999).max(999).optional(),
  imageUrl: z.string().max(1000).optional().default(''),
  videoUrl: z.string().max(1000).optional().default(''),
  buttonText: shortText(120).optional().default(''),
  buttonUrl: urlOrPath.optional().default(''),
  items: z.array(z.union([z.string().max(1000), z.object({}).passthrough()])).max(50).optional().default([]),
}).passthrough();

export const seoSchema = z.object({
  title: shortText(200).optional(), description: z.string().max(500).optional(),
  ogTitle: shortText(200).optional(), ogDescription: z.string().max(500).optional(),
  ogImageUrl: z.string().max(1000).optional(), faviconUrl: z.string().max(1000).optional(),
  keywords: z.union([z.string().max(500), z.array(shortText(80)).max(30)]).optional(),
}).passthrough();

export const settingsSchema = z.object({
  siteTitle: shortText(200).optional(), navEnabled: z.boolean().optional(),
  footerText: z.string().max(500).optional(),
  reducedMotion: z.boolean().optional(), performanceMode: z.boolean().optional(),
  accessibility: z.union([
    z.boolean(),
    z.object({
      highContrast: z.boolean().optional(), largeText: z.boolean().optional(),
      focusVisible: z.boolean().optional(),
    }).passthrough(),
  ]).optional(),
}).passthrough();

export const resumeSettingsSchema = z.object({
  url: z.string().max(1000).optional(), buttonText: shortText(120).optional(),
  placement: z.enum(['hero', 'about', 'contact', 'footer', 'nav', 'hidden']).optional(),
  enabled: z.boolean().optional(),
}).passthrough();

const threeDSchema = z.object({
  enabled: z.boolean().optional(),
  perspective: z.number().min(200).max(4000).optional(),
  rotationIntensity: z.number().min(0).max(3).optional(),
  rotateX: z.number().min(-90).max(90).optional(),
  rotateY: z.number().min(-90).max(90).optional(),
  rotateZ: z.number().min(-180).max(180).optional(),
  scale: z.number().min(0.5).max(2).optional(),
  speed: z.number().min(0).max(4).optional(),
  floatingIntensity: z.number().min(0).max(3).optional(),
  mouseSensitivity: z.number().min(0).max(3).optional(),
  lightingDirection: z.enum(['top-left', 'top', 'top-right', 'left', 'right', 'bottom-left', 'bottom', 'bottom-right', 'none']).optional(),
  shadowIntensity: z.number().min(0).max(1).optional(),
  depth: z.number().min(0).max(200).optional(),
  duration: z.number().min(0).max(5).optional(),
  performance: z.enum(['auto', 'low', 'balanced', 'high']).optional(),
  playfulEnabled: z.boolean().optional(), idCardFlip: z.boolean().optional(),
  floatingShapes: z.boolean().optional(), projectFan: z.boolean().optional(),
  wheelDepth: z.boolean().optional(), certLift: z.boolean().optional(),
  buttonPress: z.boolean().optional(), scrollReveal3d: z.boolean().optional(),
  mouseParallax: z.boolean().optional(), confetti: z.boolean().optional(),
  playfulIntensity: z.number().min(0).max(2).optional(),
  cube3d: z.boolean().optional(), paperStack: z.boolean().optional(),
  timelineFlip: z.boolean().optional(), ticketFold: z.boolean().optional(),
  footerMonogram: z.boolean().optional(), scrollRing: z.boolean().optional(),
  galleryCarousel: z.boolean().optional(),
  graphEnabled: z.boolean().optional(), graphStyle: z.enum(['paper', 'flat', 'outline']).optional(),
  graphHeight: z.number().min(100).max(340).optional(), graphRotation: z.number().min(-30).max(30).optional(),
  graphColourMode: z.enum(['palette', 'accent', 'mono']).optional(),
}).passthrough();

const cursorSchema = z.object({
  enabled: z.boolean().optional(),
  mode: z.enum(['ring', 'dot', 'ring-dot', 'trail', 'glow', 'none', 'custom']).optional(),
  style: z.enum(['ring', 'dot', 'ring-dot', 'trail', 'glow', 'none', 'custom']).optional(),
  color: color.optional(), outline: color.optional(),
  size: z.number().min(8).max(96).optional(),
  speed: z.number().min(0.1).max(4).optional(),
  hoverScale: z.number().min(1).max(4).optional(),
  trailIntensity: z.number().min(0).max(1).optional(),
  clickFeedback: z.boolean().optional(),
}).passthrough();

const scene3dObjectSchema = z.object({
  id: shortText(80).optional(),
  type: z.enum(['sphere', 'torus', 'icosahedron', 'box', 'ring', 'panel', 'particles', 'glb']).optional(),
  name: shortText(120).optional(), group: shortText(80).optional(),
  url: z.string().max(1000).refine((v) => v === '' || v.startsWith('/api/uploads/') || /^https:\/\/[^\s]+\.(glb|gltf)(\?[^\s]*)?$/i.test(v), 'Model must be uploaded or https .glb/.gltf').optional(),
  material: z.enum(['metal', 'glass', 'matte', 'wireframe', 'chrome', 'brushed-metal', 'matte-metal', 'frosted-glass', 'ceramic', 'plastic', 'stone', 'wood', 'transparent']).optional(),
  color: color.optional(),
  scale: z.number().min(0.1).max(5).optional(),
  rotation: z.number().min(-360).max(360).optional(),
  speed: z.number().min(0).max(4).optional(),
  positionX: z.number().min(-20).max(20).optional(),
  positionY: z.number().min(-20).max(20).optional(),
  positionZ: z.number().min(-20).max(20).optional(),
  hover: z.boolean().optional(),
}).passthrough();

/** Admin-editable 3D hero scene (theme.scene3d, designVersion 8). */
export const scene3dSchema = z.object({
  enabled: z.boolean().optional(),
  background: color.optional(),
  lighting: z.enum(['studio', 'soft', 'dramatic', 'natural', 'warm', 'cool', 'ambient', 'directional', 'none']).optional(),
  cameraX: z.number().min(-20).max(20).optional(),
  cameraY: z.number().min(-20).max(20).optional(),
  cameraZ: z.number().min(0.1).max(50).optional(),
  cameraMovement: z.number().min(0).max(3).optional(),
  depth: z.number().min(0).max(3).optional(),
  objects: z.array(scene3dObjectSchema).max(24).optional(),
  ambientLight: z.number().min(0).max(4).optional(),
  directionalLight: z.number().min(0).max(4).optional(),
  pointLight: z.number().min(0).max(4).optional(),
  lightIntensity: z.number().min(0).max(3).optional(),
  shadowIntensity: z.number().min(0).max(1).optional(),
  reflection: z.number().min(0).max(1).optional(),
  mouseSensitivity: z.number().min(0).max(3).optional(),
  scrollSensitivity: z.number().min(0).max(3).optional(),
  hoverEffects: z.boolean().optional(),
  clickInteractions: z.boolean().optional(),
  rotationIntensity: z.number().min(0).max(3).optional(),
  parallaxIntensity: z.number().min(0).max(3).optional(),
  duration: z.number().min(0).max(10).optional(),
  speed: z.number().min(0).max(4).optional(),
  easing: z.enum(['ease', 'ease-out', 'ease-in', 'ease-in-out', 'linear', 'spring']).optional(),
  scrollTriggers: z.boolean().optional(),
  objectMovement: z.boolean().optional(),
  cameraAnimation: z.boolean().optional(),
  quality: z.enum(['auto', 'low', 'medium', 'balanced', 'high', 'ultra']).optional(),
}).passthrough();

/** Custom sound URL: empty, an uploaded file path, or an https audio URL. */
const soundUrl = z.string().trim().max(1000).refine(
  (v) => v === '' || v.startsWith('/api/uploads/')
    || (/^https:\/\/[^\s]+\.(mp3|wav|ogg|m4a|aac|flac|webm)(\?[^\s]*)?$/i.test(v)),
  'Sound must be an uploaded audio file or an https URL ending .mp3/.wav/.ogg/.m4a/.aac/.flac/.webm',
);

/** Sound config (theme.sound, designVersion 8). Off by default. */
export const soundSchema = z.object({
  enabled: z.boolean().optional(),
  theme: z.enum(['minecraft', 'minimal', 'ambient', 'custom', 'off']).optional(),
  defaultVolume: z.number().min(0).max(1).optional(),
  ambient: z.boolean().optional(),
  uiSounds: z.boolean().optional(),
  customUrls: z.object({
    click: soundUrl.optional(), hover: soundUrl.optional(), transition: soundUrl.optional(),
    success: soundUrl.optional(), ambient: soundUrl.optional(),
  }).passthrough().optional(),
  volumes: z.object({
    click: z.number().min(0).max(1).optional(), hover: z.number().min(0).max(1).optional(),
    transition: z.number().min(0).max(1).optional(), success: z.number().min(0).max(1).optional(),
    ambient: z.number().min(0).max(1).optional(),
  }).passthrough().optional(),
}).passthrough();

export const auraSchema = z.object({
  enabled: z.boolean().optional(),
  intensity: z.number().min(0).max(1.5).optional(),
  speed: z.number().min(0).max(3).optional(),
  color1: color.optional(), color2: color.optional(), color3: color.optional(),
}).passthrough();
const layoutSchema = z.object({
  sectionPadding: z.number().min(0).max(320).optional(),
  sectionMargin: z.number().min(0).max(320).optional(),
  sectionWidth: z.number().min(480).max(1920).optional(),
  alignment: z.enum(['left', 'center', 'right']).optional(),
  cardLayout: z.enum(['grid', 'list', 'masonry', 'carousel', 'stack']).optional(),
  customSections: z.array(customSectionSchema).max(30).optional(),
}).passthrough();


export const templateLibrarySchema = z.object({
  activeTemplate: shortText(80).optional(),
  favourites: z.array(shortText(80)).max(50).optional(),
  recent: z.array(shortText(80)).max(20).optional(),
  custom: z.array(z.object({
    id: shortText(80), name: shortText(120), category: shortText(80),
    desc: z.string().max(600).optional(), material: shortText(40).optional(),
    animation: shortText(40).optional(), accent: color.optional(), accent2: color.optional(),
    shapes: z.array(shortText(40)).max(12).optional(), devices: shortText(120).optional(),
    builtin: z.boolean().optional(), previewImage: z.string().max(1000).optional(),
    config: z.object({}).passthrough().optional(),
  }).passthrough()).max(50).optional(),
  sectionAssignments: boundedRecord(z.object({
    templateId: shortText(80), mode: z.enum(['visual-only', 'replace-scene']).optional(),
    material: shortText(40).optional(), animation: shortText(40).optional(),
  }).passthrough(), 30).optional(),
  material: z.object({
    type: z.enum(['chrome','brushed-metal','matte-metal','glass','frosted-glass','ceramic','plastic','stone','wood','transparent']).optional(),
    roughness: z.number().min(0).max(1).optional(), metallicness: z.number().min(0).max(1).optional(),
    transparency: z.number().min(0).max(1).optional(), reflectivity: z.number().min(0).max(1).optional(),
    opacity: z.number().min(0).max(1).optional(), color: color.optional(),
    texture: shortText(40).optional(), shadow: z.number().min(0).max(1).optional(),
  }).passthrough().optional(),
  objects: z.array(scene3dObjectSchema).max(24).optional(),
  animation: z.object({
    preset: shortText(40).optional(), duration: z.number().min(0).max(10).optional(),
    speed: z.number().min(0).max(4).optional(), direction: z.enum(['normal','reverse','alternate']).optional(),
    delay: z.number().min(0).max(5).optional(), easing: shortText(40).optional(),
  }).passthrough().optional(),
  performance: z.object({
    quality: z.enum(['auto','low','balanced','high','ultra']).optional(),
    particleMax: z.number().int().min(0).max(3000).optional(),
    textureRes: z.number().int().min(64).max(4096).optional(),
    shadowQuality: z.enum(['off','low','medium','high']).optional(),
    fpsCap: z.number().int().min(10).max(120).optional(),
    pauseInactive: z.boolean().optional(),
  }).passthrough().optional(),
}).passthrough();


/** Deep customisation (theme.customize): hero/cards/chrome/widgets/sections/mobile/rotation. */
const bool = z.boolean().optional();
const numr = (lo:number,hi:number)=>z.number().min(lo).max(hi).optional();
export const customizeSchema = z.object({
  hero: z.object({
    showEyebrow: bool, showName: bool, showHeadline: bool, showSubheadline: bool,
    showIntro: bool, showAvailability: bool, showButtons: bool, showSocials: bool,
    nameFirst: bool, align: z.enum(['left','center']).optional(),
    minHeight: numr(0,100), topPadding: numr(0,240), gap: numr(0,120),
    idCardSize: numr(220,420), idCardRadius: numr(0,48), flipDuration: numr(200,1600),
    flipSpring: numr(0,1), auraInHero: bool, blendBlur: numr(0,12),
  }).passthrough().optional(),
  cards: z.object({
    projectRadius: numr(0,48), skillRadius: numr(0,48), certRadius: numr(0,48),
    timelineRadius: numr(0,48), contactRadius: numr(0,48), shelfRadius: numr(0,48),
    shadow: numr(0,1), borderWidth: numr(0,4), padding: numr(8,48),
    hoverLift: numr(0,24), glass: numr(0,1), chipRadius: numr(0,999),
  }).passthrough().optional(),
  chrome: z.object({
    navHeight: numr(40,120), navBlur: numr(0,40), navOpacity: numr(0,1),
    navBorder: bool, showNavSound: bool, showFloatingSound: bool, showFooterSound: bool,
    showNavContact: bool, footerAlign: z.enum(['left','center','right']).optional(),
    footerPadding: numr(0,120), showShortcutsHint: bool, showPrintResume: bool, showBrandMark: bool,
  }).passthrough().optional(),
  widgets: z.object({
    guestbookEnabled: bool, guestbookHeading: shortText(120).optional(), shelfEnabled: bool,
    shelfHeading: shortText(120).optional(), terminalSpeed: numr(4,120), terminalTitle: shortText(80).optional(),
    wheelSize: numr(260,640), marqueeText: z.string().max(400).optional(),
    marqueeSize: numr(10,40), graphEnabled: bool, cubeEnabled: bool,
    availabilityEnabled: bool, easterEggEnabled: bool, shortcutsEnabled: bool,
  }).passthrough().optional(),
  sections: boundedRecord(z.object({
    padding: numr(0,240), headingScale: numr(0.6,1.8), eyebrowSpacing: numr(0,12),
    align: z.enum(['left','center','right']).optional(), aura: bool,
    bg: color.optional(), gradientFrom: color.optional(), gradientTo: color.optional(),
    gradientAngle: numr(0,360),
  }).passthrough(), 30).optional(),
  mobile: z.object({
    heroAlign: z.enum(['left','center']).optional(), idCardWidth: numr(200,420),
    sectionSpacing: numr(24,220), hideBlend: bool, hideAura: bool,
    hideFloatingSound: bool, baseFontSize: numr(11,22),
  }).passthrough().optional(),
  rotation: z.object({
    wheelFriction: numr(0.8,0.999), wheelSnap: bool, wheelSnapStrength: numr(0,1),
    wheelThrow: numr(0.2,3), autoRotateSpeed: numr(0,3),
    flipSpring: numr(0,1), tiltSmoothing: numr(0.02,0.6),
  }).passthrough().optional(),
  transitionDuration: numr(0,2000),
  graphs: z.object({
    enabled: bool, type: z.enum(['bar3d','bar','line','area','donut']).optional(),
    source: z.enum(['skills','projects','views','messages','guestbook','certificates','experience']).optional(),
    placement: z.enum(['skills','projects','about','contact','none']).optional(),
    title: shortText(120).optional(), height: numr(100,420), rotation: numr(-30,30),
    showLabels: bool, showValues: bool, legend: bool, animation: bool,
    colourMode: z.enum(['palette','accent','mono','custom']).optional(),
    colours: z.array(color).max(8).optional(),
  }).passthrough().optional(),
}).passthrough();

/** Validated Admin Studio design config. Unknown keys pass through for
 *  forward compatibility; every known control is range/enum checked. */
export const themeSchema = z.object({
  designVersion: z.number().int().min(1).max(99).optional(),
  themeUpdatedByAdminAt: z.string().datetime().optional(),
  colorPreset: shortText(80).optional(), typographyPreset: shortText(80).optional(),
  fontFamily: font.optional(), headingFont: font.optional(),
  displayFont: font.optional(), navFont: font.optional(), buttonFont: font.optional(),
  baseFontSize: z.number().min(12).max(24).optional(),
  headingSize: z.number().min(24).max(96).optional(),
  mobileHeadingSize: z.number().min(18).max(72).optional(),
  tabletHeadingSize: z.number().min(20).max(84).optional(),
  mobileBaseFontSize: z.number().min(11).max(22).optional(),
  tabletBaseFontSize: z.number().min(11).max(24).optional(),
  fontWeight: z.number().min(100).max(900).optional(), headingFontWeight: z.number().min(100).max(900).optional(),
  lineHeight: z.number().min(1).max(2.4).optional(),
  letterSpacing: z.number().min(-3).max(6).optional(),
  textAlign: z.enum(['left', 'center', 'right', 'justify']).optional(),
  textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']).optional(),
  textDecoration: z.enum(['none', 'underline', 'line-through']).optional(),
  textOpacity: z.number().min(0).max(1).optional(),
  bg: color.optional(), bgSecondary: color.optional(), sectionBg: color.optional(),
  accent: color.optional(), accent2: color.optional(), accent3: color.optional(),
  text: color.optional(), muted: color.optional(), card: color.optional(), elevated: color.optional(), border: color.optional(),
  buttonBg: color.optional(), buttonText: color.optional(), hoverColor: color.optional(),
  shadowColor: color.optional(),
  gradientFrom: color.optional(), gradientTo: color.optional(),
  gradientAngle: z.number().min(0).max(360).optional(),
  sectionSpacing: z.number().min(24).max(220).optional(),
  containerWidth: z.number().min(720).max(1600).optional(),
  cardRadius: z.number().min(0).max(48).optional(),
  gridColumns: z.number().int().min(1).max(4).optional(),
  glassOpacity: z.number().min(0).max(1).optional(),
  blurIntensity: z.number().min(0).max(40).optional(),
  glowIntensity: z.number().min(0).max(1).optional(),
  particleDensity: z.number().min(0).max(2).optional(),
  transitionSpeed: z.number().int().min(0).max(1500).optional(),
  animationsEnabled: z.boolean().optional(),
  animationSpeed: z.number().min(0.1).max(4).optional(),
  animationDuration: z.number().min(0.05).max(3).optional(),
  animationPreset: z.enum(['cinematic', 'subtle', 'playful', 'minimal', 'editorial', 'gentle', 'bold', 'none', 'custom']).optional(),
  transitionStyle: z.enum(['ease', 'ease-out', 'ease-in', 'ease-in-out', 'linear', 'spring']).optional(),
  scrollAnimation: z.enum(['fade-up', 'fade-down', 'fade', 'slide-left', 'slide-right', 'zoom', 'scale', 'blur', 'none']).optional(),
  hoverAnimation: z.enum(['lift', 'none', 'scale', 'glow', 'tilt', 'underline']).optional(),
  animationDelay: z.number().min(0).max(5).optional(),
  animationDistance: z.number().min(0).max(400).optional(),
  staggerInterval: z.number().min(0).max(2).optional(),
  scrollThreshold: z.number().min(0).max(1).optional(),
  animationOnce: z.boolean().optional(),
  animationIntensity: z.number().min(0).max(3).optional(),
  perSectionAnimation: boundedRecord(animationConfigSchema).optional(),
  elementAnimations: boundedRecord(animationConfigSchema, 100).optional(),
  animationPresets: z.array(savedPresetSchema).max(50).optional(),
  savedAnimationPresets: z.array(savedPresetSchema).max(50).optional(),
  palettes: z.array(paletteSchema).max(50).optional(),
  sectionPalettes: boundedRecord(z.union([paletteSchema, boundedRecord(color, 24)])).optional(),
  sectionColors: boundedRecord(boundedRecord(color, 24)).optional(),
  sectionStyles: boundedRecord(z.object({}).passthrough()).optional(),
  typographyPresets: z.array(savedPresetSchema).max(50).optional(),
  savedTypographyPresets: z.array(savedPresetSchema).max(50).optional(),
  threeD: threeDSchema.optional(),
  scene3d: scene3dSchema.optional(),
  sound: soundSchema.optional(),
  templateLibrary: templateLibrarySchema.optional(),
  aura: auraSchema.optional(),
  customize: customizeSchema.optional(),
  cursor: cursorSchema.optional(),
  layout: layoutSchema.optional(),
  seo: seoSchema.optional(),
  settings: settingsSchema.optional(),
  resume: resumeSettingsSchema.optional(),
  shadowIntensity: z.number().min(0).max(1).optional(),
  cursorEnabled: z.boolean().optional(), cursorSize: z.number().min(16).max(72).optional(),
  cursorStyle: z.enum(['ring', 'dot', 'ring-dot', 'trail', 'glow', 'none']).optional(),
  heroSize: z.number().min(60).max(220).optional(),
  buttonStyle: z.enum(['solid', 'outline', 'pill', 'ghost', 'underline']).optional(),
  buttonRadius: z.number().min(0).max(40).optional(), borderWidth: z.number().min(0).max(4).optional(),
  cursorSpeed: z.number().min(0.2).max(3).optional(), cursorHoverScale: z.number().min(1).max(3).optional(),
  heroAnimation: z.enum(['chars', 'words', 'fade', 'none']).optional(),
  imageBlendEnabled: z.boolean().optional(), imageBlendOpacity: z.number().min(0).max(0.85).optional(),
  imageBlendPosition: z.number().min(0).max(100).optional(), imageBlendSize: z.number().min(25).max(110).optional(),
  idCardEnabled: z.boolean().optional(), idCardTilt: z.number().min(0).max(16).optional(),
  photoUrl: z.string().max(1000).refine((v) => v === '' || v.startsWith('/') || /^https?:\/\//.test(v), 'Photo must be an uploaded file or http(s) URL').optional(),
  photoZoom: z.number().min(1).max(3).optional(),
  photoFocalX: z.number().min(0).max(100).optional(), photoFocalY: z.number().min(0).max(100).optional(),
  photoGrayscale: z.number().min(0).max(1).optional(),
  photoRotate: z.number().min(-180).max(180).optional(),
  photoBrightness: z.number().min(0.5).max(1.5).optional(),
  photoContrast: z.number().min(0.5).max(1.5).optional(),
  photoSaturation: z.number().min(0).max(2).optional(),
  pageTransitionStyle: z.enum(['fade', 'slide', 'mask', 'none']).optional(),
  skillsWheelEnabled: z.boolean().optional(), skillsWheelSpeed: z.number().min(0).max(3).optional(),
  skillsWheelDirection: z.enum(['clockwise', 'counterclockwise']).optional(),
  terminalEnabled: z.boolean().optional(), marqueeEnabled: z.boolean().optional(), marqueeSpeed: z.number().min(0.1).max(3).optional(),
  magneticEnabled: z.boolean().optional(), scrollProgressEnabled: z.boolean().optional(),
  particlesEnabled: z.boolean().optional(), meshEnabled: z.boolean().optional(),
  tiltEnabled: z.boolean().optional(), glowEnabled: z.boolean().optional(), shapesEnabled: z.boolean().optional(),
}).passthrough().refine((d) => JSON.stringify(d).length < 200_000, 'Theme payload too large');

export const SECTION_IDS = ['hero', 'about', 'now', 'skills', 'projects', 'experience', 'certifications', 'contact'] as const;
/** Built-in sections plus admin-created custom sections (kebab-case ids). */
const sectionOrder = z.array(sectionId).max(30)
  .refine((a) => new Set(a).size === a.length, 'Duplicate section in order');

export const contentSchema = z.object({
  sectionsOrder: sectionOrder.optional(),
  hiddenSections: z.array(sectionId).max(30)
    .refine((a) => new Set(a).size === a.length, 'Duplicate section in hiddenSections').optional(),
  customSections: z.array(customSectionSchema).max(30)
    .refine((a) => new Set(a.map((s) => s.id)).size === a.length, 'Duplicate custom section id').optional(),
  seo: seoSchema.optional(),
  settings: settingsSchema.optional(),
  resume: resumeSettingsSchema.optional(),
  footer: z.union([
    z.string().max(500),
    z.object({ text: z.string().max(500).optional() }).passthrough(),
  ]).optional(),
}).passthrough().refine((d) => JSON.stringify(d).length < 200_000, 'Content payload too large');

export const draftSchema = z.object({
  data: z.record(z.string(), z.unknown()).refine((d) => JSON.stringify(d).length < 200_000, 'Draft payload too large'),
});

/* ---------- File manager ---------- */

export const folderName = z.string().trim().max(80)
  .regex(/^[\w][\w\s\-/]*$/, 'Invalid folder name')
  .refine((f) => !f.split('/').some((part) => part === '..' || part.trim() === ''), 'Invalid folder name');

export const filePatchSchema = z.object({
  filename: z.string().trim().min(1).max(200)
    .regex(/^[^/\\\0]+$/, 'Filename must not contain path separators').optional(),
  folder: folderName.optional(),
  alt: z.string().trim().max(500).optional(),
}).refine((d) => d.filename !== undefined || d.folder !== undefined || d.alt !== undefined,
  'Provide filename, folder and/or alt');

export const uploadMetaSchema = z.object({
  folder: folderName.optional().default('general'),
  alt: z.string().trim().max(500).optional().default(''),
});

/* ---------- Guestbook / shelf / page views ---------- */

export const guestbookSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short').max(80),
  message: z.string().trim().min(2, 'Message is too short').max(1000),
  website: z.string().max(0).optional().default(''), // honeypot
});
export const guestbookPatchSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  approved: z.boolean().optional(),
}).refine((d) => d.status !== undefined || d.approved !== undefined, 'Provide status or approved');

export const shelfSchema = z.object({
  title: z.string().trim().min(1).max(300),
  type: z.enum(['book', 'course', 'topic', 'tool', 'article', 'other']).optional().default('topic'),
  author: z.string().max(200).optional().default(''),
  source: z.string().max(200).optional().default(''),
  url: urlOrPath.optional().default(''),
  status: z.enum(['learning', 'reading', 'completed', 'wishlist', 'exploring']).optional().default('learning'),
  note: z.string().max(1000).optional().default(''),
  description: z.string().max(2000).optional().default(''),
  imageUrl: z.string().max(1000).optional().default(''),
  visible: z.boolean().optional().default(true),
  order,
});

export const pageViewSchema = z.object({
  path: z.string().trim().min(1).max(200)
    .regex(/^\/(?!\/)[^\s?#]*$/, 'Path must be a site-relative path without query or fragment'),
});

export function zodError(err: z.ZodError): string {
  return err.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ');
}
