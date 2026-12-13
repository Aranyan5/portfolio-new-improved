// Bundled Paper & Ink copy of Aranyan's real data so the public site still renders
// if the API is unreachable (e.g. static preview). Live data from the API
// always takes precedence; the contact form requires the API.
export const fallbackTheme = {
  designVersion: 7, colorPreset: 'paper-ink', typographyPreset: 'editorial',
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  displayFont: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  navFont: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  buttonFont: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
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
  glassOpacity: 0.92, blurIntensity: 6, glowIntensity: 0.03, particleDensity: 0.25, shadowIntensity: 0.22, transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out', scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  animationDelay: 0, animationDistance: 24, staggerInterval: 0.08,
  scrollThreshold: 0.15, animationOnce: true, animationIntensity: 1,
  perSectionAnimation: {}, elementAnimations: {}, animationPresets: [], savedAnimationPresets: [],
  palettes: [], sectionPalettes: {}, sectionColors: {}, sectionStyles: {},
  typographyPresets: [], savedTypographyPresets: [],
  particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
  cursorEnabled: true, cursorSize: 36, cursorStyle: 'ring', cursorSpeed: 1, cursorHoverScale: 1.55,
  cursor: { enabled: true, mode: 'ring', style: 'ring', color: '#B63A1F', outline: '#B63A1F', size: 36, speed: 1, hoverScale: 1.55, trailIntensity: 0, clickFeedback: true },
  threeD: { enabled: false, perspective: 1000, rotationIntensity: 1, rotateX: 0, rotateY: 0, rotateZ: 0, scale: 1, speed: 1, floatingIntensity: 0.5, mouseSensitivity: 0.5, lightingDirection: 'top-left', shadowIntensity: 0.35, depth: 24, duration: 0.6, performance: 'balanced', playfulEnabled: true, idCardFlip: true, floatingShapes: true, projectFan: true, wheelDepth: true, certLift: true, buttonPress: true, scrollReveal3d: true, mouseParallax: true, confetti: true, playfulIntensity: 0.7, cube3d: true, paperStack: true, timelineFlip: true, ticketFold: true, footerMonogram: true, scrollRing: true, galleryCarousel: false, graphEnabled: true, graphStyle: 'paper', graphHeight: 180, graphRotation: -8, graphColourMode: 'palette', },
  layout: { sectionPadding: 112, sectionMargin: 0, sectionWidth: 1200, alignment: 'left', cardLayout: 'grid', customSections: [] },
  seo: { title: 'Aranyan T. — Building Intelligent Systems', description: 'Portfolio of Aranyan T., B.Tech CSE (Big Data Analytics) student at SRM Institute of Science and Technology, Tiruchirappalli.', ogTitle: 'Aranyan T. — Building Intelligent Systems', ogDescription: 'AI/ML, big data and software development portfolio of Aranyan T. (SRM Tiruchirappalli, expected 2027).', ogImageUrl: '', faviconUrl: '' },
  settings: { siteTitle: 'Aranyan T.', navEnabled: true, footerText: 'Aranyan T. — Building intelligent systems.', reducedMotion: false, performanceMode: false, accessibility: { highContrast: false, largeText: false, focusVisible: true } },
  resume: { url: '/resumes/Aranyan-T-SDE.pdf', buttonText: 'Download Resume PDF', placement: 'footer', enabled: true },
  heroSize: 125, buttonStyle: 'solid', buttonRadius: 10, borderWidth: 1, heroAnimation: 'chars',
  imageBlendEnabled: true, imageBlendOpacity: 0.12, imageBlendPosition: 86, imageBlendSize: 46,
  idCardEnabled: true, idCardTilt: 6, photoUrl: '', photoZoom: 1, photoFocalX: 50, photoFocalY: 20, photoGrayscale: 0, photoRotate: 0, photoBrightness: 1, photoContrast: 1, photoSaturation: 1, pageTransitionStyle: 'mask',
  skillsWheelEnabled: true, skillsWheelSpeed: 1, skillsWheelDirection: 'clockwise',
  terminalEnabled: true, marqueeEnabled: true, marqueeSpeed: 1, magneticEnabled: true, scrollProgressEnabled: true,
};

