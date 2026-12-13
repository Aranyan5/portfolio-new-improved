export interface ThreeDSettings {
  enabled: boolean; perspective: number; rotationIntensity: number;
  rotateX: number; rotateY: number; rotateZ: number; scale: number; speed: number;
  floatingIntensity: number; mouseSensitivity: number;
  lightingDirection: string; shadowIntensity: number;
  depth: number; duration: number; performance: string;
  [key: string]: unknown;
}
export interface Scene3DObject {
  type?: string; kind?: string; shape?: string; enabled?: boolean;
  color?: string; size?: number; scale?: number;
  position?: number[] | { x?: number; y?: number; z?: number };
  rotationSpeed?: number; speed?: number; metalness?: number; roughness?: number; opacity?: number;
  [key: string]: unknown;
}
export interface Scene3DSettings {
  enabled?: boolean; quality?: string; performance?: string;
  speed?: number; rotation?: number; easing?: string;
  objects?: Scene3DObject[] | Record<string, boolean>;
  particles?: boolean | { enabled?: boolean; count?: number; color?: string; size?: number; opacity?: number };
  grid?: boolean | { enabled?: boolean; color?: string; opacity?: number };
  lights?: {
    ambient?: { color?: string; intensity?: number } | number;
    directional?: { color?: string; intensity?: number; position?: number[] } | number;
    point?: { color?: string; intensity?: number; position?: number[] } | number;
    intensity?: number; ambientIntensity?: number; directionalIntensity?: number; pointIntensity?: number;
    shadow?: boolean; shadowIntensity?: number; reflection?: number;
    [key: string]: unknown;
  };
  camera?: { position?: number[] | { x?: number; y?: number; z?: number }; fov?: number; movement?: number };
  mouseParallax?: boolean; mouseSensitivity?: number; scrollCamera?: boolean;
  hover?: boolean; clickImpulse?: boolean; shadow?: boolean; reflection?: number;
  [key: string]: unknown;
}
export interface SoundSettings {
  enabled?: boolean; defaultVolume?: number; ambient?: boolean; uiSounds?: boolean;
  /** Sound character; 'off' hides the visitor toggle. Default 'minecraft'. */
  theme?: 'minecraft' | 'minimal' | 'ambient' | 'off' | string;
  [key: string]: unknown;
}
export interface CursorSettings {
  enabled: boolean; mode: string; style?: string; color: string; outline: string;
  size: number; speed: number; hoverScale: number;
  trailIntensity: number; clickFeedback: boolean;
  [key: string]: unknown;
}
export interface CustomSection {
  id: string; title?: string; heading?: string; subheading?: string; body?: string;
  type?: string; visible?: boolean; order?: number;
  imageUrl?: string; videoUrl?: string; buttonText?: string; buttonUrl?: string;
  items?: unknown[];
  [key: string]: unknown;
}
export interface LayoutSettings {
  sectionPadding: number; sectionMargin: number; sectionWidth: number;
  alignment: string; cardLayout: string; customSections: CustomSection[];
  [key: string]: unknown;
}
export interface SeoSettings {
  title: string; description: string; ogTitle: string; ogDescription: string;
  ogImageUrl: string; faviconUrl: string;
  [key: string]: unknown;
}
export interface SiteSettings {
  siteTitle: string; navEnabled: boolean; footerText: string;
  reducedMotion: boolean; performanceMode: boolean;
  accessibility: { highContrast: boolean; largeText: boolean; focusVisible: boolean } | boolean;
  [key: string]: unknown;
}
export interface ResumeSettings {
  url: string; buttonText: string; placement: string; enabled: boolean;
  [key: string]: unknown;
}
export interface AnimationConfig {
  enabled?: boolean; preset?: string; type?: string;
  scrollAnimation?: string; hoverAnimation?: string;
  duration?: number; delay?: number; distance?: number;
  stagger?: number; staggerInterval?: number;
  threshold?: number; scrollThreshold?: number;
  once?: boolean; intensity?: number; speed?: number; easing?: string;
  [key: string]: unknown;
}
export interface SavedPreset { id?: string; name?: string; [key: string]: unknown }
export interface Palette { id?: string; name?: string; colors?: Record<string, string>; [key: string]: unknown }

