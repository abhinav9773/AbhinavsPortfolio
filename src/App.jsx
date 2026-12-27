import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  motion, useScroll, useTransform, useSpring, useVelocity, useMotionValue, useMotionValueEvent, useReducedMotion, useInView, AnimatePresence,
} from 'framer-motion';
import Lenis from 'lenis';
// ⬇ YOUR existing Three.js component. Untouched. Change the path/name if yours differs.
import HeroScene from './three/Scene';
import Preloader from './components/Preloader';
import SkillsPit from './components/SkillsPit';
import PlacementPilotImg from './assets/projects/PlacementPilot.png';
import UrbanWatchImg from './assets/projects/UrbanWatch.png';
import OSTutorImg from './assets/projects/OSTutor.png';
import weatherImg from './assets/projects/weather.png';
import vitImg from './assets/projects/vit.png';
import vionyxImg from './assets/projects/vionyx.png';

const SnakeCard = lazy(() => import('./components/SnakeCard'));

/* ---------- CONTENT (edit links here) ---------- */
const LINKS = {
  email: 'abhinavsharma9773@gmail.com',
  linkedin: 'https://www.linkedin.com/in/abhinav-sharma-3a7b96316',
  leetcode: 'https://leetcode.com/u/abhinavsharma17/',
  github: 'https://github.com/abhinav9773',
  resume: '/Abhinav_Sharma_Resume.pdf',
};
const PROJECTS = [
  {
    n: '01', title: 'PlacementPilot AI', live: 'https://placementpilotai.vercel.app', github: 'https://github.com/abhinav9773/PlacementPilotAI', img: PlacementPilotImg,
    tint: { card: '#F2EEFE', pill: '#E3DAFB', border: 'rgba(102, 68, 235, 0.22)' },
    line: 'Mock interviews that talk back. Text and video rounds across DSA, HR, Technical and System Design, with follow-up questions generated live.',
    pts: ['Resume-aware questions from PDF upload', 'Feedback engine + 4-week study roadmaps', 'Google OAuth, analytics dashboards'],
    stack: ['React', 'Node', 'Express', 'GPT-OSS 120B']
  },
  {
    n: '02', title: 'UrbanWatch', live: 'https://urban-watch-frontend.vercel.app', github: 'https://github.com/abhinav9773/UrbanWatch-frontend', img: UrbanWatchImg,
    tint: { card: '#FDF0F7', pill: '#FAD8EB', border: 'rgba(214, 70, 145, 0.22)' },
    line: 'A civic complaint system where citizens report, admins assign and field engineers resolve, with a 72-hour SLA clock running on every issue.',
    pts: ['3 role-based dashboards, 4 resolution stages', 'Geotagged reports with image evidence', 'Real-time notifications via Socket.io'],
    stack: ['React', 'MongoDB', 'Socket.io', 'Cloudinary']
  },
  {
    n: '03', title: 'OSTutor', live: 'https://os-tutor.vercel.app', github: 'https://github.com/abhinav9773/OSTutor', img: OSTutorImg,
    tint: { card: '#ECFBF7', pill: '#CCF4E9', border: 'rgba(22, 163, 142, 0.22)' },
    line: 'An operating-systems tutor that answers from the actual course material instead of guessing.',
    pts: ['Chunking, embeddings, ChromaDB search', 'Topic modules: scheduling, deadlocks, memory, sync'],
    stack: ['React', 'RAG', 'ChromaDB', 'Express']
  },
  {
    n: '04', title: 'Weather Dashboard', live: 'https://weather--dashboard.vercel.app', github: 'https://github.com/abhinav9773/Weather-Dashboard', img: weatherImg,
    tint: { card: '#FFF3EC', pill: '#FDE1D2', border: 'rgba(217, 119, 87, 0.22)' },
    line: 'Minimal weather dashboard with real-time data, forecasts, and clean UI design, responsive.',
    pts: ['Real-time weather data and forecasts', 'Clean responsive interface'],
    stack: ['API', 'Frontend', 'UX']
  },
  {
    n: '05', title: 'VIT Co-Creation Platform', live: 'https://co-creation-platform-vit.vercel.app', github: 'https://github.com/abhinav9773/Co-Relation-Platform-VIT', img: vitImg,
    tint: { card: '#EEF5FF', pill: '#D8E8FF', border: 'rgba(79, 125, 224, 0.22)' },
    line: 'A centralized platform at VIT connecting alumni and corporate relations to improve communication.',
    pts: ['Centralized alumni and corporate relations hub', 'Built for VIT collaboration'],
    stack: ['React', 'Web Platform', 'UI']
  },
  {
    n: '06', title: 'Vionyx', live: 'https://vionyx.vercel.app', github: 'https://github.com/abhinav9773/VIONYX', img: vionyxImg,
    tint: { card: '#F6EEFE', pill: '#E8D8FC', border: 'rgba(139, 92, 246, 0.22)' },
    line: 'A JavaScript-based banking app for managing accounts, transferring funds, and tracking transactions.',
    pts: ['Account management, fund transfers and transaction tracking', 'Clean client-side banking flows'],
    stack: ['Frontend', 'Design', 'React']
  },
];
const WORK = [
  { role: 'Frontend Developer Intern', org: 'MyPerro', when: '2026', text: 'Built the pre-order platform and wired Razorpay. 40+ orders during launch. Shipped 5+ reusable components.' },
  { role: 'Co-Secretary', org: 'IEEE PELS, VIT', when: '2025 —', text: 'Run a 30+ member team and 10+ events. Built a hackathon problem-allocation platform in 4 hours for 150+ participants.' },
  { role: 'Point of Contact', org: 'Gravitas ’25 · Hackovation', when: 'Sep 2025', text: '36-hour hackathon, 150+ participants, zero downtime. Also hosted BattleCode for 200+ and led 15 volunteers.' },
];
const INFO = [
  ['Education', 'B.Tech CSE, VIT Vellore', 'CGPA 8.81 · 2024 – 2028'],
  ['Now', 'Co-Secretary, IEEE PELS', '30+ member team · since Feb 2025'],
  ['Recently', 'Frontend Intern, MyPerro', 'Jan – Jul 2026'],
  ['Based in', 'Vellore, Tamil Nadu', 'Hybrid / remote friendly'],
];
// Stats counter section removed per user request.
const SKILLS = ['React', 'JavaScript', 'Tailwind', 'Three.js', 'Framer Motion', 'Node.js', 'Express', 'REST', 'MongoDB', 'ChromaDB', 'RAG', 'Git', 'Postman', 'Vercel', 'Render'];