export const fallbackContent = {
  hero: {
    eyebrow: 'B.Tech CSE · Big Data Analytics · SRM Tiruchirappalli',
    headline: 'Aranyan T.',
    subheadline: 'Building Intelligent Systems. Creating Meaningful Digital Experiences.',
    intro:
      'I am a B.Tech Computer Science and Engineering student specialising in Big Data Analytics at SRM Institute of Science and Technology, Tiruchirappalli (expected 2027). I work across artificial intelligence, machine learning, big data and software development — building practical systems from data to product.',
    location: 'Thanjavur, Tamil Nadu, India',
    email: 'aranyan098@gmail.com',
    github: 'https://github.com/Aranyan5',
    linkedin: 'https://www.linkedin.com/in/aranyan-t',
    photoUrl: '',
    availability: { enabled: true, text: 'Open to internships & project work' },
    resumes: [
      { label: 'Software Developer', url: '/resumes/Aranyan-T-SDE.pdf' },
      { label: 'AI & Data Engineering', url: '/resumes/Aranyan-T-AI-Data-Engineering.pdf' },
      { label: 'Data Analyst', url: '/resumes/Aranyan-T-Data-Analyst.pdf' },
    ],
  },
  about: {
    heading: 'About',
    body: 'I study B.Tech Computer Science and Engineering — Big Data Analytics at SRM Institute of Science and Technology, Tiruchirappalli, with expected graduation in 2027. My interests span Artificial Intelligence, Machine Learning, Big Data, Data Engineering and Software Development. I enjoy taking messy data, understanding what it actually says, and building software around it that people can use. Outside the classroom I contribute to technical communities and help organise hackathons and events.',
    education: {
      degree: 'B.Tech — Computer Science and Engineering (Big Data Analytics)',
      institution: 'SRM Institute of Science and Technology, Tiruchirappalli',
      period: 'Expected graduation: 2027',
      detail: '',
    },
    interests: [
      'Artificial Intelligence',
      'Machine Learning',
      'Big Data',
      'Data Engineering',
      'Software Development',
    ],
  },
  now: {
    heading: 'Currently exploring',
    body: 'Currently exploring practical AI/ML systems, big data pipelines with Apache Spark, and how data engineering and software development fit together — building small, real projects as I learn.',
  },
  contact: {
    heading: 'Contact',
    body: 'I am open to internships, project work and conversations around data, AI/ML and software development. Send a note below — it is saved to my inbox and I reply myself.',
  },
  seo: { title: 'Aranyan T. — Building Intelligent Systems', description: 'Portfolio of Aranyan T., B.Tech CSE (Big Data Analytics) student at SRM Institute of Science and Technology, Tiruchirappalli, working across AI/ML, big data and software development.', ogTitle: 'Aranyan T. — Building Intelligent Systems', ogDescription: 'AI/ML, big data and software development portfolio of Aranyan T. (SRM Tiruchirappalli, expected 2027).', ogImageUrl: '', faviconUrl: '' },
  settings: { siteTitle: 'Aranyan T.', navEnabled: true, footerText: 'Aranyan T. — Building intelligent systems.', reducedMotion: false, performanceMode: false, accessibility: { highContrast: false, largeText: false, focusVisible: true } },
  resume: { url: '/resumes/Aranyan-T-SDE.pdf', buttonText: 'Download Resume PDF', placement: 'footer', enabled: true },
  footer: { text: 'Aranyan T. — Building intelligent systems.' },
  customSections: [] as unknown[],
  sectionsOrder: ['hero', 'about', 'now', 'skills', 'projects', 'experience', 'certifications', 'contact'],
  hiddenSections: [] as string[],
};

export const fallbackSkills = [
  { name: 'Python', category: 'Programming', level: 0, description: '', visible: true, order: 1 },
  { name: 'SQL', category: 'Programming', level: 0, description: '', visible: true, order: 2 },
  { name: 'JavaScript', category: 'Programming', level: 0, description: '', visible: true, order: 3 },
  { name: 'HTML', category: 'Programming', level: 0, description: '', visible: true, order: 4 },
  { name: 'CSS', category: 'Programming', level: 0, description: '', visible: true, order: 5 },
  { name: 'Machine Learning', category: 'AI and Machine Learning', level: 0, description: '', visible: true, order: 1 },
  { name: 'XGBoost', category: 'AI and Machine Learning', level: 0, description: '', visible: true, order: 2 },
  { name: 'SHAP', category: 'AI and Machine Learning', level: 0, description: '', visible: true, order: 3 },
  { name: 'AI Fundamentals', category: 'AI and Machine Learning', level: 0, description: '', visible: true, order: 4 },
  { name: 'Apache Spark', category: 'Data Engineering and Analytics', level: 0, description: '', visible: true, order: 1 },
  { name: 'Big Data Analytics', category: 'Data Engineering and Analytics', level: 0, description: '', visible: true, order: 2 },
  { name: 'MongoDB', category: 'Data Engineering and Analytics', level: 0, description: '', visible: true, order: 3 },
  { name: 'Data Processing', category: 'Data Engineering and Analytics', level: 0, description: '', visible: true, order: 4 },
  { name: 'AWS', category: 'Cloud and Tools', level: 0, description: '', visible: true, order: 1 },
  { name: 'Git', category: 'Cloud and Tools', level: 0, description: '', visible: true, order: 2 },
  { name: 'GitHub', category: 'Cloud and Tools', level: 0, description: '', visible: true, order: 3 },
  { name: 'FastAPI', category: 'Cloud and Tools', level: 0, description: '', visible: true, order: 4 },
];

