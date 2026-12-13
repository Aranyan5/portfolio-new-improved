import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { SiteData } from './lib/types';
import { loadPublishedVersion, loadSite } from './lib/api';
import { scaledDuration, themeVars } from './components/ui';
import Home from './pages/Home';
import ProjectDetail from './pages/ProjectDetail';
import Admin from './pages/Admin';

/** Paper & Ink loading screen: monogram + sliding progress rule. */
function Loading() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading portfolio"
      style={{ background: 'radial-gradient(60% 50% at 50% 38%, rgba(114,140,165,.16), transparent 70%), #0B0E12' }}>
      <div className="text-center">
        <p className="loader-logo font-heading text-6xl font-extrabold tracking-tight" style={{ color: '#F3F4F2' }}>
          A<span style={{ background: 'linear-gradient(92deg,#B6C2CE,#B18C68)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>T.</span>
        </p>
        <div className="mx-auto mt-7 h-[3px] w-44 overflow-hidden rounded-full" style={{ background: 'rgba(26,29,33,.14)' }} aria-hidden>
          <div className="loader-bar h-full w-1/3 rounded-full" style={{ background: 'linear-gradient(90deg,#B6C2CE,#728CA5,#B18C68)' }} />
        </div>
        <p className="mt-5 text-sm" style={{ color: '#5C5548' }}>Loading portfolio…</p>
      </div>
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center px-6 text-center" style={{ background: '#0B0E12', color: '#F3F4F2' }}>
        <div>
          <p className="font-heading text-2xl font-bold">Something hiccuped.</p>
          <p className="mt-2 text-sm">The portfolio hit a display error — reloading usually fixes it.</p>
          <button className="mt-5 rounded-lg px-5 py-2.5 text-sm font-medium text-white" style={{ background: '#B6C2CE', color: '#0B0E12' }}
            onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    );
  }
}

export default function App() {
  const [site, setSite] = useState<SiteData | null>(null);
  const location = useLocation();
  const reduce = useReducedMotion();
  const prevPath = useRef(location.pathname);

  useEffect(() => { loadSite().then(setSite); }, [location.pathname === '/']);
  /* Real-time: poll the lightweight published-version endpoint every 15s
     (paused while the tab is hidden); refetch the site only on change, so
     published edits appear without a manual refresh. */
  const versionRef = useRef<string | null>(null);
  useEffect(() => {
    let alive = true;
    const check = async () => {
      if (document.hidden || location.pathname.startsWith('/admin')) return;
      const v = await loadPublishedVersion();
      if (!alive || !v) return;
      if (versionRef.current === null) { versionRef.current = v; return; }
      if (v !== versionRef.current) {
        versionRef.current = v;
        const fresh = await loadSite();
        if (alive && fresh.fromApi) setSite(fresh);
      }
    };
    void check();
    const id = setInterval(check, 15000);
    const onVis = () => { if (!document.hidden) void check(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [location.pathname]);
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
  const czDur = (site.theme as any).customize?.transitionDuration; const duration = scaledDuration(site.theme, (typeof czDur === 'number' ? czDur : site.theme.transitionSpeed ?? 350) / 1000);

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
          <ErrorBoundary><Routes location={location}>
            <Route path="/" element={<Home site={site} />} />
            <Route path="/projects/:slug" element={<ProjectDetail site={site} />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes></ErrorBoundary>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