/* ---------- SMALL PIECES ---------- */
function Cursor() {
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: prefersReduced ? 2000 : 500, damping: prefersReduced ? 120 : 40 });
  const sy = useSpring(y, { stiffness: prefersReduced ? 2000 : 500, damping: prefersReduced ? 120 : 40 });
  const [label, setLabel] = useState('');
  useEffect(() => {
    const mv = (e) => { x.set(e.clientX); y.set(e.clientY); const t = e.target.closest?.('[data-cursor]'); setLabel(t ? t.dataset.cursor : ''); };
    window.addEventListener('mousemove', mv); return () => window.removeEventListener('mousemove', mv);
  }, [x, y]);
  // white + difference blend = visible on cream, lavender/pink and deep plum backgrounds alike
  return (
    <motion.div style={{ x: sx, y: sy }} className="pointer-events-none fixed left-0 top-0 z-[100] hidden mix-blend-difference md:block">
      <motion.div animate={{ width: label ? 92 : 14, height: label ? 92 : 14, backgroundColor: label ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,1)' }}
        transition={prefersReduced ? { duration: 0.01 } : { type: 'spring', stiffness: 300, damping: 24 }}
        className="-translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white flex items-center justify-center">
        {label && <span className="mono text-[10px] text-white">{label}</span>}
      </motion.div>
    </motion.div>
  );
}

function Magnetic({ children, className = '' }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 200, damping: 15 }), y = useSpring(0, { stiffness: 200, damping: 15 });
  return (
    <motion.div ref={ref} style={prefersReduced ? undefined : { x, y }} className={`inline-block ${className}`}
      onMouseMove={(e) => {
        if (prefersReduced) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.35);
        y.set((e.clientY - r.top - r.height / 2) * 0.35);
      }}
      onMouseLeave={() => { x.set(0); y.set(0); }}>{children}</motion.div>
  );
}

function Words({ text, className = '', delay = 0, ready = true }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' });
  if (prefersReduced) return <span ref={ref} className={className}>{text}</span>;
  return (
    <span ref={ref} className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pr-[0.25em]">
          <motion.span className="inline-block" initial={{ y: '110%' }} animate={inView && ready ? { y: 0 } : {}}
            transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1], delay: delay + i * 0.05 }}>{w}</motion.span>
        </span>
      ))}
    </span>
  );
}

function ScrollWord({ w, p, range, reduced }) {
  const o = useTransform(p, range, [0.22, 1]);
  return <motion.span style={reduced ? undefined : { opacity: o }} className="mr-[0.25em] inline-block">{w}</motion.span>;
}
function ScrollParagraph({ text }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.5'] });
  const ws = text.split(' ');
  return <p ref={ref} className="text-3xl md:text-5xl leading-[1.15] font-medium tracking-tight">
    {ws.map((w, i) => <ScrollWord key={i} w={w} p={p} range={[i / ws.length, (i + 1) / ws.length]} reduced={prefersReduced} />)}
  </p>;
}

/* Preloader plays only once per page load (skips on subsequent soft mounts) */
let preloaderPlayed = false;

/* ---------- SECTIONS ---------- */
const NAV_ITEMS = ['Work', 'Projects', 'Skills', 'Contact'];