export const fallbackProjects = [
  {
    slug: 'water-quality-prediction',
    title: 'Water Quality Prediction',
    summary: 'Machine learning project using water-quality parameters and Water Quality Index-based classification.',
    description: 'A machine learning project that works with water-quality parameters and Water Quality Index-based classification, covering data processing, model training and interpretation with XGBoost and SHAP.',
    tags: ['Python', 'Machine Learning', 'XGBoost', 'SHAP', 'Data Processing'],
    category: 'AI / ML', githubUrl: '', liveUrl: '', imageUrl: '', featured: true, order: 1, gallery: [] as string[], published: true, visible: true,
  },
  {
    slug: 'presenti-attendance-management-system',
    title: 'Presenti — Attendance Management System',
    summary: 'Attendance management platform with role-based dashboards and backend authentication.',
    description: 'An attendance management platform with role-based dashboards and backend authentication using JWT and bcrypt, a FastAPI backend, MongoDB storage and Recharts visualisations.',
    tags: ['Python', 'FastAPI', 'MongoDB', 'JWT', 'bcrypt', 'Recharts'],
    category: 'Software', githubUrl: '', liveUrl: '', imageUrl: '', featured: true, order: 2, gallery: [] as string[], published: true, visible: true,
  },
  {
    slug: 'teaching-without-towers',
    title: 'Teaching Without Towers',
    summary: 'A no-network mobile education system designed for nomadic and remote communities.',
    description: 'A no-network mobile education system designed for nomadic and remote communities, with offline learning content and peer-to-peer synchronisation for places where connectivity is scarce.',
    tags: ['TypeScript', 'Offline-First', 'Mobile', 'Accessibility'],
    category: 'Software', githubUrl: '', liveUrl: '', imageUrl: '', featured: true, order: 3, gallery: [] as string[], published: true, visible: true,
  },
];

export const fallbackExperience = [
  { role: 'FOSS Core Team', organisation: 'Free and Open Source Software Society (FOSS), SRM Tiruchirappalli', period: '', type: 'Leadership', description: 'Technical community and core team involvement, including hackathons, workshops and technical events.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 1 },
  { role: 'YUVA — Event Organiser', organisation: 'YUVA', period: '', type: 'Leadership', description: 'Event organisation and coordination experience with YUVA events.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 2 },
  { role: 'Med-Ai-Thon 2025 — Organiser', organisation: 'Med-Ai-Thon', period: '2025', type: 'Leadership', description: 'Helped organise the Med-Ai-Thon medical hackathon, supporting coordination, planning and teamwork between technical and healthcare participants.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 3 },
  { role: 'Med-Ai-Thon 2026 — Organiser', organisation: 'Med-Ai-Thon', period: '2026', type: 'Leadership', description: 'Helped organise the Med-Ai-Thon medical hackathon, supporting coordination, planning and teamwork between technical and healthcare participants.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 4 },
  { role: 'AI & Data Analytics Intern', organisation: 'AICTE + Shell India + Edunet Foundation (Virtual)', period: 'Jun 2025 – Jul 2025', type: 'Internship', description: 'Worked on data preprocessing, visualisation, machine-learning workflows and model evaluation; developed and presented an analytics-focused project under industry mentorship.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 5 },
  { role: 'Android Developer Virtual Intern', organisation: 'Google for Developers + AICTE + EduSkills (Virtual)', period: 'Jul 2025 – Sep 2025', type: 'Internship', description: 'Gained practical exposure to Android application development concepts, digital tools and software workflows.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 6 },
  { role: 'Cybersecurity Virtual Intern', organisation: 'VOIS + AICTE + Edunet Foundation (Virtual)', period: '2025', type: 'Internship', description: 'Developed foundational knowledge of cybersecurity concepts, digital systems and secure computing practices.', responsibilities: [] as string[], linkUrl: '', imageUrl: '', visible: true, order: 7 },
];

export const fallbackCertificates = [
  { title: 'Artificial Intelligence Fundamentals', issuer: 'IBM', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 1 },
  { title: 'Introduction to Big Data with Spark and Hadoop', issuer: 'IBM', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 2 },
  { title: 'Database Structures and Management', issuer: 'Meta', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 3 },
  { title: 'Introduction to Generative AI', issuer: 'Google Cloud', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 4 },
  { title: 'Probability and Statistics', issuer: 'University of London', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 5 },
  { title: 'MongoDB: Introduction, Data Modeling & Aggregation', issuer: 'MongoDB', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 6 },
  { title: 'Dynamic Programming and Greedy Algorithms', issuer: 'Coursework / Certification', year: '', imageUrl: '', credentialUrl: '', issueDate: '', documentUrl: '', visible: true, order: 7 },
];

export const fallbackShelf = [
  { title: 'Practical AI/ML systems', type: 'topic', author: '', source: '', url: '', status: 'learning', note: '', description: '', imageUrl: '', visible: true, order: 1 },
  { title: 'Apache Spark data pipelines', type: 'topic', author: '', source: '', url: '', status: 'learning', note: '', description: '', imageUrl: '', visible: true, order: 2 },
  { title: 'Data engineering & software development', type: 'topic', author: '', source: '', url: '', status: 'learning', note: '', description: '', imageUrl: '', visible: true, order: 3 },
];
