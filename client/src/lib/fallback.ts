// Bundled Editorial Clay & Sage copy of Aranyan's real data so the public site still renders
// if the API is unreachable (e.g. static preview). Live data from the API
// always takes precedence; the contact form requires the API.
export const fallbackTheme = {
  designVersion: 6,
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Space Grotesk', 'Inter', system-ui, sans-serif",
  baseFontSize: 16, headingSize: 52, fontWeight: 400, headingFontWeight: 600, lineHeight: 1.65, letterSpacing: -0.2,
  bg: '#101613', bgSecondary: '#171F1A', accent: '#E08A63', accent2: '#A9C29A', accent3: '#D6B47C',
  text: '#F2EDE4', muted: '#C9C0AC', card: '#1C2620', border: '#35443A',
  gradientFrom: '#C96F4A', gradientTo: '#C9A86A', gradientAngle: 135,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 16, gridColumns: 2,
  glassOpacity: 0.9, blurIntensity: 8, glowIntensity: 0.04, particleDensity: 0.35, shadowIntensity: 0.35, transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out', scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  particlesEnabled: false, meshEnabled: true, tiltEnabled: false, glowEnabled: false, shapesEnabled: false,
  cursorEnabled: true, cursorSize: 36, cursorStyle: 'ring',
  heroSize: 125, buttonStyle: 'solid', buttonRadius: 10, borderWidth: 1,
  cursorSpeed: 1, cursorHoverScale: 1.55, heroAnimation: 'chars',
  imageBlendEnabled: true, imageBlendOpacity: 0.32, imageBlendPosition: 78, imageBlendSize: 62,
  idCardEnabled: true, idCardTilt: 6, pageTransitionStyle: 'mask',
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
  sectionsOrder: ['hero', 'about', 'now', 'skills', 'projects', 'experience', 'certifications', 'contact'],
  hiddenSections: [] as string[],
};

export const fallbackSkills = [
  { name: 'Python', category: 'Programming', level: 0, order: 1 },
  { name: 'SQL', category: 'Programming', level: 0, order: 2 },
  { name: 'JavaScript', category: 'Programming', level: 0, order: 3 },
  { name: 'HTML', category: 'Programming', level: 0, order: 4 },
  { name: 'CSS', category: 'Programming', level: 0, order: 5 },
  { name: 'Machine Learning', category: 'AI and Machine Learning', level: 0, order: 1 },
  { name: 'XGBoost', category: 'AI and Machine Learning', level: 0, order: 2 },
  { name: 'SHAP', category: 'AI and Machine Learning', level: 0, order: 3 },
  { name: 'AI Fundamentals', category: 'AI and Machine Learning', level: 0, order: 4 },
  { name: 'Apache Spark', category: 'Data Engineering and Analytics', level: 0, order: 1 },
  { name: 'Big Data Analytics', category: 'Data Engineering and Analytics', level: 0, order: 2 },
  { name: 'MongoDB', category: 'Data Engineering and Analytics', level: 0, order: 3 },
  { name: 'Data Processing', category: 'Data Engineering and Analytics', level: 0, order: 4 },
  { name: 'AWS', category: 'Cloud and Tools', level: 0, order: 1 },
  { name: 'Git', category: 'Cloud and Tools', level: 0, order: 2 },
  { name: 'GitHub', category: 'Cloud and Tools', level: 0, order: 3 },
  { name: 'FastAPI', category: 'Cloud and Tools', level: 0, order: 4 },
];

