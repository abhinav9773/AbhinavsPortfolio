import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

/* ---------- FACTS (single source of truth) ---------- */
const PS = {
  leetcode: { handle: '', url: 'https://leetcode.com/u/abhinavsharma17/', solved: 480, plus: true, easy: null, medium: null, hard: null },
  codeforces: { handle: '', url: 'https://codeforces.com/profile/abhinavsharma9773', solved: 80, plus: true, rating: 960, ratingPlus: true, contests: null, live: false },
  topics: [], // optional list of strings; hide the topics row if empty
};

const COLS = 30;
const ROWS = 16;
const WAVE_DURATION_MS = 1600;
const CF_CACHE_TTL_MS = 60 * 60 * 1000;

function formatStat(value, plus) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null;
  return `${value}${plus ? '+' : ''}`;
}

function hasActiveProfile(cfg) {
  return Boolean(cfg.url && cfg.url.trim() && cfg.url.trim() !== '#');
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

const RGB_VIOLET = hexToRgb('#7B5CFA');
const RGB_LAVENDER = hexToRgb('#B9A7F5');
const RGB_PINK = hexToRgb('#F7A8D0');
const RGB_MINT = hexToRgb('#3DDBC2');
const RGB_WHITE = [255, 255, 255];
const RGB_DIM = [185, 167, 245];

function Counter({ to, suffix = '', className = '' }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' });
  const [val, setVal] = useState(() => (prefersReduced ? to : 0));

  useEffect(() => {
    if (prefersReduced || !inView) return undefined;

    let rafId = 0;
    const duration = 1050;
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * to));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [to, inView, prefersReduced]);

  return (
    <span ref={ref} className={className}>
      {prefersReduced ? to : val}
      {suffix}
    </span>
  );
}

