import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { SiteData } from './lib/types';
import { loadSite } from './lib/api';
import { scaledDuration, themeVars } from './components/ui';
import Home from './pages/Home';
import ProjectDetail from './pages/ProjectDetail';
import Admin from './pages/Admin';

/** Charcoal loading screen: monogram + sliding progress rule. */
function Loading() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading portfolio"
      style={{ background: 'radial-gradient(60% 50% at 50% 38%, rgba(201,111,74,.14), transparent 70%), #101613' }}>
      <div className="text-center">
        <p className="loader-logo font-heading text-6xl font-extrabold tracking-tight" style={{ color: '#F4F4F5' }}>
          A<span style={{ background: 'linear-gradient(92deg,#E08A63,#D6B47C)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>T.</span>
        </p>
        <div className="mx-auto mt-7 h-[3px] w-44 overflow-hidden rounded-full" style={{ background: 'rgba(244,244,245,.12)' }} aria-hidden>
          <div className="loader-bar h-full w-1/3 rounded-full" style={{ background: 'linear-gradient(90deg,#C96F4A,#A9C29A,#C9A86A)' }} />
        </div>
        <p className="mt-5 text-sm" style={{ color: '#A1A1AA' }}>Loading portfolio…</p>
      </div>
    </div>
  );
}

export default function App() {
  const [site, setSite] = useState<SiteData | null>(null);
  const location = useLocation();
  const reduce = useReducedMotion();
  const prevPath = useRef(location.pathname);

  useEffect(() => { loadSite().then(setSite); }, [location.pathname === '/']);
  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 60);
    } else if (!location.pathname.startsWith('/admin')) {
      window.scrollTo({ top: 0 });
    }
  }, [location, reduce]);

  if (!site) return <Loading />;

  const animate = site.theme.animationsEnabled && !reduce;
  // Directional page change: deeper route slides in from the right,
  // returning home from the left; admin stays a calm fade.
  const depth = (p: string) => (p.startsWith('/projects/') ? 2 : p.startsWith('/admin') ? 1 : 0);
  const direction = Math.sign(depth(location.pathname) - depth(prevPath.current)) || 1;
  prevPath.current = location.pathname;
  const duration = scaledDuration(site.theme, (site.theme.transitionSpeed ?? 350) / 1000);

  return (
    <div style={themeVars(site.theme)} className={`min-h-screen btn-style-${site.theme.buttonStyle || 'solid'}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={animate ? (site.theme.pageTransitionStyle === 'fade'
            ? { opacity: 0 }
            : site.theme.pageTransitionStyle === 'slide'
              ? { opacity: 0, x: 42 * direction }
              : { opacity: 0, x: 26 * direction, clipPath: 'inset(0 0 100% 0)' }) : false}
          animate={{ opacity: 1, x: 0, clipPath: 'inset(0 0 0% 0)' }}
          exit={animate ? (site.theme.pageTransitionStyle === 'fade'
            ? { opacity: 0 }
            : site.theme.pageTransitionStyle === 'slide'
              ? { opacity: 0, x: -32 * direction }
              : { opacity: 0, x: -18 * direction, clipPath: 'inset(100% 0 0 0)' }) : undefined}
          transition={{ duration, ease: site.theme.transitionStyle === 'linear' ? 'linear' : site.theme.transitionStyle === 'ease-in-out' ? 'easeInOut' : [0.22, 1, 0.36, 1] }}
        >
          <Routes location={location}>
            <Route path="/" element={<Home site={site} />} />
            <Route path="/projects/:slug" element={<ProjectDetail site={site} />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