export interface AuraSettings { enabled?: boolean; intensity?: number; speed?: number; color1?: string; color2?: string; color3?: string; [key:string]: unknown }
export interface CustomizeSettings { [key:string]: any }
export interface Theme {
  fontFamily: string; headingFont: string; baseFontSize: number; headingSize: number; fontWeight: number;
  lineHeight: number; letterSpacing: number; bg: string; bgSecondary: string;
  accent: string; accent2: string; accent3?: string; text: string; muted: string; card: string; border: string;
  gradientFrom: string; gradientTo: string; sectionSpacing: number; containerWidth: number;
  cardRadius: number; gridColumns: number; animationsEnabled: boolean; animationSpeed: number;
  animationDuration: number; transitionStyle: string; scrollAnimation: string; hoverAnimation: string;
  designVersion?: number; themeUpdatedByAdminAt?: string; gradientAngle?: number; glassOpacity?: number; blurIntensity?: number;
  glowIntensity?: number; particleDensity?: number; transitionSpeed?: number; animationPreset?: string;
  particlesEnabled?: boolean; meshEnabled?: boolean; tiltEnabled?: boolean; glowEnabled?: boolean; shapesEnabled?: boolean;
  headingFontWeight?: number; shadowIntensity?: number; cursorEnabled?: boolean; cursorSize?: number; cursorStyle?: string;
  heroSize?: number; buttonStyle?: string; buttonRadius?: number; borderWidth?: number;
  cursorSpeed?: number; cursorHoverScale?: number; heroAnimation?: string;
  imageBlendEnabled?: boolean; imageBlendOpacity?: number; imageBlendPosition?: number; imageBlendSize?: number;
  idCardEnabled?: boolean; idCardTilt?: number; photoUrl?: string; photoZoom?: number;
  photoFocalX?: number; photoFocalY?: number; photoGrayscale?: number; photoRotate?: number;
  photoBrightness?: number; photoContrast?: number; photoSaturation?: number; pageTransitionStyle?: string;
  skillsWheelEnabled?: boolean; skillsWheelSpeed?: number; skillsWheelDirection?: string;
  terminalEnabled?: boolean; marqueeEnabled?: boolean; marqueeSpeed?: number; magneticEnabled?: boolean; scrollProgressEnabled?: boolean;
  // Admin Studio (designVersion 7, Paper & Ink)
  colorPreset?: string; typographyPreset?: string;
  displayFont?: string; navFont?: string; buttonFont?: string;
  mobileHeadingSize?: number; tabletHeadingSize?: number;
  mobileBaseFontSize?: number; tabletBaseFontSize?: number;
  textAlign?: string; textTransform?: string; textDecoration?: string; textOpacity?: number;
  sectionBg?: string; buttonBg?: string; buttonText?: string; hoverColor?: string; shadowColor?: string;
  animationDelay?: number; animationDistance?: number; staggerInterval?: number;
  scrollThreshold?: number; animationOnce?: boolean; animationIntensity?: number;
  perSectionAnimation?: Record<string, AnimationConfig>;
  elementAnimations?: Record<string, AnimationConfig>;
  animationPresets?: SavedPreset[]; savedAnimationPresets?: SavedPreset[];
  palettes?: Palette[];
  sectionPalettes?: Record<string, Palette | Record<string, string>>;
  sectionColors?: Record<string, Record<string, string>>;
  sectionStyles?: Record<string, Record<string, unknown>>;
  typographyPresets?: SavedPreset[]; savedTypographyPresets?: SavedPreset[];
  threeD?: Partial<ThreeDSettings>;
  scene3d?: Scene3DSettings;
  aura?: AuraSettings;
  customize?: CustomizeSettings;
  sound?: SoundSettings;
  cursor?: Partial<CursorSettings>;
  layout?: Partial<LayoutSettings>;
  seo?: Partial<SeoSettings>;
  settings?: Partial<SiteSettings>;
  resume?: Partial<ResumeSettings>;
  [key: string]: unknown;
}

export interface ResumeLink { label: string; url: string }
export interface Availability { enabled: boolean; text: string }
export interface Content {
  hero: {
    eyebrow: string; headline: string; subheadline: string; intro: string; location: string;
    email: string; github: string; linkedin: string; photoUrl: string; resumes: ResumeLink[];
    availability?: Availability;
  };
  about: {
    heading: string; body: string;
    education: { degree: string; institution: string; period: string; detail: string };
    interests: string[];
  };
  contact: { heading: string; body: string };
  now?: { heading: string; body: string };
  seo?: Partial<SeoSettings>;
  settings?: Partial<SiteSettings>;
  resume?: Partial<ResumeSettings>;
  footer?: { text: string } | string;
  customSections?: CustomSection[];
  sectionsOrder: string[];
  hiddenSections: string[];
  [key: string]: unknown;
}

export interface Project {
  _id?: string; slug: string; title: string; summary: string; description: string;
  tags: string[]; category: string; githubUrl: string; liveUrl: string; imageUrl: string;
  gallery?: string[];
  featured: boolean; order: number; published: boolean; visible?: boolean;
  createdAt?: string; updatedAt?: string;
}
export interface GithubStats {
  stars: number; forks: number; watchers: number; openIssues: number;
  language: string | null; updatedAt: string | null; pushedAt: string | null;
}
export interface Skill {
  _id?: string; name: string; category: string; level: number; order: number;
  description?: string; visible?: boolean;
}
export interface Experience {
  _id?: string; role: string; organisation: string; period: string; type: string;
  description: string; order: number;
  responsibilities?: string[]; linkUrl?: string; imageUrl?: string; visible?: boolean;
}
export interface Certificate {
  _id?: string; title: string; issuer: string; year: string; imageUrl: string;
  credentialUrl: string; order: number;
  issueDate?: string; documentUrl?: string; visible?: boolean;
}
export interface ShelfItem {
  _id?: string; title: string; type: string; author?: string; source?: string;
  url?: string; status?: string; note?: string; description?: string;
  imageUrl?: string; visible?: boolean; order: number;
  createdAt?: string; updatedAt?: string;
}
export interface GuestbookEntry {
  _id: string; name: string; message: string;
  status?: 'pending' | 'approved' | 'rejected'; createdAt: string;
}
export interface MediaFile {
  _id: string; id?: string; filename: string; originalName?: string;
  folder: string; alt: string; contentType: string; size: number; url: string;
  createdAt?: string; updatedAt?: string;
}
export interface SiteData {
  content: Content; theme: Theme; projects: Project[]; skills: Skill[];
  experience: Experience[]; certificates: Certificate[]; shelf?: ShelfItem[];
  draftUpdatedAt?: string | null; publishedUpdatedAt?: string | null; lastPublishedAt?: string | null;
  fromApi: boolean;
}
export interface ContactMessage {
  _id: string; name: string; email: string; subject: string; message: string;
  read: boolean; createdAt: string;
}