function Nav({ lenisRef }) {
  const { scrollYProgress } = useScroll();
  const prefersReduced = useReducedMotion();
  const [active, setActive] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const sheetRef = useRef(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    const ids = ['top', ...NAV_ITEMS.map((l) => l.toLowerCase())];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (!visible.length) return;
        const topEntry = visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        setActive(topEntry.target.id === 'top' ? '' : topEntry.target.id);
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (menuOpen) {
      wasOpen.current = true;
      lenis?.stop();
      const sheet = sheetRef.current;
      const focusable = sheet?.querySelectorAll('a[href], button:not([disabled])');
      if (focusable?.length) focusable[0].focus();
    } else if (wasOpen.current) {
      wasOpen.current = false;
      lenis?.start();
      menuBtnRef.current?.focus();
    }
  }, [menuOpen, lenisRef]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusable = Array.from(sheetRef.current.querySelectorAll('a[href], button:not([disabled])'));
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const scrollTo = (e, target) => {
    e.preventDefault();
    setMenuOpen(false);
    const lenis = lenisRef.current;
    const el = target === '#top' ? null : document.querySelector(target);
    const exactTop = el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : 0;
    if (lenis) {
      lenis.start();
      lenis.resize();
      lenis.scrollTo(target === '#top' ? 0 : exactTop, {
        immediate: !!prefersReduced,
      });
    } else if (target === '#top') {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    } else if (el) {
      window.scrollTo({ top: exactTop, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[95] flex justify-center px-4">
        <nav
          aria-label="Primary"
          className="pointer-events-auto relative flex w-full max-w-[720px] items-center justify-between overflow-hidden rounded-full border border-[var(--line)] bg-[var(--nav-surface)] px-4 py-2.5 text-[var(--ink)] backdrop-blur-md shadow-[0_12px_36px_rgba(42,27,77,0.10)]"
        >
          <a href="#top" onClick={(e) => scrollTo(e, '#top')} className="px-2 font-bold tracking-tight" data-cursor="Top">
            AS<span className="serif text-[var(--violet)]">.</span>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((l) => {
              const id = l.toLowerCase();
              const isActive = active === id;
              return (
                <a
                  key={l}
                  href={`#${id}`}
                  onClick={(e) => scrollTo(e, `#${id}`)}
                  className="mono relative rounded-full px-3 py-1.5 text-[var(--ink)] transition-colors"
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={prefersReduced ? { duration: 0.01 } : { type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[var(--lavender)]/55"
                    />
                  )}
                  <span className="relative z-10">{l}</span>
                </a>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <a
              href={LINKS.resume}
              target="_blank"
              rel="noopener noreferrer"
              className="mono hidden rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 text-[var(--ink)] transition-colors hover:border-[var(--violet)] hover:bg-[var(--violet)] hover:text-white md:inline-block"
            >
              Résumé ↗
            </a>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-sheet"
              aria-label="Open navigation menu"
              className="mono rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 text-[var(--ink)] md:hidden"
            >
              Menu
            </button>
          </div>

          <motion.div
            style={{ scaleX: scrollYProgress, background: 'linear-gradient(90deg, var(--violet), var(--pink), var(--teal))' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left"
          />
        </nav>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: '-6%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: '-6%' }}
            transition={prefersReduced ? { duration: 0.01 } : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            style={{ background: 'linear-gradient(160deg, var(--bg) 0%, #EFE6FB 65%, #FCEBF4 100%)' }}
            className="fixed inset-0 z-[98] flex flex-col justify-between px-6 py-6 text-[var(--ink)] touch-none md:hidden"
          >
            <div className="flex items-center justify-between">
              <a href="#top" onClick={(e) => scrollTo(e, '#top')} className="text-lg font-bold tracking-tight">
                AS<span className="serif text-[var(--violet)]">.</span>
              </a>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="mono rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[var(--ink)]"
              >
                Close ✕
              </button>
            </div>

            <nav aria-label="Mobile" className="flex flex-col gap-3">
              {NAV_ITEMS.map((l, i) => {
                const id = l.toLowerCase();
                return (
                  <motion.a
                    key={l}
                    href={`#${id}`}
                    onClick={(e) => scrollTo(e, `#${id}`)}
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={prefersReduced ? { duration: 0.01 } : { delay: 0.05 + i * 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="text-5xl font-bold tracking-tighter uppercase"
                  >
                    {l}
                  </motion.a>
                );
              })}
            </nav>

            <div className="flex items-center justify-between border-t border-[var(--line)] pt-5">
              <a
                href={LINKS.resume}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="mono rounded-full bg-[var(--violet)] px-5 py-3 text-white"
              >
                Résumé ↗
              </a>
                <a
                  href={`mailto:${LINKS.email}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="mono text-[var(--ink-muted)]"
                >
                  Email ↗
                </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Hero({ ready }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const fade = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);
  return (
    <section id="top" ref={ref} className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-[var(--bg)] px-6 pb-10 pt-28 text-[var(--ink)] md:px-10">
      {/* Edge-less atmospheric glow and contact shadow behind the robot so teal wireframe stays crisp on cream */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-12%] top-[12%] z-0 h-[520px] w-[90vw] rounded-full blur-3xl md:right-[-6%] md:top-[8%] md:h-[78%] md:w-[64%]"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(75, 46, 131, 0.24) 0%, rgba(185, 167, 245, 0.34) 36%, rgba(247, 168, 208, 0.18) 54%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[22%] left-1/2 z-0 h-16 w-[62vw] -translate-x-1/2 rounded-full blur-2xl md:bottom-[20%] md:left-auto md:right-[10%] md:w-[34%] md:translate-x-0"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(42, 27, 77, 0.22) 0%, transparent 70%)',
        }}
      />

      <div className="relative flex flex-1 flex-col justify-between gap-8 md:justify-center">
        <motion.div style={prefersReduced ? undefined : { y, opacity: fade }} className="pointer-events-none relative z-10 max-w-3xl">
          <p className="mono mb-6 flex items-center gap-2 text-[var(--violet)]">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
              <path d="M3.5 3v6.5h9M9.5 6.5l3 3-3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Open for summer internships 2027
          </p>
          <h1 className="text-[17vw] sm:text-[14vw] lg:text-[9.6vw] font-bold leading-[0.86] tracking-tighter uppercase text-[var(--ink)]">
            <Words text="Abhinav" ready={ready} /><br />
            <span className="serif normal-case text-[var(--violet)]"><Words text="Sharma" delay={0.14} ready={ready} /></span>
          </h1>
          <p className="mt-7 max-w-md text-lg text-[var(--ink-muted)]">
            Full Stack developer at VIT Vellore. I build interfaces that feel finished, then wire up the backend to make them real. Co-Secretary at IEEE PELS, VIT Vellore.
          </p>
        </motion.div>

        {/* 3D piece: untouched, sits directly on transparent canvas, larger and centered below on mobile */}
        <div className="relative z-[5] mx-auto h-[340px] w-[90vw] sm:h-[400px] md:pointer-events-auto md:absolute md:inset-y-0 md:right-[-4%] md:mx-0 md:h-full md:w-[66%] md:scale-[1.12]">
          <HeroScene />
        </div>
      </div>

      <div className="relative z-10 mt-10 grid grid-cols-2 gap-6 border-t border-[var(--line)] pt-6 md:grid-cols-4">
        {INFO.map(([k, a, b]) => (
          <div key={k}>
            <p className="mono text-[var(--violet)]">{k}</p>
            <p className="mt-2 font-medium text-[var(--ink)]">{a}</p>
            <p className="text-sm text-[var(--ink-muted)]">{b}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function MarqueeGlyph({ index }) {
  const kind = index % 5;
  if (kind === 0) {
    // Code brackets </>
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" className="marquee-glyph-bob h-7 w-7 md:h-8 md:w-8 shrink-0" fill="none">
        <path d="M9.5 8.5L4 14l5.5 5.5M18.5 8.5L24 14l-5.5 5.5" stroke="#1E1630" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M16 6.5L12 21.5" stroke="#6644EB" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 1) {
    // Cursor arrow
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" className="marquee-glyph-sway h-7 w-7 md:h-8 md:w-8 shrink-0" fill="none">
        <path d="M6.5 4.5l15 9.2-6.8 1.9-3.1 6.6-5.1-17.7z" fill="#3DDBC2" stroke="#1E1630" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 2) {
    // Orbit / atom
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" className="marquee-glyph-spin h-7 w-7 md:h-8 md:w-8 shrink-0" fill="none">
        <ellipse cx="14" cy="14" rx="10.5" ry="4.4" transform="rotate(32 14 14)" stroke="#6644EB" strokeWidth="1.9" />
        <ellipse cx="14" cy="14" rx="10.5" ry="4.4" transform="rotate(-32 14 14)" stroke="#1E1630" strokeWidth="1.9" />
        <circle cx="14" cy="14" r="2.6" fill="#3DDBC2" stroke="#1E1630" strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === 3) {
    // Git branch
    return (
      <svg aria-hidden="true" viewBox="0 0 28 28" className="marquee-glyph-spin-slow h-7 w-7 md:h-8 md:w-8 shrink-0" fill="none">
        <path d="M8.5 8v12M8.5 18c0-4 11-3 11-8" stroke="#1E1630" strokeWidth="2" strokeLinecap="round" />
        <circle cx="8.5" cy="7" r="2.5" fill="#F7A8D0" stroke="#1E1630" strokeWidth="1.8" />
        <circle cx="8.5" cy="21" r="2.5" fill="#B9A7F5" stroke="#1E1630" strokeWidth="1.8" />
        <circle cx="19.5" cy="8.5" r="2.5" fill="#3DDBC2" stroke="#6644EB" strokeWidth="1.8" />
      </svg>
    );
  }
  // Tiny face echoing the 3D robot's head
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className="marquee-glyph-bob h-7 w-7 md:h-8 md:w-8 shrink-0" fill="none">
      <line x1="14" y1="3.5" x2="14" y2="7" stroke="#6644EB" strokeWidth="2" strokeLinecap="round" />
      <circle cx="14" cy="3" r="1.6" fill="#3DDBC2" stroke="#1E1630" strokeWidth="1.2" />
      <rect x="4.5" y="7.5" width="19" height="15" rx="5.5" fill="#2A1B4D" stroke="#1E1630" strokeWidth="1.8" />
      <rect x="8" y="12" width="12" height="6" rx="3" fill="#1E1630" stroke="#6644EB" strokeWidth="1.2" />
      <circle cx="11.5" cy="15" r="1.5" fill="#3DDBC2" />
      <circle cx="16.5" cy="15" r="1.5" fill="#3DDBC2" />
    </svg>
  );
}

function Marquee() {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const v = useSpring(useVelocity(scrollY), { stiffness: 80, damping: 30 });
  const skew = useTransform(v, [-2500, 2500], [-9, 9]);
  const row = [...SKILLS, ...SKILLS];
  return (
    <motion.div
      style={{
        ...(prefersReduced ? {} : { skewX: skew }),
        background: 'linear-gradient(90deg, var(--lavender) 0%, var(--pink) 50%, var(--lavender) 100%)',
      }}
      className="marquee-wrap border-y border-[var(--line)] py-4 text-[var(--ink)] overflow-hidden"
    >
      <div className="marquee-track flex w-max gap-10 whitespace-nowrap text-3xl md:text-5xl font-bold uppercase tracking-tight" style={{ animation: prefersReduced ? 'none' : 'marquee 30s linear infinite' }}>
        {row.map((s, i) => (
          <span key={i} className="flex items-center gap-10">
            {s}
            <MarqueeGlyph index={i} />
          </span>
        ))}
      </div>
    </motion.div>
  );
}

function About() {
  return (
    <section id="about" className="bg-[var(--bg)] text-[var(--ink)] px-6 pt-32 pb-20 md:px-10">
      <p className="mono mb-10 text-[var(--violet)]">( About )</p>
      <ScrollParagraph text="I'm a third-year CS student who likes the part of software people actually touch. I care about clear structure, good motion and things that don't break at 2 a.m. during a hackathon, because I've had to fix those live." />
    </section>
  );
}

function Work() {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(0);
  return (
    <section id="work" className="bg-[var(--bg)] text-[var(--ink)] px-6 pt-28 pb-32 md:px-10">
      <h2 className="text-6xl md:text-9xl font-bold tracking-tighter uppercase text-[var(--ink)]"><Words text="Experience" /></h2>
      <div className="mt-12 border-t border-[var(--line)]">
        {WORK.map((w, i) => (
          <motion.div
            key={w.org}
            onHoverStart={() => setOpen(i)}
            onClick={() => setOpen(i)}
            data-cursor="View"
            className="relative border-b border-[var(--line)] py-8 overflow-hidden"
          >
            <motion.div
              animate={{ y: open === i ? '0%' : '101%' }}
              transition={prefersReduced ? { duration: 0.01 } : { duration: 0.45, ease: [0.7, 0, 0.2, 1] }}
              style={{ background: 'linear-gradient(135deg, var(--stage) 0%, var(--stage-end) 100%)' }}
              className="absolute inset-0"
            />
            <div className={`relative flex flex-col gap-3 transition-colors duration-300 md:flex-row md:items-center md:justify-between ${open === i ? 'text-[var(--bg)]' : 'text-[var(--ink)]'}`}>
              <div>
                <h3 className="text-3xl md:text-5xl font-medium tracking-tight">{w.role}</h3>
                <p className={`serif text-xl transition-colors duration-300 ${open === i ? 'text-[var(--pink)]' : 'text-[var(--violet)]'}`}>{w.org}</p>
              </div>
              <p className={`max-w-md text-sm ${open === i ? 'text-[var(--bg)]/85' : 'text-[var(--ink-muted)]'}`}>{w.text}</p>
              <span className="mono">{w.when}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Card({ p, progress }) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(0, { stiffness: 260, damping: 24 });
  const ry = useSpring(0, { stiffness: 260, damping: 24 });
  const glare = useTransform([mx, my], ([a, b]) => `radial-gradient(440px circle at ${a}px ${b}px, rgba(255,255,255,0.58), rgba(185,167,245,0.22) 45%, transparent 72%)`);
  const textX = useTransform(progress, [0, 1], [12, -12]);
  const previewX = useTransform(progress, [0, 1], [-16, 16]);
  const domain = p.live.replace(/^https?:\/\//, '');

  const handleMove = (e) => {
    if (prefersReduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    mx.set(px);
    my.set(py);
    rx.set(((py / r.height) - 0.5) * -10);
    ry.set(((px / r.width) - 0.5) * 12);
  };

  const handleLeave = () => {
    setHovered(false);
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      style={prefersReduced ? undefined : { perspective: 1100, rotateX: rx, rotateY: ry }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      data-cursor="Open"
      className="card-grad-border group relative w-[86vw] shrink-0 rounded-[28px] p-[1.5px] shadow-[0_24px_60px_rgba(20,10,45,0.34)] md:w-[68vw] lg:w-[62vw] max-w-[860px]"
    >
      <article
        style={{ backgroundColor: p.tint.card }}
        className="relative grid h-full max-h-[72vh] grid-cols-1 gap-5 overflow-hidden rounded-[26.5px] p-5 text-[var(--ink)] sm:p-7 md:h-[62vh] md:min-h-[450px] md:grid-cols-12 md:items-center md:gap-7 md:p-9"
      >
        {/* Cursor glare */}
        {!prefersReduced && (
          <motion.div
            style={{ background: glare }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-0 z-20"
          />
        )}

        {/* Oversized outlined number */}
        <span aria-hidden="true" className="outlined-num pointer-events-none absolute right-6 top-2 z-0 select-none font-bold text-[5.5rem] leading-none tracking-tighter md:text-[7.5rem]">
          {p.n}
        </span>

        {/* Text column */}
        <motion.div style={prefersReduced ? undefined : { x: textX }} className="relative z-10 flex flex-col justify-between md:col-span-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="mono font-medium text-[var(--violet)]">{p.n}</span>
              <span className="h-px w-8 bg-[var(--ink)]/20" />
              <span className="mono text-[var(--ink-muted)]">{domain}</span>
            </div>
            <h3 className="mt-2.5 text-2xl font-bold tracking-tighter text-[var(--ink)] sm:text-3xl md:text-4xl">{p.title}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-muted)] md:text-[15px]">{p.line}</p>
            <ul className="mt-3.5 hidden space-y-1 text-xs text-[var(--ink-muted)] sm:block md:text-sm">
              {p.pts.map((t) => <li key={t}>— {t}</li>)}
            </ul>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap gap-1.5">
              {p.stack.map((s, idx) => (
                <motion.span
                  key={s}
                  animate={prefersReduced ? undefined : { y: hovered ? -2 : 0 }}
                  transition={prefersReduced ? undefined : { duration: 0.25, delay: hovered ? idx * 0.04 : 0 }}
                  style={{ backgroundColor: p.tint.pill, borderColor: p.tint.border }}
                  className="mono rounded-full border px-3 py-1 text-[var(--ink)]"
                >
                  {s}
                </motion.span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <a
                href={p.live}
                target="_blank"
                rel="noopener noreferrer"
                className="mono rounded-full bg-[var(--violet)] px-4 py-2 text-white transition-colors hover:bg-[var(--stage)]"
              >
                Live ↗
              </a>
              <a
                href={p.github}
                target="_blank"
                rel="noopener noreferrer"
                className="mono rounded-full border border-[var(--line)] bg-white/75 px-4 py-2 text-[var(--ink)] transition-colors hover:border-[var(--violet)] hover:text-[var(--violet)]"
              >
                GitHub ↗
              </a>
            </div>
          </div>
        </motion.div>

        {/* Browser-window device preview */}
        <motion.div
          style={prefersReduced ? undefined : { x: previewX }}
          className="relative z-10 md:col-span-6"
        >
          <div className="overflow-hidden rounded-2xl border border-[var(--ink)]/12 bg-white shadow-[0_14px_34px_rgba(30,22,48,0.12)] transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
            <div className="flex items-center justify-between border-b border-[var(--ink)]/10 bg-[var(--bg)] px-3.5 py-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F7A8D0]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#B9A7F5]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#3DDBC2]" />
              </div>
              <span className="mono max-w-[68%] truncate rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] text-[var(--ink-muted)]">
                {p.title}
              </span>
              <span className="w-6" aria-hidden="true" />
            </div>
            <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--stage)]/10">
              <img
                src={p.img}
                alt={`${p.title} preview`}
                loading="lazy"
                className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </div>
        </motion.div>
      </article>
    </motion.div>
  );
}

function SnakeProjectCard({ indexNum, progress }) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(0, { stiffness: 260, damping: 24 });
  const ry = useSpring(0, { stiffness: 260, damping: 24 });
  const glare = useTransform([mx, my], ([a, b]) => `radial-gradient(440px circle at ${a}px ${b}px, rgba(255,255,255,0.58), rgba(185,167,245,0.22) 45%, transparent 72%)`);
  const textX = useTransform(progress, [0, 1], [12, -12]);
  const previewX = useTransform(progress, [0, 1], [-16, 16]);
  const numStr = String(indexNum).padStart(2, '0');

  const handleMove = (e) => {
    if (prefersReduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    mx.set(px);
    my.set(py);
    rx.set(((py / r.height) - 0.5) * -8);
    ry.set(((px / r.width) - 0.5) * 10);
  };

  const handleLeave = () => {
    setHovered(false);
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      style={prefersReduced ? undefined : { perspective: 1100, rotateX: rx, rotateY: ry }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      data-cursor="Play"
      className="card-grad-border group relative w-[86vw] shrink-0 rounded-[28px] p-[1.5px] shadow-[0_24px_60px_rgba(20,10,45,0.34)] md:w-[68vw] lg:w-[62vw] max-w-[860px]"
    >
      <article
        style={{ backgroundColor: '#F4F0FD' }}
        className="relative grid h-auto max-h-[78vh] grid-cols-1 gap-3 overflow-hidden rounded-[26.5px] p-3 text-[var(--ink)] sm:p-3.5 md:h-[64vh] md:max-h-[560px] md:min-h-[400px] md:grid-cols-12 md:items-center md:gap-4 md:p-3.5"
      >
        {!prefersReduced && (
          <motion.div
            style={{ background: glare }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-0 z-20"
          />
        )}

        {/* Outlined 07 positioned behind left column */}
        <span aria-hidden="true" className="outlined-num pointer-events-none absolute left-4 top-2 z-0 select-none font-bold text-[4.2rem] leading-none tracking-tighter opacity-40 md:left-5 md:top-3 md:text-[5.5rem]">
          {numStr}
        </span>

        {/* Compact left text column */}
        <motion.div style={prefersReduced ? undefined : { x: textX }} className="relative z-10 flex flex-col justify-between gap-3 px-2 py-1 md:col-span-4 md:h-full md:py-3">
          <div>
            <span className="mono inline-flex items-center gap-2 rounded-full border border-[var(--violet)]/25 bg-[#E6DDFD] px-3 py-1 text-[var(--violet)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--teal)]" aria-hidden="true" />
              Project {numStr} - building...
            </span>
          </div>

          <div>
            <h3 className="text-xl font-bold tracking-tighter text-[var(--ink)] sm:text-2xl md:text-3xl">
              Next up in the lab
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
              The next one is still compiling. Fix a few bugs while you wait.
            </p>
          </div>

          <div>
            <div className="mono mb-1.5 flex items-center justify-between text-[10px] text-[var(--ink-muted)]">
              <span>Compile queue</span>
              <span>Almost there</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ink)]/10">
              <motion.div
                initial={false}
                animate={prefersReduced ? { width: '78%' } : { width: ['64%', '88%', '72%', '84%'] }}
                transition={prefersReduced ? { duration: 0.01 } : { duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
                style={{ background: 'linear-gradient(90deg, var(--violet), var(--pink), var(--teal))' }}
                className="h-full rounded-full"
              />
            </div>
          </div>
        </motion.div>

        {/* Dominant right column for Snake board */}
        <motion.div style={prefersReduced ? undefined : { x: previewX }} className="relative z-10 flex h-full items-center justify-center md:col-span-8">
          <Suspense
            fallback={
              <div className="h-[240px] w-full rounded-2xl border border-[var(--line)] bg-white/75 md:h-full" />
            }
          >
            <SnakeCard email={LINKS.email} />
          </Suspense>
        </motion.div>
      </article>
    </motion.div>
  );
}

function Projects({ lenisRef }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null), track = useRef(null);
  const [dist, setDist] = useState(1800);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const m = () => setDist(Math.max(0, track.current.scrollWidth - window.innerWidth + 80));
    m();
    const ro = new ResizeObserver(m);
    if (track.current) ro.observe(track.current);
    window.addEventListener('resize', m);
    return () => { ro.disconnect(); window.removeEventListener('resize', m); };
  }, []);

  const { scrollYProgress } = useScroll({ target: ref });
  const x = useTransform(scrollYProgress, [0, 1], [0, -dist]);
  const bgWordX = useTransform(scrollYProgress, [0, 1], ['4%', '-32%']);

  const snakeNum = PROJECTS.length + 1;
  const totalCards = snakeNum;
  const indicators = [...PROJECTS.map((p) => ({ n: p.n, title: p.title })), { n: String(snakeNum).padStart(2, '0'), title: 'Building (Snake)' }];

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (totalCards <= 1) return;
    setActiveIdx(Math.min(totalCards - 1, Math.max(0, Math.round(v * (totalCards - 1)))));
  });

  const jumpToCard = (idx) => {
    if (!ref.current) return;
    const top = ref.current.getBoundingClientRect().top + window.scrollY;
    const fraction = totalCards > 1 ? idx / (totalCards - 1) : 0;
    const targetY = top + fraction * dist;
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(targetY, { immediate: !!prefersReduced });
    } else {
      window.scrollTo({ top: targetY, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <section
      id="projects"
      ref={ref}
      style={{
        height: `calc(100vh + ${dist}px)`,
        background: 'linear-gradient(155deg, var(--stage) 0%, var(--stage-end) 100%)',
      }}
      className="relative rounded-[2.5rem] text-[var(--bg)]"
    >
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-20">
        {/* Blurred pastel blobs and drifting outlined project names behind rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--lavender), transparent 70%)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 right-[-6rem] h-80 w-80 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--pink), transparent 70%)' }}
        />
        <motion.div
          aria-hidden="true"
          style={prefersReduced ? undefined : { x: bgWordX }}
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none whitespace-nowrap text-[13vw] font-bold uppercase tracking-tighter opacity-80"
        >
          {PROJECTS.map((p) => (
            <span key={p.n} className="outlined-stage-word mr-16">{p.title}</span>
          ))}
        </motion.div>

        <div className="relative z-10 flex flex-col gap-3 px-6 md:flex-row md:items-end md:justify-between md:px-10">
          <div>
            <h2 className="text-5xl md:text-8xl font-bold tracking-tighter uppercase text-[var(--bg)]">
              <Words text="Selected" /> <span className="serif normal-case text-[var(--pink)]"><Words text="work" delay={0.1} /></span>
            </h2>
            {/* Segmented clickable progress indicator */}
            <div className="mt-3 flex flex-wrap items-center gap-2" role="tablist" aria-label="Jump to project">
              <span className="mono mr-1 text-[var(--lavender)]">01 – 0{totalCards}</span>
              {indicators.map((item, idx) => {
                const isCur = activeIdx === idx;
                return (
                  <button
                    key={item.n}
                    type="button"
                    onClick={() => jumpToCard(idx)}
                    aria-label={`Jump to project ${item.n}: ${item.title}`}
                    aria-selected={isCur}
                    className={`h-2 rounded-full transition-all ${isCur ? 'w-8 bg-[var(--pink)]' : 'w-3 bg-white/25 hover:bg-white/50'}`}
                  />
                );
              })}
            </div>
          </div>
          <span className="mono hidden text-[var(--lavender)] md:block">{totalCards} cards · keep scrolling →</span>
        </div>

        <motion.div ref={track} style={{ x }} className="relative z-10 mt-6 flex items-center gap-6 px-6 md:mt-8 md:px-10">
          {PROJECTS.map((p) => <Card key={p.n} p={p} progress={scrollYProgress} />)}
          <SnakeProjectCard indexNum={snakeNum} progress={scrollYProgress} />
        </motion.div>
      </div>
    </section>
  );
}

function Skills() {
  return (
    <section id="skills" className="relative overflow-hidden border-t border-[var(--line)] bg-[var(--bg)] px-6 pt-28 pb-28 text-[var(--ink)] md:px-10">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <p className="mono font-medium text-[var(--violet)]">( Toolkit )</p>
        <p className="mono text-[var(--ink-muted)]">{SKILLS.length} interactive tools · sweep to push · grab to throw</p>
      </div>
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <h2 className="text-5xl font-bold tracking-tighter text-[var(--ink)] md:text-8xl">
          <Words text="Tools I" />{' '}
          <span className="serif font-normal italic text-[var(--violet)]">
            <Words text="reach for" delay={0.08} />
          </span>
        </h2>
      </div>
      <SkillsPit skills={SKILLS} />
    </section>
  );
}

const SOCIALS = [
  {
    key: 'linkedin',
    label: 'LinkedIn',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    ),
  },
  {
    key: 'github',
    label: 'GitHub',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor">
        <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.604-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.167 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
      </svg>
    ),
  },
  {
    key: 'leetcode',
    label: 'LeetCode',
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor">
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
      </svg>
    ),
  },
];

function Contact() {
  return (
    <section
      id="contact"
      style={{ background: 'linear-gradient(135deg, var(--lavender) 0%, var(--pink) 100%)' }}
      className="relative overflow-hidden rounded-t-[2.5rem] px-6 pb-8 pt-28 text-[var(--ink)] md:px-10"
    >
      <p className="mono mb-6 text-[var(--ink)]">( Contact )</p>
      <h2 className="text-[16vw] font-bold leading-[0.85] tracking-tighter uppercase text-[var(--ink)]">
        <Words text="Let’s" /> <span className="serif normal-case text-[var(--stage)]"><Words text="talk." delay={0.15} /></span>
      </h2>
      <div className="mt-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <Magnetic className="max-w-full">
          <a
            href={`mailto:${LINKS.email}`}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="Email"
            className="inline-block max-w-full break-all rounded-full bg-[var(--stage)] px-6 py-3.5 text-sm text-[var(--bg)] transition-colors hover:bg-[var(--violet)] sm:break-normal sm:px-7 sm:py-4 sm:text-base md:text-lg"
          >
            {LINKS.email}
          </a>
        </Magnetic>
        <div className="flex flex-wrap items-center gap-3">
          {SOCIALS.map(({ key, label, icon }) => (
            <a
              key={key}
              href={LINKS[key]}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="Open"
              className="mono inline-flex items-center gap-2 rounded-full border border-[var(--ink)]/20 bg-white/45 px-4 py-2.5 text-[var(--ink)] backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[var(--stage)] hover:bg-[var(--stage)] hover:text-[var(--bg)]"
            >
              {icon}
              <span>{label}</span>
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>
      <div className="mt-20 grid gap-6 border-t border-[var(--ink)]/20 pt-6 text-sm md:grid-cols-3">
        <p><span className="mono block opacity-75">Currently</span>Co-Secretary, IEEE PELS · 3rd-year B.Tech CSE, VIT Vellore</p>
        <p><span className="mono block opacity-75">Looking for</span>Summer internships 2027 in frontend and full-stack roles</p>
        <p><span className="mono block opacity-75">Elsewhere</span>Vellore, Tamil Nadu, India</p>
      </div>
      <p className="mono mt-16 opacity-75">© 2026 Abhinav Sharma · Vellore, IN</p>
    </section>
  );
}

export default function App() {
  const [loading, setLoading] = useState(() => !preloaderPlayed);
  const [heroReady, setHeroReady] = useState(() => preloaderPlayed);
  const lenisRef = useRef(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const l = new Lenis({ lerp: prefersReduced ? 1 : 0.09, smoothWheel: !prefersReduced });
    lenisRef.current = l;
    if (!preloaderPlayed) l.stop();
    let id; const raf = (t) => { l.raf(t); id = requestAnimationFrame(raf); }; id = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(id); l.destroy(); lenisRef.current = null; };
  }, [prefersReduced]);

  useEffect(() => {
    const l = lenisRef.current;
    if (!l) return;
    if (loading) l.stop();
    else l.start();
  }, [loading]);

  const handleHeroReady = useCallback(() => {
    setHeroReady(true);
  }, []);

  const finishPreloader = useCallback(() => {
    preloaderPlayed = true;
    setHeroReady(true);
    setLoading(false);
    lenisRef.current?.start();
  }, []);

  return (
    <>
      <AnimatePresence>
        {loading && (
          <Preloader
            key="site-preloader"
            onHeroReady={handleHeroReady}
            onDone={finishPreloader}
          />
        )}
      </AnimatePresence>
      <Cursor /><Nav lenisRef={lenisRef} />
      <main><Hero ready={heroReady} /><Marquee /><About /><Work /><Projects lenisRef={lenisRef} /><Skills /><Contact /></main>
    </>
  );
}
