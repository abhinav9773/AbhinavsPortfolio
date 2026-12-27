import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';

const GRID = 18;
const BEST_KEY = 'abhinav_snake_best_v1';
const COFFEE_DURATION_MS = 6000;

const DIRS = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

const OPPOSITE = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const parsed = Number.parseInt(raw || '0', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function spawnFood(snake, dir = 'RIGHT') {
  const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
  const head = snake[0];
  const d = DIRS[dir] || DIRS.RIGHT;
  const frontX = (head.x + d.x + GRID) % GRID;
  const frontY = (head.y + d.y + GRID) % GRID;
  const frontKey = `${frontX},${frontY}`;

  const free = [];
  const fallback = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const key = `${x},${y}`;
      if (occupied.has(key)) continue;
      fallback.push({ x, y });
      if (key !== frontKey) free.push({ x, y });
    }
  }
  const pool = free.length ? free : fallback;
  if (!pool.length) return { x: 0, y: 0 };
  return pool[Math.floor(Math.random() * pool.length)];
}

function initialSnake() {
  return [
    { x: 9, y: 9 },
    { x: 8, y: 9 },
    { x: 7, y: 9 },
    { x: 6, y: 9 },
    { x: 5, y: 9 },
  ];
}

function toroidalDist(ax, ay, bx, by) {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return Math.min(dx, GRID - dx) + Math.min(dy, GRID - dy);
}

