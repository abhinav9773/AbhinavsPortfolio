import { useCallback, useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const SESSION_PRELOADER_KEY = 'abhinav_preloader_seen_v1';

function readSeenSession() {
  try {
    return window.sessionStorage.getItem(SESSION_PRELOADER_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSeenSession() {
  try {
    window.sessionStorage.setItem(SESSION_PRELOADER_KEY, '1');
  } catch {
    // Ignore privacy-mode errors
  }
}

// True C-infinity smooth cubic-bezier(0.38, 0.02, 0.16, 1.0): slow lift-off, smooth acceleration, seamless exit
function cubicBezierY(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const x1 = 0.38, y1 = 0.02, x2 = 0.16, y2 = 1.0;
  let u = t;
  for (let i = 0; i < 6; i++) {
    const mu = 1 - u;
    const x = 3 * mu * mu * u * x1 + 3 * mu * u * u * x2 + u * u * u;
    const dx = 3 * mu * mu * x1 + 6 * mu * u * (x2 - x1) + 3 * u * u * (1 - x2);
    if (Math.abs(dx) < 1e-6) break;
    u = Math.max(0, Math.min(1, u - (x - t) / dx));
  }
  const mu = 1 - u;
  return 3 * mu * mu * u * y1 + 3 * mu * u * u * y2 + u * u * u;
}

let cachedSmokePuff = null;
function getSmokePuffSprite() {
  if (cachedSmokePuff) return cachedSmokePuff;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(232, 221, 251, 0.85)');
    grad.addColorStop(0.55, 'rgba(201, 193, 255, 0.35)');
    grad.addColorStop(1, 'rgba(201, 193, 255, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  cachedSmokePuff = c;
  return c;
}

// Exact half-plane clip on [0..W] x [0..H] along x*ux + (y-H)*uy >= d
function computeWipeClip(W, H, ux, uy, d) {
  const rect = [
    [0, 0],
    [W, 0],
    [W, H],
    [0, H],
  ];
  const val = (p) => p[0] * ux + (p[1] - H) * uy - d;
  const out = [];
  for (let i = 0; i < rect.length; i++) {
    const a = rect[i];
    const b = rect[(i + 1) % rect.length];
    const va = val(a);
    const vb = val(b);
    if (va >= 0) out.push(a);
    if ((va >= 0 && vb < 0) || (va < 0 && vb >= 0)) {
      const t = va / (va - vb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  if (out.length < 3) return 'polygon(0% 0%, 0% 0%, 0% 0%)';
  const pts = out.map(([x, y]) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`);
  return `polygon(${pts.join(', ')})`;
}

export default function Preloader({ onHeroReady, onDone }) {
  const prefersReduced = useReducedMotion();
  const curtainRef = useRef(null);
  const stageRef = useRef(null);
  const rocketRef = useRef(null);
  const streakRef = useRef(null);
  const canvasRef = useRef(null);
  const flameInnerRef = useRef(null);
  const flameMidRef = useRef(null);
  const flameOuterRef = useRef(null);

  // Keep latest callbacks in refs so parent re-renders NEVER restart the effect
  const onHeroReadyRef = useRef(onHeroReady);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onHeroReadyRef.current = onHeroReady;
    onDoneRef.current = onDone;
  }, [onHeroReady, onDone]);

  // Persistent controller state that survives React.StrictMode double-invocation in dev
  const ctrlRef = useRef(null);

  const skipPreloader = useCallback(() => {
    const ctrl = ctrlRef.current;
    if (ctrl) {
      if (ctrl.finished) return;
      ctrl.finished = true;
      if (!ctrl.heroSignaled) {
        ctrl.heroSignaled = true;
        onHeroReadyRef.current?.();
      }
      cancelAnimationFrame(ctrl.rafId);
    }
    writeSeenSession();
    onDoneRef.current?.();
  }, []);

  useEffect(() => {
    if (prefersReduced) {
      onHeroReadyRef.current?.();
      writeSeenSession();
      const t = setTimeout(() => onDoneRef.current?.(), 300);
      return () => clearTimeout(t);
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') || null;
    const smokeSprite = getSmokePuffSprite();

    if (!ctrlRef.current) {
      const seenBefore = readSeenSession();
      ctrlRef.current = {
        start: performance.now(),
        holdMs: seenBefore ? 180 : 400,
        flightMs: seenBefore ? 2350 : 3150,
        particles: [],
        lastEmit: 0,
        lastSeed: 0,
        heroSignaled: false,
        finished: false,
        rafId: 0,
      };
    }
    const ctrl = ctrlRef.current;
    if (ctrl.finished) return undefined;

    let W = window.innerWidth || 1440;
    let H = window.innerHeight || 900;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvas = () => {
      W = window.innerWidth || 1440;
      H = window.innerHeight || 900;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas && ctx) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    syncCanvas();

    const tick = (now) => {
      if (ctrl.finished) return;

      const elapsed = now - ctrl.start;
      const L = Math.hypot(W, H);
      const ux = W / L;
      const uy = -H / L;
      const angleDeg = (Math.atan2(uy, ux) * 180) / Math.PI;

      const rawP = Math.max(0, Math.min(1, (elapsed - ctrl.holdMs) / ctrl.flightMs));
      const p = cubicBezierY(rawP);

      const sStart = -150;
      const sEnd = L + 180;
      const s = sStart + (sEnd - sStart) * p;
      const rx = s * ux;
      const ry = H + s * uy;
      // Trail the wipe edge just behind the rocket nozzle
      const d = s - 64;

      if (curtainRef.current) {
        curtainRef.current.style.clipPath = computeWipeClip(W, H, ux, uy, d);
      }

      // Gentle lift-off tremble on the rocket only (keeps viewport curtain completely steady)
      const vibAmp = rawP > 0 && rawP < 0.16 ? Math.sin((rawP / 0.16) * Math.PI) * 1.6 : 0;
      const vibX = vibAmp ? Math.sin(now * 0.09) * vibAmp : 0;
      const vibY = vibAmp ? Math.cos(now * 0.11) * vibAmp : 0;

      if (rocketRef.current) {
        rocketRef.current.style.transform = `translate3d(${(rx + vibX).toFixed(1)}px, ${(ry + vibY).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${angleDeg.toFixed(2)}deg)`;
        rocketRef.current.style.opacity = rawP > 0 ? '1' : '0';
      }

      if (streakRef.current) {
        const streakLen = Math.max(0, Math.min(480, s + 90));
        streakRef.current.style.width = `${streakLen}px`;
        streakRef.current.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) rotate(${angleDeg.toFixed(2)}deg) translate(-100%, -50%)`;
        streakRef.current.style.opacity = rawP > 0 && rawP < 0.98 ? '0.72' : '0';
      }

      // Smooth GPU transform flame flicker (no heavy SVG filter DOM updates)
      if (rawP > 0) {
        const flickOuterX = 0.9 + Math.sin(now * 0.045) * 0.14;
        const flickOuterY = 0.94 + Math.cos(now * 0.052) * 0.09;
        const flickMidX = 0.92 + Math.cos(now * 0.058) * 0.12;
        const flickInnerX = 0.94 + Math.sin(now * 0.072) * 0.14;

        if (flameOuterRef.current) {
          flameOuterRef.current.style.transform = `scale(${flickOuterX.toFixed(3)}, ${flickOuterY.toFixed(3)})`;
        }
        if (flameMidRef.current) {
          flameMidRef.current.style.transform = `scale(${flickMidX.toFixed(3)}, ${(0.95 + Math.sin(now * 0.04) * 0.07).toFixed(3)})`;
        }
        if (flameInnerRef.current) {
          flameInnerRef.current.style.transform = `scale(${flickInnerX.toFixed(3)}, ${(0.96 + Math.cos(now * 0.06) * 0.06).toFixed(3)})`;
        }

        // World-space smoke puffs & warm sparks emitted from nozzle
        if (now - ctrl.lastEmit > 24 && rawP < 0.94 && ctrl.particles.length < 38) {
          ctrl.lastEmit = now;
          const nozzleDist = W < 768 ? 52 : 84;
          const tailX = rx - ux * nozzleDist;
          const tailY = ry - uy * nozzleDist;
          const isSmoke = Math.random() > 0.42;
          const spread = (Math.random() - 0.5) * (isSmoke ? 0.65 : 0.48);
          const baseAng = Math.atan2(-uy, -ux) + spread;
          const spd = isSmoke ? 0.8 + Math.random() * 1.3 : 2.1 + Math.random() * 2.8;
          ctrl.particles.push({
            x: tailX + (Math.random() - 0.5) * 12,
            y: tailY + (Math.random() - 0.5) * 12,
            vx: Math.cos(baseAng) * spd,
            vy: Math.sin(baseAng) * spd,
            r: isSmoke ? 8 + Math.random() * 9 : 1.8 + Math.random() * 2.4,
            grow: isSmoke ? 1.55 : 0.3,
            alpha: isSmoke ? 0.48 : 0.96,
            life: isSmoke ? 820 : 420,
            born: now,
            isSmoke,
            color: isSmoke
              ? '#E8DDFB'
              : Math.random() > 0.45
                ? '#FFB98A'
                : Math.random() > 0.5
                  ? '#F7A8D0'
                  : '#3DDBC2',
          });
        }
      }

      if (ctx) {
        ctx.clearRect(0, 0, W, H);
        for (let i = ctrl.particles.length - 1; i >= 0; i--) {
          const pt = ctrl.particles[i];
          const age = (now - pt.born) / pt.life;
          if (age >= 1) {
            ctrl.particles.splice(i, 1);
            continue;
          }
          // World-space drift with gentle air drag
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vx *= 0.985;
          pt.vy *= 0.985;
          ctx.save();
          ctx.globalAlpha = pt.alpha * (1 - age);
          if (pt.isSmoke) {
            const rad = pt.r * (1 + age * pt.grow);
            ctx.drawImage(smokeSprite, pt.x - rad, pt.y - rad, rad * 2, rad * 2);
          } else {
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.r * (1 - age * 0.4), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (!ctrl.heroSignaled && rawP >= 0.46) {
        ctrl.heroSignaled = true;
        onHeroReadyRef.current?.();
      }

      if (rawP >= 1 && !ctrl.finished) {
        ctrl.finished = true;
        if (!ctrl.heroSignaled) {
          ctrl.heroSignaled = true;
          onHeroReadyRef.current?.();
        }
        writeSeenSession();
        setTimeout(() => onDoneRef.current?.(), 50);
        return;
      }

      ctrl.rafId = requestAnimationFrame(tick);
    };

    const onKeySkip = () => skipPreloader();
    window.addEventListener('resize', syncCanvas);
    window.addEventListener('keydown', onKeySkip, { once: true });
    ctrl.rafId = requestAnimationFrame(tick);

    // Idempotent cleanup: pause RAF on StrictMode unmount without resetting ctrlRef
    return () => {
      cancelAnimationFrame(ctrl.rafId);
      window.removeEventListener('resize', syncCanvas);
      window.removeEventListener('keydown', onKeySkip);
    };
  }, [prefersReduced, skipPreloader]);

  return (
    <motion.div
      aria-hidden="true"
      onClick={skipPreloader}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: prefersReduced ? 0.3 : 0.18, ease: 'easeOut' }}
      className="pointer-events-auto fixed inset-0 z-[200] cursor-pointer overflow-hidden"
    >
      <div ref={stageRef} className="relative h-full w-full">
        {/* Solid site-palette curtain wiped diagonally by clip-path */}
        <div
          ref={curtainRef}
          style={{ background: 'linear-gradient(145deg, var(--stage) 0%, var(--stage-end) 100%)' }}
          className="absolute inset-0"
        />

        {/* Soft glowing streak along flight path */}
        {!prefersReduced && (
          <div
            ref={streakRef}
            style={{
              background: 'linear-gradient(90deg, transparent 0%, rgba(185,167,245,0.28) 40%, rgba(247,168,208,0.68) 82%, rgba(61,219,194,0.85) 100%)',
            }}
            className="pointer-events-none absolute left-0 top-0 h-[6px] origin-left rounded-full opacity-0 blur-[2px]"
          />
        )}

        {/* World-space smoke & spark particle canvas */}
        {!prefersReduced && (
          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
        )}

        {/* Semi-realistic illustrated inline SVG rocket (~140px mobile, ~240px desktop) */}
        {!prefersReduced && (
          <div
            ref={rocketRef}
            className="pointer-events-none absolute left-0 top-0 h-[88px] w-[140px] opacity-0 will-change-transform md:h-[150px] md:w-[240px]"
          >
            <svg viewBox="0 0 240 150" className="h-full w-full overflow-visible" fill="none">
              <defs>
                <radialGradient id="rocketHalo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(185, 167, 245, 0.45)" />
                  <stop offset="100%" stopColor="rgba(185, 167, 245, 0)" />
                </radialGradient>

                {/* Cylindrical metallic body shading across width */}
                <linearGradient id="bodyCyl" x1="120" y1="45" x2="120" y2="105" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#DCD3F8" />
                  <stop offset="18%" stopColor="#FFFFFF" />
                  <stop offset="48%" stopColor="#F8F4FD" />
                  <stop offset="82%" stopColor="#C9C1FF" />
                  <stop offset="100%" stopColor="#9E8EE8" />
                </linearGradient>

                {/* Violet ogive nose cone shading */}
                <linearGradient id="noseGrad" x1="185" y1="46" x2="185" y2="104" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8B7CFF" />
                  <stop offset="32%" stopColor="#6644EB" />
                  <stop offset="100%" stopColor="#3A2470" />
                </linearGradient>

                {/* Pink fin shading */}
                <linearGradient id="finTopGrad" x1="82" y1="18" x2="82" y2="54" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFCCE0" />
                  <stop offset="65%" stopColor="#F7A8D0" />
                  <stop offset="100%" stopColor="#D66EA4" />
                </linearGradient>
                <linearGradient id="finBotGrad" x1="82" y1="96" x2="82" y2="132" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#D66EA4" />
                  <stop offset="45%" stopColor="#F7A8D0" />
                  <stop offset="100%" stopColor="#B8538A" />
                </linearGradient>

                {/* Nozzle metallic bell */}
                <linearGradient id="nozzleGrad" x1="58" y1="56" x2="58" y2="94" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#7C6AA8" />
                  <stop offset="35%" stopColor="#4B2E83" />
                  <stop offset="100%" stopColor="#1E1630" />
                </linearGradient>

                {/* Porthole metallic ring */}
                <linearGradient id="ringMetal" x1="138" y1="60" x2="138" y2="90" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="50%" stopColor="#C9C1FF" />
                  <stop offset="100%" stopColor="#6A4BC0" />
                </linearGradient>

                {/* Flame middle peach-to-pink gradient */}
                <linearGradient id="flameMid" x1="-68" y1="0" x2="4" y2="0" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="rgba(247, 168, 208, 0.1)" />
                  <stop offset="40%" stopColor="#F7A8D0" />
                  <stop offset="78%" stopColor="#FFB98A" />
                  <stop offset="100%" stopColor="#FFE2CC" />
                </linearGradient>
              </defs>

              {/* Soft pre-baked halo behind rocket */}
              <ellipse cx="122" cy="75" rx="108" ry="62" fill="url(#rocketHalo)" />

              {/* Layered teardrop flame + shock diamonds */}
              <g transform="translate(56, 75)">
                <g ref={flameOuterRef} style={{ transformOrigin: '0px 0px' }}>
                  <path
                    d="M 4 -20 C -18 -26, -54 -14, -84 0 C -54 14, -18 26, 4 20 Z"
                    fill="rgba(123, 92, 250, 0.6)"
                  />
                </g>
                <g ref={flameMidRef} style={{ transformOrigin: '0px 0px' }}>
                  <path
                    d="M 4 -14 C -14 -18, -42 -9, -64 0 C -42 9, -14 18, 4 14 Z"
                    fill="url(#flameMid)"
                  />
                </g>
                <g ref={flameInnerRef} style={{ transformOrigin: '0px 0px' }}>
                  <path
                    d="M 4 -7.5 C -8 -9, -24 -4.5, -38 0 C -24 4.5, -8 9, 4 7.5 Z"
                    fill="#FFFFFF"
                  />
                  {/* Shock diamond bands in the core */}
                  <polygon points="-11,0 -6,-3.5 -1,0 -6,3.5" fill="rgba(255, 226, 204, 0.9)" />
                  <polygon points="-24,0 -19,-2.4 -14,0 -19,2.4" fill="rgba(247, 168, 208, 0.85)" />
                </g>
              </g>

              {/* Top & bottom pink fins */}
              <path
                d="M 86 50 L 58 20 C 55 17, 63 15, 76 20 L 114 48 Z"
                fill="url(#finTopGrad)"
                stroke="#1E1630"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M 62 21 L 106 46" stroke="rgba(255,255,255,0.6)" strokeWidth="1.4" strokeLinecap="round" />

              <path
                d="M 86 100 L 58 130 C 55 133, 63 135, 76 130 L 114 102 Z"
                fill="url(#finBotGrad)"
                stroke="#1E1630"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />

              {/* Nozzle bell + glowing inner ring */}
              <path
                d="M 70 57 L 52 54 C 49 62, 49 88, 52 96 L 70 93 Z"
                fill="url(#nozzleGrad)"
                stroke="#1E1630"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <ellipse cx="52" cy="75" rx="3" ry="16" fill="#FFB98A" fillOpacity="0.85" stroke="#1E1630" strokeWidth="1.4" />

              {/* Cylindrical fuselage body */}
              <path
                d="M 69 50 C 96 43, 146 43, 176 52 L 176 98 C 146 107, 96 107, 69 100 Z"
                fill="url(#bodyCyl)"
                stroke="#1E1630"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />

              {/* Pink fuselage stripe band */}
              <path
                d="M 92 46.5 L 104 46 L 104 104 L 92 103.5 Z"
                fill="#F7A8D0"
                stroke="#1E1630"
                strokeWidth="1.5"
              />

              {/* Panel seam lines & rivets */}
              <line x1="118" y1="45.5" x2="118" y2="104.5" stroke="rgba(30,22,48,0.22)" strokeWidth="1.2" />
              <line x1="164" y1="49" x2="164" y2="101" stroke="rgba(30,22,48,0.22)" strokeWidth="1.2" />
              <circle cx="114" cy="54" r="1.1" fill="rgba(30,22,48,0.35)" />
              <circle cx="114" cy="96" r="1.1" fill="rgba(30,22,48,0.35)" />
              <circle cx="160" cy="56" r="1.1" fill="rgba(30,22,48,0.35)" />
              <circle cx="160" cy="94" r="1.1" fill="rgba(30,22,48,0.35)" />

              {/* Small AS emblem */}
              <text
                x="110"
                y="78"
                textAnchor="middle"
                fill="#3A2470"
                fontSize="9"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.5"
              >
                AS
              </text>

              {/* Center perspective fin */}
              <path
                d="M 74 71 L 52 75 L 74 79 L 95 75 Z"
                fill="#F7A8D0"
                stroke="#1E1630"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />

              {/* Smooth violet ogive nose cone + specular highlight */}
              <path
                d="M 172 51 C 192 56, 214 67, 224 75 C 214 83, 192 94, 172 99 C 176 84, 176 66, 172 51 Z"
                fill="url(#noseGrad)"
                stroke="#1E1630"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M 178 58 C 192 62, 206 68, 214 73"
                stroke="rgba(255, 255, 255, 0.45)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />

              {/* Circular porthole with metallic ring, dark inner depth, teal glass & diagonal glare */}
              <circle cx="143" cy="75" r="15.5" fill="url(#ringMetal)" stroke="#1E1630" strokeWidth="2" />
              <circle cx="143" cy="75" r="11.5" fill="#1E1630" />
              <circle cx="143" cy="75" r="10.2" fill="#3DDBC2" />
              <path d="M 136 72 L 146 66 L 149 69 L 139 76 Z" fill="#FFFFFF" fillOpacity="0.72" />
              <circle cx="139" cy="79" r="1.8" fill="#FFFFFF" fillOpacity="0.45" />
            </svg>
          </div>
        )}
      </div>
    </motion.div>
  );
}