export const fallbackProjects = [
  {
    slug: 'water-quality-prediction',
    title: 'Water Quality Prediction',
    summary: 'Machine learning project using water-quality parameters and Water Quality Index-based classification.',
    description: 'A machine learning project that works with water-quality parameters and Water Quality Index-based classification, covering data processing, model training and interpretation with XGBoost and SHAP.',
    tags: ['Python', 'Machine Learning', 'XGBoost', 'SHAP', 'Data Processing'],
    category: 'AI / ML', githubUrl: '', liveUrl: '', imageUrl: '', featured: true, order: 1, published: true,
  },
  {
    slug: 'presenti-attendance-management-system',
    title: 'Presenti — Attendance Management System',
    summary: 'Attendance management platform with role-based dashboards and backend authentication.',
    description: 'An attendance management platform with role-based dashboards and backend authentication using JWT and bcrypt, a FastAPI backend, MongoDB storage and Recharts visualisations.',
    tags: ['Python', 'FastAPI', 'MongoDB', 'JWT', 'bcrypt', 'Recharts'],
    category: 'Software', githubUrl: '', liveUrl: '', imageUrl: '', featured: true, order: 2, published: true,
  },
  {
    slug: 'teaching-without-towers',
    title: 'Teaching Without Towers',
    summary: 'A no-network mobile education system designed for nomadic and remote communities.',
    description: 'A no-network mobile education system designed for nomadic and remote communities, with offline learning content and peer-to-peer synchronisation for places where connectivity is scarce.',
    tags: ['TypeScript', 'Offline-First', 'Mobile', 'Accessibility'],
    category: 'Software', githubUrl: '', liveUrl: '', imageUrl: '', featured: true, order: 3, published: true,
  },
];

export const fallbackExperience = [
  { role: 'FOSS Core Team', organisation: 'Free and Open Source Software Society (FOSS), SRM Tiruchirappalli', period: '', type: 'Leadership', description: 'Technical community and core team involvement, including hackathons, workshops and technical events.', order: 1 },
  { role: 'YUVA — Event Organiser', organisation: 'YUVA', period: '', type: 'Leadership', description: 'Event organisation and coordination experience with YUVA events.', order: 2 },
  { role: 'Med-Ai-Thon 2025 — Organiser', organisation: 'Med-Ai-Thon', period: '2025', type: 'Leadership', description: 'Helped organise the Med-Ai-Thon medical hackathon, supporting coordination, planning and teamwork between technical and healthcare participants.', order: 3 },
  { role: 'Med-Ai-Thon 2026 — Organiser', organisation: 'Med-Ai-Thon', period: '2026', type: 'Leadership', description: 'Helped organise the Med-Ai-Thon medical hackathon, supporting coordination, planning and teamwork between technical and healthcare participants.', order: 4 },
  { role: 'AI & Data Analytics Intern', organisation: 'AICTE + Shell India + Edunet Foundation (Virtual)', period: 'Jun 2025 – Jul 2025', type: 'Internship', description: 'Worked on data preprocessing, visualisation, machine-learning workflows and model evaluation; developed and presented an analytics-focused project under industry mentorship.', order: 5 },
  { role: 'Android Developer Virtual Intern', organisation: 'Google for Developers + AICTE + EduSkills (Virtual)', period: 'Jul 2025 – Sep 2025', type: 'Internship', description: 'Gained practical exposure to Android application development concepts, digital tools and software workflows.', order: 6 },
  { role: 'Cybersecurity Virtual Intern', organisation: 'VOIS + AICTE + Edunet Foundation (Virtual)', period: '2025', type: 'Internship', description: 'Developed foundational knowledge of cybersecurity concepts, digital systems and secure computing practices.', order: 7 },
];

export const fallbackCertificates = [
  { title: 'Artificial Intelligence Fundamentals', issuer: 'IBM', year: '', imageUrl: '', credentialUrl: '', order: 1 },
  { title: 'Introduction to Big Data with Spark and Hadoop', issuer: 'IBM', year: '', imageUrl: '', credentialUrl: '', order: 2 },
  { title: 'Database Structures and Management', issuer: 'Meta', year: '', imageUrl: '', credentialUrl: '', order: 3 },
  { title: 'Introduction to Generative AI', issuer: 'Google Cloud', year: '', imageUrl: '', credentialUrl: '', order: 4 },
  { title: 'Probability and Statistics', issuer: 'University of London', year: '', imageUrl: '', credentialUrl: '', order: 5 },
  { title: 'MongoDB: Introduction, Data Modeling & Aggregation', issuer: 'MongoDB', year: '', imageUrl: '', credentialUrl: '', order: 6 },
  { title: 'Dynamic Programming and Greedy Algorithms', issuer: 'Coursework / Certification', year: '', imageUrl: '', credentialUrl: '', order: 7 },
];