function chooseDemoDir(snake, food, currentDir) {
  const head = snake[0];
  const body = new Set(snake.slice(0, -1).map((s) => `${s.x},${s.y}`));
  const candidates = Object.keys(DIRS).filter((k) => {
    if (k === OPPOSITE[currentDir]) return false;
    const nx = (head.x + DIRS[k].x + GRID) % GRID;
    const ny = (head.y + DIRS[k].y + GRID) % GRID;
    return !body.has(`${nx},${ny}`);
  });
  if (!candidates.length) return currentDir;
  candidates.sort((a, b) => {
    const nax = (head.x + DIRS[a].x + GRID) % GRID;
    const nay = (head.y + DIRS[a].y + GRID) % GRID;
    const nbx = (head.x + DIRS[b].x + GRID) % GRID;
    const nby = (head.y + DIRS[b].y + GRID) % GRID;
    return toroidalDist(nax, nay, food.x, food.y) - toroidalDist(nbx, nby, food.x, food.y);
  });
  return candidates[0];
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// Pre-render the cute bug body once at devicePixelRatio (legs drawn separately so they alternate)
function buildBugSprite(cellPx, dpr) {
  const size = Math.max(16, Math.round(cellPx));
  const off = document.createElement('canvas');
  off.width = Math.round(size * dpr);
  off.height = Math.round(size * dpr);
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(size / 2, size / 2);

  // Target ~80% of cell, leaving room for legs and outline inside cell
  const rx = size * 0.27;
  const ry = size * 0.31;

  // Oval shell in mint-teal (#8CEBDD -> #3DDBC2)
  const shellGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  shellGrad.addColorStop(0, '#8CEBDD');
  shellGrad.addColorStop(1, '#3DDBC2');
  ctx.fillStyle = shellGrad;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.05, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2470';
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  ctx.stroke();

  // Centre wing-case line
  ctx.beginPath();
  ctx.moveTo(0, size * 0.05 - ry + 2);
  ctx.lineTo(0, size * 0.05 + ry - 1);
  ctx.strokeStyle = '#3A2470';
  ctx.lineWidth = Math.max(1, size * 0.042);
  ctx.stroke();

  // 4 plum spots on shell
  ctx.fillStyle = '#3A2470';
  const spotR = Math.max(1.2, size * 0.048);
  const spots = [
    [-rx * 0.44, -ry * 0.15 + size * 0.05],
    [rx * 0.44, -ry * 0.15 + size * 0.05],
    [-rx * 0.36, ry * 0.38 + size * 0.05],
    [rx * 0.36, ry * 0.38 + size * 0.05],
  ];
  for (const [sx, sy] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, spotR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Round plum head + two tiny white eye dots + two thin antennae
  const headY = size * 0.05 - ry * 0.92;
  const headR = size * 0.14;

  // Antennae
  ctx.strokeStyle = '#3A2470';
  ctx.lineWidth = Math.max(1, size * 0.042);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-headR * 0.45, headY - headR * 0.65);
  ctx.quadraticCurveTo(-headR * 0.95, headY - headR * 1.55, -headR * 1.35, headY - headR * 1.5);
  ctx.moveTo(headR * 0.45, headY - headR * 0.65);
  ctx.quadraticCurveTo(headR * 0.95, headY - headR * 1.55, headR * 1.35, headY - headR * 1.5);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#3A2470';
  ctx.beginPath();
  ctx.arc(0, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  // Tiny white eye dots
  ctx.fillStyle = '#FFFFFF';
  const eyeR = Math.max(0.9, size * 0.032);
  ctx.beginPath();
  ctx.arc(-headR * 0.42, headY - headR * 0.15, eyeR, 0, Math.PI * 2);
  ctx.arc(headR * 0.42, headY - headR * 0.15, eyeR, 0, Math.PI * 2);
  ctx.fill();

  return off;
}

// Pre-render the coffee cup sprite once at devicePixelRatio (steam curls drawn dynamically)
function buildCoffeeSprite(cellPx, dpr) {
  const size = Math.max(16, Math.round(cellPx));
  const off = document.createElement('canvas');
  off.width = Math.round(size * dpr);
  off.height = Math.round(size * dpr);
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(size / 2, size / 2);

  const strokeW = Math.max(1.2, size * 0.055);
  const cupW = size * 0.46;
  const cupH = size * 0.36;
  const topY = -size * 0.04;

  // Handle on right
  ctx.strokeStyle = '#3A2470';
  ctx.lineWidth = strokeW;
  ctx.beginPath();
  ctx.arc(cupW * 0.48, topY + cupH * 0.45, size * 0.1, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // Cream cup body
  const cupGrad = ctx.createLinearGradient(-cupW / 2, topY, cupW / 2, topY + cupH);
  cupGrad.addColorStop(0, '#FFFFFF');
  cupGrad.addColorStop(1, '#EFE9FB');
  ctx.fillStyle = cupGrad;
  ctx.beginPath();
  ctx.moveTo(-cupW * 0.5, topY);
  ctx.lineTo(cupW * 0.5, topY);
  ctx.quadraticCurveTo(cupW * 0.44, topY + cupH, 0, topY + cupH);
  ctx.quadraticCurveTo(-cupW * 0.44, topY + cupH, -cupW * 0.5, topY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3A2470';
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Plum rim + coffee fill
  ctx.fillStyle = '#3A2470';
  ctx.beginPath();
  ctx.ellipse(0, topY, cupW * 0.5, size * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  // Saucer line
  ctx.beginPath();
  ctx.moveTo(-cupW * 0.56, topY + cupH + size * 0.06);
  ctx.lineTo(cupW * 0.56, topY + cupH + size * 0.06);
  ctx.strokeStyle = '#3A2470';
  ctx.lineWidth = strokeW;
  ctx.lineCap = 'round';
  ctx.stroke();

  return off;
}

export default function SnakeCard({ email = 'abhinavsharma9773@gmail.com', onScoreChange }) {
  const prefersReduced = useReducedMotion();
  const rootRef = useRef(null);
  const stageAreaRef = useRef(null);
  const canvasRef = useRef(null);
  const touchStartRef = useRef(null);
  const hoveredRef = useRef(false);
  const tickMetaRef = useRef({ acc: 0, stepMs: 116, ateThisStep: false, redirectedThisStep: false });
  const spritesRef = useRef({ cell: 0, dpr: 0, bug: null, coffee: null });

  const [boardPx, setBoardPx] = useState(280);
  const [mode, setMode] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'over'
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBest());
  const [announcement, setAnnouncement] = useState('Snake mini-game ready. Press Play to start.');
  const [pulseKey, setPulseKey] = useState(0);
  const [toastOpen, setToastOpen] = useState(false);

  const initial = initialSnake();
  const stateRef = useRef({
    snake: initial,
    prevSnake: initial.map((s) => ({ ...s })),
    food: { x: 13, y: 9 },
    foodType: 'bug', // 'bug' | 'coffee'
    foodCount: 1,
    foodSpawnedAt: 0,
    dir: 'RIGHT',
    queue: [],
    score: 0,
    headBumpUntil: 0,
    shimmerUntil: 0,
    pops: [],
    rings: [],
    floats: [],
    easterShown: false,
  });

  // Measure right-column space and size board to fill min(width, height - header/hint)
  useEffect(() => {
    const area = stageAreaRef.current;
    if (!area) return;
    const measure = () => {
      const w = area.clientWidth;
      const h = area.clientHeight;
      if (!w) return;
      const chromeH = 44;
      const availH = Math.max(164, h - chromeH);
      const next = Math.max(164, Math.floor(Math.min(w, availH)));
      setBoardPx((prev) => (Math.abs(prev - next) >= 2 ? next : prev));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(area);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const resetGame = useCallback(() => {
    const snake = initialSnake();
    const now = performance.now();
    stateRef.current = {
      snake,
      prevSnake: snake.map((s) => ({ ...s })),
      food: spawnFood(snake, 'RIGHT'),
      foodType: 'bug',
      foodCount: 1,
      foodSpawnedAt: now,
      dir: 'RIGHT',
      queue: [],
      score: 0,
      headBumpUntil: 0,
      shimmerUntil: 0,
      pops: [],
      rings: [],
      floats: [],
      easterShown: false,
    };
    setScore(0);
    setToastOpen(false);
    tickMetaRef.current = { acc: 0, stepMs: 116, ateThisStep: false, redirectedThisStep: false };
  }, []);

  const startGame = useCallback(() => {
    resetGame();
    setMode('playing');
    setAnnouncement('Game started. Use arrow keys, WASD, or swipe to fix bugs.');
    rootRef.current?.focus();
  }, [resetGame]);

  const queueDir = useCallback((nextDir) => {
    const st = stateRef.current;
    const meta = tickMetaRef.current;
    const lastPlanned = st.queue.length ? st.queue[st.queue.length - 1] : st.dir;
    if (nextDir === lastPlanned || nextDir === OPPOSITE[lastPlanned]) return;

    // Early-step turn redirect: if head visually just started leaving prevSnake[0], pivot in the current grid
    if (
      st.queue.length === 0 &&
      !meta.ateThisStep &&
      !meta.redirectedThisStep &&
      meta.stepMs > 0 &&
      meta.acc / meta.stepMs < 0.48 &&
      st.prevSnake.length > 0
    ) {
      const origin = st.prevSnake[0];
      const d = DIRS[nextDir];
      const rx = (origin.x + d.x + GRID) % GRID;
      const ry = (origin.y + d.y + GRID) % GRID;
      const hitsFood = rx === st.food.x && ry === st.food.y;
      const hitSelf = st.snake.slice(1).some((s) => s.x === rx && s.y === ry);
      if (!hitsFood && !hitSelf) {
        st.snake[0] = { x: rx, y: ry };
        st.dir = nextDir;
        meta.redirectedThisStep = true;
        meta.acc = Math.min(meta.acc, meta.stepMs * 0.14);
        return;
      }
    }

    if (st.queue.length < 2) st.queue.push(nextDir);
  }, []);

  // Auto-dismiss the 10-point fun-fact toast after 5.5s
  useEffect(() => {
    if (!toastOpen) return;
    const t = setTimeout(() => setToastOpen(false), 5500);
    return () => clearTimeout(t);
  }, [toastOpen]);

  const drawBoard = useCallback((nowMs = 0, interp = 1) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    const cell = Math.min(cssW, cssH) / GRID;
    const boardSize = cell * GRID;
    const offX = (cssW - boardSize) / 2;
    const offY = (cssH - boardSize) / 2;

    if (
      Math.abs(spritesRef.current.cell - cell) > 0.5 ||
      spritesRef.current.dpr !== dpr ||
      !spritesRef.current.bug
    ) {
      spritesRef.current = {
        cell,
        dpr,
        bug: buildBugSprite(cell, dpr),
        coffee: buildCoffeeSprite(cell, dpr),
      };
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.translate(offX, offY);
    ctx.beginPath();
    ctx.rect(0, 0, boardSize, boardSize);
    ctx.clip();

    // Thin dashed border hinting at wrap-around
    ctx.save();
    ctx.strokeStyle = 'rgba(102, 68, 235, 0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.strokeRect(1.5, 1.5, boardSize - 3, boardSize - 3);
    ctx.restore();

    // Faint dot grid at low contrast
    ctx.fillStyle = 'rgba(30, 22, 48, 0.09)';
    for (let gy = 1; gy < GRID; gy++) {
      for (let gx = 1; gx < GRID; gx++) {
        ctx.beginPath();
        ctx.arc(Math.round(gx * cell) + 0.5, Math.round(gy * cell) + 0.5, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const st = stateRef.current;

    // Ring pulses on eat
    for (let i = st.rings.length - 1; i >= 0; i--) {
      const rg = st.rings[i];
      const age = (nowMs - rg.born) / 260;
      if (age >= 1) {
        st.rings.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = (1 - age) * 0.65;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, cell * (0.35 + age * 0.85), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Food collectible: Cute Bug or 7th-food Coffee Cup (pre-rendered offscreen sprite, NO sparkle/glow)
    const fx = (st.food.x + 0.5) * cell;
    const fy = (st.food.y + 0.5) * cell;
    const spawnAge = Math.min(1, Math.max(0, (nowMs - st.foodSpawnedAt) / 240));
    const popScale = prefersReduced ? 1 : st.foodSpawnedAt === 0 ? 1 : easeOutBack(spawnAge);

    let coffeeAlpha = 1;
    if (st.foodType === 'coffee') {
      const lifeLeft = st.foodSpawnedAt + COFFEE_DURATION_MS - nowMs;
      if (lifeLeft < 400) coffeeAlpha = Math.max(0, lifeLeft / 400);
    }

    ctx.save();
    ctx.translate(fx, fy);
    ctx.globalAlpha = coffeeAlpha;

    if (st.foodType === 'bug') {
      const wobble = prefersReduced ? 0 : Math.sin(nowMs * 0.005) * 0.07; // +-4 deg
      ctx.rotate(wobble);
      ctx.scale(popScale, popScale);

      // Six short plum legs alternating (drawn crisply behind shell sprite)
      const legStride = prefersReduced ? 0 : Math.sin(nowMs * 0.015) * (cell * 0.05);
      ctx.strokeStyle = '#3A2470';
      ctx.lineWidth = Math.max(1.2, cell * 0.05);
      ctx.lineCap = 'round';
      const legRows = [-cell * 0.1, cell * 0.05, cell * 0.2];
      for (let li = 0; li < 3; li++) {
        const ly = legRows[li];
        const phase = li % 2 === 0 ? legStride : -legStride;
        ctx.beginPath();
        ctx.moveTo(-cell * 0.22, ly);
        ctx.lineTo(-cell * 0.36, ly + phase);
        ctx.moveTo(cell * 0.22, ly);
        ctx.lineTo(cell * 0.36, ly - phase);
        ctx.stroke();
      }

      if (spritesRef.current.bug) {
        ctx.drawImage(spritesRef.current.bug, -cell / 2, -cell / 2, cell, cell);
      }
    } else {
      ctx.scale(popScale, popScale);
      if (spritesRef.current.coffee) {
        ctx.drawImage(spritesRef.current.coffee, -cell / 2, -cell / 2, cell, cell);
      }
      // Two animated steam curls
      const steamShift = prefersReduced ? 0 : Math.sin(nowMs * 0.006) * (cell * 0.04);
      ctx.strokeStyle = 'rgba(102, 68, 235, 0.55)';
      ctx.lineWidth = Math.max(1.1, cell * 0.04);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-cell * 0.08, -cell * 0.14);
      ctx.quadraticCurveTo(-cell * 0.14 + steamShift, -cell * 0.24, -cell * 0.06, -cell * 0.34);
      ctx.moveTo(cell * 0.08, -cell * 0.14);
      ctx.quadraticCurveTo(cell * 0.14 - steamShift, -cell * 0.24, cell * 0.06, -cell * 0.34);
      ctx.stroke();
    }
    ctx.restore();

    // Squash pop animations on eaten food (~150ms scale 1 -> 1.3x + fade)
    for (let i = st.pops.length - 1; i >= 0; i--) {
      const p = st.pops[i];
      const age = (nowMs - p.born) / 150;
      if (age >= 1) {
        st.pops.splice(i, 1);
        continue;
      }
      const sprite = p.type === 'coffee' ? spritesRef.current.coffee : spritesRef.current.bug;
      if (!sprite) continue;
      const sc = 1 + age * 0.32;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 1 - age;
      ctx.drawImage(sprite, -cell / 2, -cell / 2, cell, cell);
      ctx.restore();
    }

    // Smooth, simple, seamless snake body (single continuous polyline per non-wrapped run)
    const { snake, prevSnake, dir } = st;
    const len = snake.length;
    if (len > 0) {
      const tInterp = prefersReduced ? 1 : interp;
      const pts = [];
      for (let i = 0; i < len; i++) {
        const cur = snake[i];
        const prev = prevSnake[i] || cur;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const wrapped = Math.abs(dx) > 1 || Math.abs(dy) > 1;
        const ix = wrapped ? cur.x : prev.x + dx * tInterp;
        const iy = wrapped ? cur.y : prev.y + dy * tInterp;
        pts.push({
          gx: ix,
          gy: iy,
          px: (ix + 0.5) * cell,
          py: (iy + 0.5) * cell,
        });
      }

      const bodyW = cell * 0.86;
      const shimmerActive = !prefersReduced && nowMs < st.shimmerUntil;

      // Split into contiguous chains whenever a wrap edge occurs
      const chains = [];
      let currentChain = [pts[0]];
      for (let i = 1; i < len; i++) {
        const prevPt = pts[i - 1];
        const curPt = pts[i];
        const gdx = prevPt.gx - curPt.gx;
        const gdy = prevPt.gy - curPt.gy;
        const wrapped = Math.abs(gdx) > 1.5 || Math.abs(gdy) > 1.5;
        if (wrapped) {
          const stepX = Math.abs(gdx) > 1.5 ? -Math.sign(gdx) : 0;
          const stepY = Math.abs(gdy) > 1.5 ? -Math.sign(gdy) : 0;
          currentChain.push({
            px: prevPt.px - stepX * cell * 0.58,
            py: prevPt.py - stepY * cell * 0.58,
          });
          chains.push(currentChain);
          currentChain = [
            {
              px: curPt.px + stepX * cell * 0.58,
              py: curPt.py + stepY * cell * 0.58,
            },
            curPt,
          ];
        } else {
          currentChain.push(curPt);
        }
      }
      chains.push(currentChain);

      const headPt = pts[0];
      const tailPt = pts[len - 1];
      const gradDist = Math.hypot(tailPt.px - headPt.px, tailPt.py - headPt.py);
      const gx2 = gradDist < 2 ? tailPt.px + cell : tailPt.px;
      const gy2 = gradDist < 2 ? tailPt.py + cell : tailPt.py;
      const tubeGrad = ctx.createLinearGradient(headPt.px, headPt.py, gx2, gy2);
      if (shimmerActive) {
        tubeGrad.addColorStop(0, '#6644EB');
        tubeGrad.addColorStop(0.5, '#C9C1FF');
        tubeGrad.addColorStop(1, '#F7A8D0');
      } else {
        tubeGrad.addColorStop(0, '#6644EB');
        tubeGrad.addColorStop(0.55, '#9B82F3');
        tubeGrad.addColorStop(1, '#F7A8D0');
      }

      ctx.save();
      ctx.globalAlpha = mode === 'idle' ? 0.88 : 1;
      ctx.strokeStyle = tubeGrad;
      ctx.lineWidth = bodyW;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(42, 27, 77, 0.14)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;

      for (const chain of chains) {
        if (chain.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(chain[0].px, chain[0].py);
        for (let j = 1; j < chain.length; j++) {
          ctx.lineTo(chain[j].px, chain[j].py);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Clean rounded head with directional eyes
      const bumpLeft = st.headBumpUntil - nowMs;
      const bumpScale = !prefersReduced && bumpLeft > 0 ? 1 + Math.sin((bumpLeft / 160) * Math.PI) * 0.15 : 1;
      const hr = cell * 0.48 * bumpScale;

      ctx.save();
      ctx.translate(headPt.px, headPt.py);
      ctx.fillStyle = '#5335D4';
      ctx.beginPath();
      ctx.arc(0, 0, hr, 0, Math.PI * 2);
      ctx.fill();

      const d = DIRS[dir] || DIRS.RIGHT;
      const perpX = -d.y;
      const perpY = d.x;
      const eyeForward = hr * 0.24;
      const eyeSpread = hr * 0.4;
      const eyeR = Math.max(2, hr * 0.22);

      for (const side of [1, -1]) {
        const ex = d.x * eyeForward + perpX * eyeSpread * side;
        const ey = d.y * eyeForward + perpY * eyeSpread * side;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E1630';
        ctx.beginPath();
        ctx.arc(ex + d.x * (eyeR * 0.28), ey + d.y * (eyeR * 0.28), eyeR * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating +1 / +2 popups in plum
    for (let i = st.floats.length - 1; i >= 0; i--) {
      const fl = st.floats[i];
      const age = (nowMs - fl.born) / 560;
      if (age >= 1) {
        st.floats.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = '#3A2470';
      ctx.font = `700 ${Math.max(11, Math.round(cell * 0.62))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fl.label, fl.x, fl.y - age * cell * 1.15);
      ctx.restore();
    }

    ctx.restore();
  }, [mode, prefersReduced]);

  // Fixed-timestep simulation + smooth per-frame interpolation
  useEffect(() => {
    const shouldRun = mode === 'playing' || (mode === 'idle' && !prefersReduced);
    drawBoard(performance.now(), 1);
    if (!shouldRun) return;

    let rafId = 0;
    let last = performance.now();
    tickMetaRef.current.acc = 0;

    const tick = (now) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const meta = tickMetaRef.current;
      meta.acc += dt;

      const stepMs =
        mode === 'idle'
          ? 210
          : Math.max(74, 116 - Math.floor(stateRef.current.score / 5) * 8);
      meta.stepMs = stepMs;

      const st = stateRef.current;

      // Expire bonus coffee cup after 6 seconds and revert to bug
      if (mode === 'playing' && st.foodType === 'coffee' && now - st.foodSpawnedAt >= COFFEE_DURATION_MS) {
        st.foodType = 'bug';
        st.foodCount += 1;
        st.food = spawnFood(st.snake, st.dir);
        st.foodSpawnedAt = now;
      }

      while (meta.acc >= stepMs) {
        meta.acc -= stepMs;
        meta.redirectedThisStep = false;
        meta.ateThisStep = false;

        if (mode === 'idle') {
          st.prevSnake = st.snake.map((s) => ({ ...s }));
          st.dir = chooseDemoDir(st.snake, st.food, st.dir);
          const d = DIRS[st.dir];
          const nx = (st.snake[0].x + d.x + GRID) % GRID;
          const ny = (st.snake[0].y + d.y + GRID) % GRID;
          const body = new Set(st.snake.slice(0, -1).map((s) => `${s.x},${s.y}`));
          if (body.has(`${nx},${ny}`)) {
            const fresh = initialSnake();
            st.snake = fresh;
            st.prevSnake = fresh.map((s) => ({ ...s }));
            st.dir = 'RIGHT';
            st.food = spawnFood(st.snake, st.dir);
            st.foodSpawnedAt = now;
          } else {
            const nextHead = { x: nx, y: ny };
            const ate = nx === st.food.x && ny === st.food.y;
            const nextSnake = [nextHead, ...st.snake];
            if (!ate || nextSnake.length > 9) nextSnake.pop();
            st.snake = nextSnake;
            if (ate) {
              st.food = spawnFood(nextSnake, st.dir);
              st.foodSpawnedAt = now;
            }
          }
        } else if (mode === 'playing') {
          if (st.queue.length) st.dir = st.queue.shift();
          const d = DIRS[st.dir];
          const nx = (st.snake[0].x + d.x + GRID) % GRID;
          const ny = (st.snake[0].y + d.y + GRID) % GRID;
          const ate = nx === st.food.x && ny === st.food.y;
          const tailCheck = ate ? st.snake : st.snake.slice(0, -1);
          const hitSelf = tailCheck.some((s) => s.x === nx && s.y === ny);

          if (hitSelf) {
            const finalScore = st.score;
            setMode('over');
            setBest((prev) => {
              const nextBest = Math.max(prev, finalScore);
              if (nextBest > prev) writeBest(nextBest);
              return nextBest;
            });
            setAnnouncement(`Nice run, ${finalScore} ${finalScore === 1 ? 'point' : 'points'}.`);
            break;
          }

          st.prevSnake = st.snake.map((s) => ({ ...s }));
          const nextSnake = [{ x: nx, y: ny }, ...st.snake];
          if (!ate) nextSnake.pop();
          st.snake = nextSnake;

          if (ate) {
            meta.ateThisStep = true;
            const pts = st.foodType === 'coffee' ? 2 : 1;
            const cell = spritesRef.current.cell || 16;
            const ex = (st.food.x + 0.5) * cell;
            const ey = (st.food.y + 0.5) * cell;

            st.score += pts;
            if (!prefersReduced) {
              st.pops.push({ x: ex, y: ey, born: now, type: st.foodType });
              st.rings.push({ x: ex, y: ey, born: now, color: st.foodType === 'coffee' ? '#6644EB' : '#3DDBC2' });
              st.floats.push({ x: ex, y: ey, born: now, label: `+${pts}` });
              st.headBumpUntil = now + 160;
              if (st.foodType === 'coffee') st.shimmerUntil = now + 1100;
              setPulseKey((k) => k + 1);
            }

            const wasCoffee = st.foodType === 'coffee';
            st.foodCount += 1;
            st.foodType = st.foodCount % 7 === 0 ? 'coffee' : 'bug';
            st.food = spawnFood(nextSnake, st.dir);
            st.foodSpawnedAt = now;

            setScore(st.score);
            onScoreChange?.(st.score);
            if (st.score >= 10 && !st.easterShown) {
              st.easterShown = true;
              setToastOpen(true);
            }
            setBest((prev) => {
              const nextBest = Math.max(prev, st.score);
              if (nextBest > prev) writeBest(nextBest);
              return nextBest;
            });
            setAnnouncement(wasCoffee ? `Coffee bonus, score ${st.score}` : `Bug fixed, score ${st.score}`);
          }
        }
      }

      const interp = Math.min(1, meta.acc / stepMs);
      drawBoard(now, interp);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, prefersReduced, drawBoard, onScoreChange]);

  // Redraw crisply when container resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => drawBoard(performance.now(), 1));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [drawBoard]);

  // Pause automatically when card leaves viewport or tab becomes hidden
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && mode === 'playing') {
          setMode('paused');
          setAnnouncement('Game paused while out of view.');
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);

    const onVisibility = () => {
      if (document.hidden && mode === 'playing') {
        setMode('paused');
        setAnnouncement('Game paused.');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [mode]);

  // Capture game keys ONLY while card is hovered or focused
  useEffect(() => {
    const onKeyDown = (e) => {
      const el = rootRef.current;
      const focusedInside = el && el.contains(document.activeElement);
      if (!hoveredRef.current && !focusedInside) return;

      const map = {
        ArrowUp: 'UP',
        w: 'UP',
        W: 'UP',
        ArrowDown: 'DOWN',
        s: 'DOWN',
        S: 'DOWN',
        ArrowLeft: 'LEFT',
        a: 'LEFT',
        A: 'LEFT',
        ArrowRight: 'RIGHT',
        d: 'RIGHT',
        D: 'RIGHT',
      };
      const dir = map[e.key];
      if (!dir) return;

      if (mode === 'playing') {
        e.preventDefault();
        queueDir(dir);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, queueDir]);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e) => {
    if (!touchStartRef.current || mode !== 'playing') return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      queueDir(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      queueDir(dy > 0 ? 'DOWN' : 'UP');
    }
    // Reset anchor so rapid multi-direction swipes work without lifting finger
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="region"
      aria-label="Snake mini-game"
      onMouseEnter={() => { hoveredRef.current = true; }}
      onMouseLeave={() => { hoveredRef.current = false; }}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--ink)]/12 bg-[#FCF9FF] p-2.5 text-[var(--ink)] shadow-[0_14px_34px_rgba(30,22,48,0.12)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:p-3"
    >
      <div ref={stageAreaRef} className="relative z-10 flex h-full w-full flex-col items-center justify-center">
        {/* Slim single-row header */}
        <div style={{ width: boardPx }} className="mb-1.5 flex items-center justify-between px-0.5 text-xs">
          <span className="mono text-[10px] text-[var(--ink-muted)]">
            Bugs fixed <strong className="ml-1 text-xs font-bold text-[var(--ink)]">{score}</strong>
          </span>
          <span className="mono text-[10px] text-[var(--ink-muted)]">
            Best <strong className="ml-1 text-xs font-bold text-[var(--violet)]">{best}</strong>
          </span>
        </div>

        {/* Square board sized to fill available card inner space */}
        <motion.div
          key={pulseKey}
          animate={prefersReduced || pulseKey === 0 ? undefined : { scale: [1, 1.012, 1] }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{ width: boardPx, height: boardPx, touchAction: mode === 'playing' ? 'none' : 'pan-y' }}
          className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg)]/90"
        >
          <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />

          {mode === 'idle' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg)]/35 p-4 text-center backdrop-blur-[1.5px]">
              <button
                type="button"
                onClick={startGame}
                data-cursor="Play"
                className="mono rounded-full bg-[var(--violet)] px-7 py-3 text-white shadow-[0_10px_24px_rgba(102,68,235,0.28)] transition-transform hover:scale-105"
              >
                Play
              </button>
            </div>
          )}

          {mode === 'paused' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[var(--bg)]/78 p-4 text-center backdrop-blur-sm">
              <p className="text-base font-medium">Paused</p>
              <button
                type="button"
                onClick={() => { setMode('playing'); rootRef.current?.focus(); }}
                className="mono rounded-full bg-[var(--violet)] px-6 py-2.5 text-white"
              >
                Resume
              </button>
            </div>
          )}

          {mode === 'over' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[var(--bg)]/85 p-4 text-center backdrop-blur-sm">
              <div>
                <p className="serif text-2xl sm:text-3xl text-[var(--violet)]">
                  Nice run, {score} {score === 1 ? 'point' : 'points'}
                </p>
                <p className="mono mt-1 text-[var(--ink-muted)]">Best {best}</p>
              </div>
              <button
                type="button"
                onClick={startGame}
                data-cursor="Play"
                className="mono rounded-full bg-[var(--violet)] px-6 py-2.5 text-white transition-transform hover:scale-105"
              >
                Try again
              </button>
            </div>
          )}

          {/* 10-point fun fact toast overlay inside bottom of board (fades without taking layout space) */}
          <AnimatePresence>
            {toastOpen && (
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-x-2 bottom-2 z-20 rounded-xl border border-[var(--line)] bg-white/95 px-3 py-2 text-[11px] leading-snug text-[var(--ink)] shadow-md backdrop-blur-sm"
              >
                <span>Fun fact: built a hackathon problem-allocation app in 4h for 150+ players. </span>
                <a
                  href={`mailto:${email}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[var(--violet)] underline underline-offset-4"
                >
                  Say hi ↗
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Single-line hint directly below board */}
        <p style={{ maxWidth: boardPx }} className="mono mt-1 truncate whitespace-nowrap text-center text-[10px] tracking-[0.04em] text-[var(--ink-muted)]">
          Swipe, arrows or WASD - edges wrap
        </p>
      </div>

      {/* Screen reader live announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