function PanelShell({ children, delay = 0, className = '' }) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(0, { stiffness: 250, damping: 24 });
  const ry = useSpring(0, { stiffness: 250, damping: 24 });
  const glare = useTransform(
    [mx, my],
    ([a, b]) =>
      `radial-gradient(420px circle at ${a}px ${b}px, rgba(246,241,251,0.16), rgba(185,167,245,0.08) 45%, transparent 72%)`
  );

  const handleMove = (e) => {
    if (prefersReduced || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    mx.set(px);
    my.set(py);
    // Max 4-degree tilt on hover
    rx.set(((py / r.height) - 0.5) * -8);
    ry.set(((px / r.width) - 0.5) * 8);
  };

  const handleLeave = () => {
    setHovered(false);
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      variants={{
        hidden: prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 },
        show: {
          opacity: 1,
          y: 0,
          transition: prefersReduced ? { duration: 0.01 } : { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      style={prefersReduced ? undefined : { perspective: 1100, rotateX: rx, rotateY: ry }}
      onPointerEnter={(e) => {
        if (!prefersReduced && e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`card-grad-border relative rounded-[24px] p-[1px] shadow-[0_24px_60px_rgba(12,6,28,0.34)] sm:rounded-[28px] ${className}`}
    >
      <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[23px] bg-[#261846]/95 p-5 text-[var(--bg)] backdrop-blur-md sm:rounded-[27px] sm:p-7">
        {/* Soft inner tinted glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--lavender), transparent 70%)' }}
        />
        {!prefersReduced && (
          <motion.div
            style={{ background: glare }}
            animate={{ opacity: hovered ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-0 z-10"
          />
        )}
        <div className="relative z-20 flex h-full flex-col justify-between gap-5">{children}</div>
      </div>
    </motion.div>
  );
}

function LeetCodeGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className="h-6 w-6 shrink-0" fill="none">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="rgba(185,167,245,0.14)" stroke="rgba(185,167,245,0.4)" strokeWidth="1.3" />
      <path d="M11 9.5L6.8 14L11 18.5" stroke="#B9A7F5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 11H21.2" stroke="#F7A8D0" strokeWidth="2" strokeLinecap="round" />
      <path d="M13 14.5H20" stroke="#7B5CFA" strokeWidth="2" strokeLinecap="round" />
      <path d="M14.5 18H18.5" stroke="#3DDBC2" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CodeforcesGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className="h-6 w-6 shrink-0" fill="none">
      <rect x="2" y="2" width="24" height="24" rx="7" fill="rgba(247,168,208,0.14)" stroke="rgba(247,168,208,0.4)" strokeWidth="1.3" />
      <rect x="6.5" y="13.5" width="3.8" height="7.5" rx="1.9" fill="#B9A7F5" />
      <rect x="12.1" y="7" width="3.8" height="14" rx="1.9" fill="#F7A8D0" />
      <rect x="17.7" y="10.5" width="3.8" height="10.5" rx="1.9" fill="#3DDBC2" />
    </svg>
  );
}

function LeetCodeDotField({ solved, easy, medium, hard }) {
  const prefersReduced = useReducedMotion();
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  const hasBreakdown =
    typeof easy === 'number' && typeof medium === 'number' && typeof hard === 'number';
  const totalDots = Math.min(COLS * ROWS, Math.max(0, solved || 480));

  const dotBaseColors = useMemo(() => {
    const out = new Array(totalDots);
    for (let i = 0; i < totalDots; i++) {
      if (hasBreakdown) {
        if (i < easy) out[i] = RGB_MINT;
        else if (i < easy + medium) out[i] = RGB_VIOLET;
        else out[i] = RGB_PINK;
      } else {
        const t = totalDots > 1 ? i / (totalDots - 1) : 0;
        out[i] = t < 0.5 ? lerpRgb(RGB_VIOLET, RGB_LAVENDER, t * 2) : lerpRgb(RGB_LAVENDER, RGB_PINK, (t - 0.5) * 2);
      }
    }
    return out;
  }, [totalDots, hasBreakdown, easy, medium]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = wrap.clientWidth || 300;
    let height = wrap.clientHeight || 176;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scales = new Float32Array(totalDots).fill(1);
    const pointer = { active: false, x: -999, y: -999 };
    const ripple = { active: false, x: 0, y: 0, start: 0 };

    let inView = false;
    let waveStarted = false;
    let waveStart = 0;
    let waveDone = Boolean(prefersReduced);
    let rafId = 0;

    const getLayout = () => {
      const padX = Math.max(6, Math.round(width * 0.025));
      const padY = Math.max(8, Math.round(height * 0.06));
      const stepX = (width - padX * 2) / (COLS - 1);
      const stepY = (height - padY * 2) / (ROWS - 1);
      const pitch = Math.min(stepX, stepY);
      const baseR = Math.max(2.1, Math.min(4.8, pitch * 0.3));
      return { padX, padY, stepX, stepY, pitch, baseR };
    };

    const draw = (now) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const { padX, padY, stepX, stepY, pitch, baseR } = getLayout();
      const waveElapsed = waveDone ? WAVE_DURATION_MS : Math.max(0, now - waveStart);
      if (!waveDone && waveStarted && waveElapsed >= WAVE_DURATION_MS) {
        waveDone = true;
      }

      const hoverRadius = Math.max(28, pitch * 3.5);
      const rippleElapsed = ripple.active ? now - ripple.start : 0;
      if (ripple.active && rippleElapsed > 650) {
        ripple.active = false;
      }

      let needsMoreFrames = !waveDone || pointer.active || ripple.active;
      let nearestIdx = -1;
      let nearestDist = Infinity;

      for (let i = 0; i < totalDots; i++) {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const cx = padX + col * stepX;
        const cy = padY + row * stepY;

        // Diagonal wave entrance from top-left (~1.6s total)
        let litT = 1;
        if (!waveDone) {
          const delay = ((col / (COLS - 1)) * 0.56 + (row / (ROWS - 1)) * 0.44) * 950;
          litT = Math.max(0, Math.min(1, (waveElapsed - delay) / 650));
          litT = 1 - Math.pow(1 - litT, 2.2);
        }

        let targetScale = 1;
        let boost = 0;

        if (!prefersReduced && pointer.active) {
          const d = Math.hypot(cx - pointer.x, cy - pointer.y);
          if (d < hoverRadius) {
            const f = 1 - d / hoverRadius;
            const easedF = f * f * (3 - 2 * f);
            targetScale = 1 + easedF * 0.8; // up to ~1.8x
            boost = easedF * 0.62;
            if (d < nearestDist) {
              nearestDist = d;
              nearestIdx = i;
            }
          }
        }

        if (!prefersReduced && ripple.active) {
          const d = Math.hypot(cx - ripple.x, cy - ripple.y);
          const ringR = (rippleElapsed / 650) * Math.max(width, height) * 0.72;
          const band = Math.max(0, 1 - Math.abs(d - ringR) / (pitch * 2.8));
          if (band > 0) {
            const fade = 1 - rippleElapsed / 650;
            targetScale = Math.max(targetScale, 1 + band * fade * 0.75);
            boost = Math.max(boost, band * fade * 0.75);
          }
        }

        if (prefersReduced) {
          scales[i] = 1;
        } else {
          scales[i] += (targetScale - scales[i]) * 0.24;
          if (Math.abs(scales[i] - 1) > 0.012) needsMoreFrames = true;
        }

        const r = baseR * (0.72 + 0.28 * litT) * scales[i];
        const rgb = dotBaseColors[i];
        const litColor = boost > 0.01 ? lerpRgb(rgb, RGB_WHITE, boost) : rgb;
        const finalRgb = litT < 0.999 ? lerpRgb(RGB_DIM, litColor, litT) : litColor;
        const alpha = 0.18 + 0.82 * litT;

        ctx.fillStyle = `rgba(${finalRgb[0]}, ${finalRgb[1]}, ${finalRgb[2]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced && pointer.active && nearestIdx >= 0 && nearestDist < pitch * 1.45) {
        const clampedX = Math.max(46, Math.min(width - 46, pointer.x));
        const clampedY = Math.max(26, pointer.y - 16);
        setTooltip((prev) =>
          prev && prev.num === nearestIdx + 1 && Math.abs(prev.x - clampedX) < 1 && Math.abs(prev.y - clampedY) < 1
            ? prev
            : { num: nearestIdx + 1, x: clampedX, y: clampedY }
        );
      } else {
        setTooltip((prev) => (prev ? null : prev));
      }

      return needsMoreFrames;
    };

    const tick = (now) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const keepGoing = draw(now);
      if (keepGoing && !prefersReduced) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!inView) return;
      if (prefersReduced) {
        draw(performance.now());
        return;
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const syncSize = () => {
      width = wrap.clientWidth || 300;
      height = wrap.clientHeight || 176;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw(performance.now());
    };
    syncSize();

    const onPointerMove = (e) => {
      if (prefersReduced || e.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      pointer.active = true;
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      ensureLoop();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.x = -999;
      pointer.y = -999;
      setTooltip(null);
      ensureLoop();
    };

    const onTouchStart = (e) => {
      if (prefersReduced) return;
      const t = e.touches[0];
      if (!t) return;
      const rect = canvas.getBoundingClientRect();
      ripple.active = true;
      ripple.x = t.clientX - rect.left;
      ripple.y = t.clientY - rect.top;
      ripple.start = performance.now();
      ensureLoop();
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });

    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          if (!waveStarted) {
            waveStarted = true;
            waveStart = performance.now();
          }
          ensureLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.12 }
    );
    io.observe(wrap);

    return () => {
      inView = false;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('touchstart', onTouchStart);
    };
  }, [totalDots, dotBaseColors, prefersReduced]);

  return (
    <div>
      <div
        ref={wrapRef}
        className="relative h-[168px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1B1134]/75 p-2 sm:h-[192px]"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ touchAction: 'pan-y' }}
          className="block h-full w-full"
        />
        {!prefersReduced && tooltip && (
          <div
            aria-hidden="true"
            style={{ left: tooltip.x, top: tooltip.y }}
            className="mono pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-full border border-[var(--lavender)]/35 bg-[#1E1630]/95 px-2.5 py-1 text-[10px] whitespace-nowrap text-[var(--bg)] shadow-md"
          >
            Problem {tooltip.num}
          </div>
        )}
      </div>

      {hasBreakdown && (
        <div className="mono mt-2.5 flex flex-wrap items-center gap-3 text-[10px] text-[var(--lavender)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--teal)]" aria-hidden="true" />
            Easy {easy}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#7B5CFA]" aria-hidden="true" />
            Medium {medium}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[var(--pink)]" aria-hidden="true" />
            Hard {hard}
          </span>
        </div>
      )}
    </div>
  );
}

function RatingSparkline({ history }) {
  const prefersReduced = useReducedMotion();
  const points = history.slice(-24);
  const minR = Math.min(...points.map((p) => p.newRating));
  const maxR = Math.max(...points.map((p) => p.newRating));
  const span = Math.max(80, maxR - minR);
  const pad = span * 0.16;
  const lo = minR - pad;
  const hi = maxR + pad;
  const W = 360;
  const H = 104;

  const coords = points.map((p, idx) => {
    const x = points.length > 1 ? (idx / (points.length - 1)) * (W - 16) + 8 : W / 2;
    const y = H - 14 - ((p.newRating - lo) / (hi - lo)) * (H - 28);
    return [x, y];
  });

  const linePath = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1][0].toFixed(1)},${H - 8} L${coords[0][0].toFixed(1)},${H - 8} Z`;
  const last = coords[coords.length - 1];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#1B1134]/75 px-4 py-3.5">
      <div className="mono mb-2 flex items-center justify-between text-[10px] text-[var(--lavender)]">
        <span>Contest rating progression</span>
        <span>{points.length} snapshots</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[88px] w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="cfArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F7A8D0" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#7B5CFA" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#cfArea)" />
        <motion.path
          d={linePath}
          fill="none"
          stroke="#F7A8D0"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={prefersReduced ? { duration: 0.01 } : { duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        />
        <circle cx={last[0]} cy={last[1]} r="4.5" fill="#3DDBC2" stroke="#1E1630" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function RatingScaleBar({ rating, ratingPlus }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' });
  const maxScale = 2000;
  const pct = Math.max(2, Math.min(98, (rating / maxScale) * 100));
  const ticks = [0, 500, 1000, 1500, 2000];

  return (
    <div ref={ref} className="rounded-2xl border border-white/10 bg-[#1B1134]/75 p-4 sm:p-5">
      <div className="mono mb-3 flex items-center justify-between text-[10px] text-[var(--lavender)]">
        <span>Current rating marker</span>
        <span className="text-[var(--pink)]">{formatStat(rating, ratingPlus)} / 2000 scale</span>
      </div>

      <div className="relative py-2">
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={prefersReduced ? { width: `${pct}%` } : { width: '0%' }}
            animate={prefersReduced || inView ? { width: `${pct}%` } : { width: '0%' }}
            transition={prefersReduced ? { duration: 0.01 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            style={{ background: 'linear-gradient(90deg, #7B5CFA, #B9A7F5, #F7A8D0)' }}
            className="h-full rounded-full"
          />
        </div>

        {/* Soft band ticks */}
        <div className="relative mt-2.5 flex items-center justify-between">
          {ticks.map((t) => (
            <div key={t} className="flex flex-col items-center gap-1">
              <span className="h-1.5 w-px bg-white/25" aria-hidden="true" />
              <span className="mono text-[9px] text-[var(--lavender)]/80">{t}</span>
            </div>
          ))}
        </div>

        {/* Marker pin */}
        <motion.div
          aria-hidden="true"
          initial={prefersReduced ? { left: `${pct}%`, opacity: 1 } : { left: '0%', opacity: 0 }}
          animate={prefersReduced || inView ? { left: `${pct}%`, opacity: 1 } : { left: '0%', opacity: 0 }}
          transition={prefersReduced ? { duration: 0.01 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-[5px] -translate-x-1/2"
        >
          <span className="block h-4 w-4 rounded-full border-2 border-[#1E1630] bg-[var(--teal)] shadow-[0_0_12px_rgba(61,219,194,0.6)]" />
        </motion.div>
      </div>
    </div>
  );
}

function ProfileAction({ label, config }) {
  if (hasActiveProfile(config)) {
    return (
      <a
        href={config.url}
        target="_blank"
        rel="noopener noreferrer"
        data-cursor="Open"
        className="mono inline-flex w-fit items-center gap-2 rounded-full border border-[var(--lavender)]/40 bg-white/10 px-4 py-2 text-[var(--bg)] transition-colors hover:border-[var(--pink)] hover:bg-[var(--pink)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]"
      >
        <span>{label}</span>
        <span aria-hidden="true">↗</span>
      </a>
    );
  }

  return (
    <span
      aria-disabled="true"
      className="mono inline-flex w-fit cursor-not-allowed items-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-4 py-2 text-[var(--lavender)]/85"
    >
      <span>{label}</span>
    </span>
  );
}

function WordReveal({ text, className = '', delay = 0 }) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' });
  if (prefersReduced) return <span ref={ref} className={className}>{text}</span>;
  return (
    <span ref={ref} className={className}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pr-[0.25em]">
          <motion.span
            className="inline-block"
            initial={{ y: '110%' }}
            animate={inView ? { y: 0 } : {}}
            transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1], delay: delay + i * 0.05 }}
          >
            {w}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export default function ProblemSolving() {
  const prefersReduced = useReducedMotion();
  const [cfData, setCfData] = useState(() => {
    const fallback = {
      rating: PS.codeforces.rating,
      contests: PS.codeforces.contests,
      history: null,
    };
    const handle = PS.codeforces.handle?.trim();
    if (!PS.codeforces.live || !handle || typeof window === 'undefined') return fallback;
    try {
      const raw = window.sessionStorage.getItem(`cf_profile_v1_${handle.toLowerCase()}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < CF_CACHE_TTL_MS && parsed.data) {
          return parsed.data;
        }
      }
    } catch {
      // Ignore storage failures cleanly
    }
    return fallback;
  });

  // Optional live Codeforces fetch (only when live: true and handle is non-empty)
  useEffect(() => {
    const handle = PS.codeforces.handle?.trim();
    if (!PS.codeforces.live || !handle) return undefined;

    const cacheKey = `cf_profile_v1_${handle.toLowerCase()}`;
    try {
      const raw = window.sessionStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - parsed.ts < CF_CACHE_TTL_MS && parsed.data) {
          return undefined;
        }
      }
    } catch {
      // Ignore storage failures cleanly
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    (async () => {
      try {
        const [infoRes, ratingRes] = await Promise.all([
          fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`, { signal: controller.signal }),
          fetch(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`, { signal: controller.signal }),
        ]);

        let nextRating = PS.codeforces.rating;
        let nextContests = PS.codeforces.contests;
        let nextHistory = null;

        if (infoRes.ok) {
          const infoJson = await infoRes.json();
          const user = infoJson?.status === 'OK' ? infoJson.result?.[0] : null;
          if (typeof user?.rating === 'number' && Number.isFinite(user.rating)) {
            nextRating = user.rating;
          }
        }

        if (ratingRes.ok) {
          const ratingJson = await ratingRes.json();
          const hist = ratingJson?.status === 'OK' && Array.isArray(ratingJson.result) ? ratingJson.result : null;
          if (hist && hist.length >= 2) {
            nextHistory = hist;
            nextContests = hist.length;
          }
        }

        const nextData = { rating: nextRating, contests: nextContests, history: nextHistory };
        setCfData(nextData);
        try {
          window.sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: nextData }));
        } catch {
          // Ignore storage quota errors
        }
      } catch {
        // Silent fallback to static facts
      } finally {
        clearTimeout(timer);
      }
    })();

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const lcSolvedText = formatStat(PS.leetcode.solved, PS.leetcode.plus);
  const cfRatingText = formatStat(cfData.rating, PS.codeforces.ratingPlus);
  const cfSolvedText = formatStat(PS.codeforces.solved, PS.codeforces.plus);
  const hasContests = typeof cfData.contests === 'number' && Number.isFinite(cfData.contests);
  const hasTopics = Array.isArray(PS.topics) && PS.topics.length > 0;

  return (
    <section
      id="solving"
      style={{ background: 'linear-gradient(155deg, var(--stage) 0%, var(--stage-end) 100%)' }}
      className="relative -mb-7 scroll-mt-24 overflow-hidden rounded-t-[1.75rem] px-5 pt-24 pb-28 text-[var(--bg)] sm:-mb-10 sm:rounded-t-[2.5rem] sm:px-6 sm:pt-32 sm:pb-36 md:px-10"
    >
      {/* Subtle pastel ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--lavender), transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-16 right-[-5rem] h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--pink), transparent 70%)' }}
      />

      <div className="relative z-10">
        <p className="mono mb-4 text-[var(--lavender)] sm:mb-5">( Problem Solving )</p>

        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="text-4xl font-bold tracking-tighter uppercase text-[var(--bg)] sm:text-5xl md:text-8xl">
            <WordReveal text="Problem" />{' '}
            <span className="serif normal-case text-[var(--pink)]">
              <WordReveal text="solving" delay={0.1} />
            </span>
          </h2>
        </div>

        {/* Two platform panels */}
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="mt-8 grid grid-cols-1 gap-5 sm:mt-12 md:grid-cols-2 md:gap-7"
        >
          {/* PANEL 1: LEETCODE */}
          <PanelShell delay={0}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <LeetCodeGlyph />
                <h3 className="text-lg font-bold tracking-tight text-[var(--bg)] sm:text-xl">LeetCode</h3>
              </div>
              {PS.leetcode.handle.trim() && (
                <span className="mono text-[11px] text-[var(--lavender)]">@{PS.leetcode.handle.trim()}</span>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <Counter
                to={PS.leetcode.solved}
                suffix={PS.leetcode.plus ? '+' : ''}
                className="text-5xl font-bold leading-none tracking-tighter text-[var(--bg)] sm:text-6xl"
              />
              <span className="mono text-[11px] text-[var(--lavender)]">problems solved</span>
            </div>

            <LeetCodeDotField
              solved={PS.leetcode.solved}
              easy={PS.leetcode.easy}
              medium={PS.leetcode.medium}
              hard={PS.leetcode.hard}
            />

            <div className="pt-1">
              <ProfileAction label="View profile" config={PS.leetcode} />
            </div>
          </PanelShell>

          {/* PANEL 2: CODEFORCES */}
          <PanelShell delay={0.1}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CodeforcesGlyph />
                <h3 className="text-lg font-bold tracking-tight text-[var(--bg)] sm:text-xl">Codeforces</h3>
              </div>
              {PS.codeforces.handle.trim() && (
                <span className="mono text-[11px] text-[var(--lavender)]">@{PS.codeforces.handle.trim()}</span>
              )}
            </div>

            <div className={`grid gap-4 ${hasContests ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'}`}>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 sm:p-4">
                <p className="mono text-[10px] text-[var(--lavender)]">Rating</p>
                <p className="mt-1.5 text-3xl font-bold tracking-tighter text-[var(--bg)] sm:text-4xl">
                  <Counter to={cfData.rating} suffix={PS.codeforces.ratingPlus ? '+' : ''} />
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 sm:p-4">
                <p className="mono text-[10px] text-[var(--lavender)]">Solved</p>
                <p className="mt-1.5 text-3xl font-bold tracking-tighter text-[var(--bg)] sm:text-4xl">
                  <Counter to={PS.codeforces.solved} suffix={PS.codeforces.plus ? '+' : ''} />
                </p>
              </div>
              {hasContests && (
                <div className="col-span-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 sm:col-span-1 sm:p-4">
                  <p className="mono text-[10px] text-[var(--lavender)]">Contests</p>
                  <p className="mt-1.5 text-3xl font-bold tracking-tighter text-[var(--bg)] sm:text-4xl">
                    <Counter to={cfData.contests} />
                  </p>
                </div>
              )}
            </div>

            {cfData.history ? (
              <RatingSparkline history={cfData.history} />
            ) : (
              <RatingScaleBar rating={cfData.rating} ratingPlus={PS.codeforces.ratingPlus} />
            )}

            <div className="pt-1">
              <ProfileAction label="View profile" config={PS.codeforces} />
            </div>
          </PanelShell>
        </motion.div>

        {/* Optional topics row: hidden completely when empty */}
        {hasTopics && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={prefersReduced ? { duration: 0.01 } : { duration: 0.45 }}
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {PS.topics.map((topic, idx) => (
              <motion.span
                key={topic}
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={prefersReduced ? { duration: 0.01 } : { delay: idx * 0.04, duration: 0.35 }}
                className="mono rounded-full border border-[var(--lavender)]/30 bg-white/[0.07] px-3.5 py-1.5 text-[11px] text-[var(--bg)]"
              >
                {topic}
              </motion.span>
            ))}
          </motion.div>
        )}

        {/* Screen-reader accessible summary */}
        <p className="sr-only">
          {`${lcSolvedText?.replace('+', ' plus')} problems solved on LeetCode; ${cfSolvedText?.replace('+', ' plus')} problems solved on Codeforces; Codeforces rating ${cfRatingText?.replace('+', ' plus')}`}
        </p>
      </div>
    </section>
  );
}
