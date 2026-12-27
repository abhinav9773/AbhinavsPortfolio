import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import Matter from 'matter-js';

const { Bodies, Body, Composite, Engine, Events, Mouse, MouseConstraint, Query } = Matter;

const CATEGORIES = {
  Frontend: {
    label: 'Frontend',
    swatch: 'linear-gradient(135deg, #C9C1FF, #8B7CFF)',
    light: '#C9C1FF',
    mid: '#A89DFF',
    shade: '#8B7CFF',
    rim: 'rgba(235, 230, 255, 0.85)',
    shadow: 'rgba(139, 124, 255, 0.28)',
    glow: 'rgba(139, 124, 255, 0.42)',
    text: '#1E1630',
    textShadow: 'rgba(255, 255, 255, 0.35)',
  },
  Backend: {
    label: 'Backend',
    swatch: 'linear-gradient(135deg, #FFCCE0, #FF8FB8)',
    light: '#FFCCE0',
    mid: '#FFACC9',
    shade: '#FF8FB8',
    rim: 'rgba(255, 235, 244, 0.88)',
    shadow: 'rgba(255, 143, 184, 0.28)',
    glow: 'rgba(255, 143, 184, 0.42)',
    text: '#1E1630',
    textShadow: 'rgba(255, 255, 255, 0.35)',
  },
  Database: {
    label: 'Database',
    swatch: 'linear-gradient(135deg, #C4F6EC, #6FE3D0)',
    light: '#C4F6EC',
    mid: '#97ECDD',
    shade: '#6FE3D0',
    rim: 'rgba(230, 252, 247, 0.88)',
    shadow: 'rgba(111, 227, 208, 0.28)',
    glow: 'rgba(111, 227, 208, 0.42)',
    text: '#1E1630',
    textShadow: 'rgba(255, 255, 255, 0.35)',
  },
  'AI / Tools': {
    label: 'AI / Tools',
    swatch: 'linear-gradient(135deg, #FFE2CC, #FFB98A)',
    light: '#FFE2CC',
    mid: '#FFCEA9',
    shade: '#FFB98A',
    rim: 'rgba(255, 242, 232, 0.88)',
    shadow: 'rgba(255, 185, 138, 0.28)',
    glow: 'rgba(255, 185, 138, 0.44)',
    text: '#1E1630',
    textShadow: 'rgba(255, 255, 255, 0.35)',
  },
};

const ACCENT_STYLES = {
  Plum: {
    light: '#6A4BC0',
    mid: '#52369B',
    shade: '#3A2470',
    rim: 'rgba(201, 193, 255, 0.55)',
    shadow: 'rgba(58, 36, 112, 0.28)',
    glow: 'rgba(106, 75, 192, 0.44)',
    text: '#FFFFFF',
    textShadow: 'rgba(20, 10, 45, 0.4)',
  },
  Cream: {
    light: '#FFFFFF',
    mid: '#F8F4FD',
    shade: '#EFE9FB',
    rim: 'rgba(255, 255, 255, 0.95)',
    shadow: 'rgba(185, 167, 245, 0.28)',
    glow: 'rgba(139, 124, 255, 0.34)',
    text: '#1E1630',
    textShadow: 'rgba(255, 255, 255, 0.45)',
  },
};

const SKILL_CATEGORY = {
  React: 'Frontend',
  JavaScript: 'Frontend',
  Tailwind: 'Frontend',
  'Three.js': 'Frontend',
  'Framer Motion': 'Frontend',
  'Node.js': 'Backend',
  Express: 'Backend',
  REST: 'Backend',
  MongoDB: 'Database',
  ChromaDB: 'Database',
  RAG: 'AI / Tools',
  Git: 'AI / Tools',
  Postman: 'AI / Tools',
  Vercel: 'AI / Tools',
  Render: 'AI / Tools',
};

// One deep plum accent ball and one cream-white accent ball
const SKILL_ACCENT_OVERRIDE = {
  'Three.js': 'Plum',
  'Framer Motion': 'Cream',
};

const FLOOR_MARGIN = 16;
const WALL_THICKNESS = 140;
const CEILING_OFFSET = 520;

let sharedGrainCanvas = null;
function getGrainCanvas() {
  if (sharedGrainCanvas) return sharedGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const g = c.getContext('2d');
  if (g) {
    const img = g.createImageData(96, 96);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 20;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = Math.floor(Math.random() * 14);
    }
    g.putImageData(img, 0, 0);
  }
  sharedGrainCanvas = c;
  return c;
}

// Pre-render each soft-3D sphere sprite once per (styleKey, radius, dpr)
function buildSphereSprite(style, r, dpr) {
  const pad = 4;
  const cssSize = (r + pad) * 2;
  const off = document.createElement('canvas');
  off.width = Math.round(cssSize * dpr);
  off.height = Math.round(cssSize * dpr);
  const octx = off.getContext('2d');
  if (!octx) return off;

  octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = r + pad;
  const cy = r + pad;
  octx.translate(cx, cy);

  octx.save();
  octx.beginPath();
  octx.arc(0, 0, r, 0, Math.PI * 2);
  octx.clip();

  // 1. Offset upper-left radial gradient base (-0.35r, -0.4r)
  const baseGrad = octx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.06, r * 0.12, r * 0.15, r * 1.32);
  baseGrad.addColorStop(0, style.light);
  baseGrad.addColorStop(0.54, style.mid);
  baseGrad.addColorStop(1, style.shade);
  octx.fillStyle = baseGrad;
  octx.fillRect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4);

  // 2. Subtle ~3% grain texture to avoid radial gradient banding
  const grain = getGrainCanvas();
  const pattern = octx.createPattern(grain, 'repeat');
  if (pattern) {
    octx.globalAlpha = 0.032;
    octx.fillStyle = pattern;
    octx.fillRect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4);
    octx.globalAlpha = 1;
  }

  // 3. Soft specular highlight in upper-left
  const spec = octx.createRadialGradient(-r * 0.35, -r * 0.4, 1, -r * 0.35, -r * 0.4, r * 0.56);
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
  spec.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
  octx.fillStyle = spec;
  octx.beginPath();
  octx.arc(0, 0, r, 0, Math.PI * 2);
  octx.fill();

  // 4. Thin inner rim light on lower-right edge
  const rimGrad = octx.createLinearGradient(-r, -r, r, r);
  rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  rimGrad.addColorStop(0.68, 'rgba(255, 255, 255, 0)');
  rimGrad.addColorStop(1, style.rim);
  octx.strokeStyle = rimGrad;
  octx.lineWidth = Math.max(2, r * 0.055);
  octx.beginPath();
  octx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
  octx.stroke();

  octx.restore();

  // Crisp subtle outer boundary
  octx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  octx.lineWidth = 1;
  octx.beginPath();
  octx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
  octx.stroke();

  return off;
}

function computeBallRadii(skills, width, height) {
  const weights = skills.map((label) => 0.82 + Math.min(0.36, label.length * 0.028));
  const sumW2 = weights.reduce((acc, w) => acc + w * w, 0);
  const baseR = Math.sqrt((0.40 * width * height) / (Math.PI * sumW2));
  const maxR = Math.max(44, Math.min(width, height) * 0.24);
  return weights.map((w) => Math.round(Math.max(36, Math.min(maxR, baseR * w))));
}

function createWalls(width, height) {
  const floorY = height - FLOOR_MARGIN + WALL_THICKNESS / 2;
  const ceilingY = -CEILING_OFFSET - WALL_THICKNESS / 2;
  const wallH = height + CEILING_OFFSET + WALL_THICKNESS * 2;
  const wallMidY = (height - CEILING_OFFSET) / 2;
  const opts = { isStatic: true, friction: 0.25, restitution: 0.45 };
  return [
    Bodies.rectangle(width / 2, floorY, width + WALL_THICKNESS * 2, WALL_THICKNESS, opts),
    Bodies.rectangle(width / 2, ceilingY, width + WALL_THICKNESS * 2, WALL_THICKNESS, opts),
    Bodies.rectangle(-WALL_THICKNESS / 2, wallMidY, WALL_THICKNESS, wallH, opts),
    Bodies.rectangle(width + WALL_THICKNESS / 2, wallMidY, WALL_THICKNESS, wallH, opts),
  ];
}

function drawScene(ctx, width, height, balls, hoveredId, activeCategory, sparkles, nowMs, spriteCache, dpr) {
  ctx.clearRect(0, 0, width, height);

  // Visible glass floor line & soft contact shadow
  const floorY = height - FLOOR_MARGIN;
  const floorGlow = ctx.createLinearGradient(0, floorY - 28, 0, height);
  floorGlow.addColorStop(0, 'rgba(30, 22, 48, 0)');
  floorGlow.addColorStop(0.68, 'rgba(42, 27, 77, 0.08)');
  floorGlow.addColorStop(1, 'rgba(42, 27, 77, 0.02)');
  ctx.fillStyle = floorGlow;
  ctx.fillRect(0, floorY - 28, width, 28 + FLOOR_MARGIN);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(22, floorY);
  ctx.lineTo(width - 22, floorY);
  ctx.stroke();

  // Floor contact shadows in each ball's own hue (drawn beneath spheres)
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    const { category, style, skillRadius } = b.plugin;
    const dimmed = activeCategory && category !== activeCategory;
    const distFromFloor = Math.max(0, floorY - (b.position.y + skillRadius));
    if (distFromFloor < skillRadius * 2.2) {
      const proximity = 1 - distFromFloor / (skillRadius * 2.2);
      ctx.save();
      ctx.globalAlpha = (dimmed ? 0.25 : 1) * 0.45 * proximity;
      ctx.fillStyle = style.shadow;
      ctx.beginPath();
      ctx.ellipse(b.position.x, floorY + 1, skillRadius * (0.62 + proximity * 0.22), Math.max(3, skillRadius * 0.12), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Draw pre-rendered sphere sprites + upright labels
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    const { skillLabel, category, styleKey, style, skillRadius, hoverScale = 1 } = b.plugin;
    const isHovered = b.id === hoveredId;
    const dimmed = activeCategory && category !== activeCategory;
    const highlighted = activeCategory && category === activeCategory;
    const r = skillRadius * hoverScale * (highlighted ? 1.03 : 1);
    const { x, y } = b.position;

    const cacheKey = `${styleKey}_${skillRadius}_${dpr}`;
    let sprite = spriteCache.get(cacheKey);
    if (!sprite) {
      sprite = buildSphereSprite(style, skillRadius, dpr);
      spriteCache.set(cacheKey, sprite);
    }

    ctx.save();
    ctx.globalAlpha = dimmed ? 0.34 : 1;
    ctx.translate(x, y);

    // Hovered ring pulse
    if (isHovered) {
      const ringPulse = 1.08 + Math.sin(nowMs * 0.008) * 0.05;
      ctx.strokeStyle = style.glow;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * ringPulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Soft ambient glow shadow behind sphere (stronger on hover)
    ctx.save();
    ctx.shadowColor = isHovered || highlighted ? style.glow : style.shadow;
    ctx.shadowBlur = isHovered || highlighted ? 28 : 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = isHovered ? 10 : 5;

    const pad = 4;
    const scaleFactor = r / skillRadius;
    const drawHalf = (skillRadius + pad) * scaleFactor;
    ctx.drawImage(sprite, -drawHalf, -drawHalf, drawHalf * 2, drawHalf * 2);
    ctx.restore();

    // Upright, centred, legible label
    const labelScale = isHovered ? 1.07 : 1;
    const fontSize = Math.max(11, Math.min(18, r * 0.24 * labelScale));
    ctx.fillStyle = style.text;
    ctx.font = `600 ${fontSize}px "Space Grotesk", sans-serif`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.02em';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = style.textShadow;
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
    ctx.fillText(skillLabel, 0, 1, r * 1.72);

    ctx.restore();
  }

  // Collision sparkle bursts
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const sp = sparkles[i];
    const age = (nowMs - sp.born) / sp.life;
    if (age >= 1) {
      sparkles.splice(i, 1);
      continue;
    }
    const alpha = 1 - age;
    const dist = sp.speed * age;
    const sx = sp.x + Math.cos(sp.angle) * dist;
    const sy = sp.y + Math.sin(sp.angle) * dist;
    const size = sp.size * (1 - age * 0.5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export default function SkillsPit({ skills }) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const activeCategoryRef = useRef(null);
  const shakeHandlerRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState(null);

  const legend = useMemo(() => {
    const counts = {};
    for (const s of skills) {
      const cat = SKILL_CATEGORY[s] || 'AI / Tools';
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return Object.values(CATEGORIES).map((cat) => ({
      ...cat,
      count: counts[cat.label] || 0,
    }));
  }, [skills]);

  useEffect(() => {
    activeCategoryRef.current = activeCategory;
  }, [activeCategory]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const spriteCache = new Map();
    let width = container.clientWidth || 340;
    let height = container.clientHeight || 480;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let mouse = null;

    const syncCanvasSize = () => {
      width = container.clientWidth || 340;
      height = container.clientHeight || 480;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mouse) mouse.pixelRatio = dpr;
    };
    syncCanvasSize();

    const engine = Engine.create({
      gravity: { x: 0, y: 1, scale: 0.001 },
    });

    let walls = createWalls(width, height);
    Composite.add(engine.world, walls);

    const balls = [];
    const sparkles = [];
    const spawnTimers = [];
    let hasDropped = false;

    const makeBall = (label, radius, x, y) => {
      const category = SKILL_CATEGORY[label] || 'AI / Tools';
      const accentKey = SKILL_ACCENT_OVERRIDE[label];
      const styleKey = accentKey || category;
      const style = accentKey ? ACCENT_STYLES[accentKey] : CATEGORIES[category];
      const body = Bodies.circle(x, y, radius, {
        restitution: 0.56,
        friction: 0.18,
        frictionAir: 0.01,
        density: 0.002,
      });
      body.plugin = {
        skillLabel: label,
        category,
        styleKey,
        style,
        skillRadius: radius,
        hoverScale: 1,
      };
      return body;
    };

    // Reduced motion: pre-settled static pile with no ongoing simulation loop
    if (prefersReduced) {
      const radii = computeBallRadii(skills, width, height);
      const cols = Math.max(3, Math.floor(width / 150));
      skills.forEach((label, i) => {
        const r = radii[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = ((col + 0.5) / cols) * (width - 80) + 40 + ((i % 2) * 14 - 7);
        const y = height - FLOOR_MARGIN - r - 12 - row * (r * 1.8);
        balls.push(makeBall(label, r, x, y));
      });
      Composite.add(engine.world, balls);
      for (let step = 0; step < 220; step++) {
        Engine.update(engine, 1000 / 60);
      }
      drawScene(ctx, width, height, balls, null, activeCategoryRef.current, sparkles, 0, spriteCache, dpr);

      const ro = new ResizeObserver(() => {
        syncCanvasSize();
        Composite.remove(engine.world, walls);
        walls = createWalls(width, height);
        Composite.add(engine.world, walls);
        const nextRadii = computeBallRadii(skills, width, height);
        balls.forEach((b, idx) => {
          const oldR = b.plugin.skillRadius;
          const newR = nextRadii[idx];
          if (oldR > 0 && newR !== oldR) {
            Body.scale(b, newR / oldR, newR / oldR);
            b.plugin.skillRadius = newR;
          }
          Body.setPosition(b, {
            x: Math.min(width - newR - 4, Math.max(newR + 4, b.position.x)),
            y: Math.min(height - FLOOR_MARGIN - newR, b.position.y),
          });
        });
        drawScene(ctx, width, height, balls, null, activeCategoryRef.current, sparkles, 0, spriteCache, dpr);
      });
      ro.observe(container);

      return () => {
        ro.disconnect();
        spriteCache.clear();
        Composite.clear(engine.world, false);
        Engine.clear(engine);
      };
    }

    // Properly configure Matter.Mouse with DPR pixelRatio and strip wheel + default touch listeners
    mouse = Mouse.create(canvas);
    mouse.pixelRatio = dpr;
    mouse.element.removeEventListener('wheel', mouse.mousewheel);
    mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
    mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
    mouse.element.removeEventListener('touchmove', mouse.mousemove);
    mouse.element.removeEventListener('touchstart', mouse.mousedown);
    mouse.element.removeEventListener('touchend', mouse.mouseup);

    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.16,
        damping: 0.18,
        render: { visible: false },
      },
    });
    Composite.add(engine.world, mouseConstraint);

    const pointer = {
      active: false,
      x: -999,
      y: -999,
      vx: 0,
      vy: 0,
      speed: 0,
      hoveredId: null,
    };

    let touchPressTimer = null;
    let touchState = null;

    const getLocalPos = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * width,
        y: ((clientY - rect.top) / rect.height) * height,
      };
    };

    const syncCursorHint = (px, py) => {
      const hits = Query.point(balls, { x: px, y: py });
      const hit = hits.length ? hits[hits.length - 1] : null;
      pointer.hoveredId = hit ? hit.id : null;
      if (mouseConstraint.body || hit) {
        canvas.setAttribute('data-cursor', 'Drag');
      } else {
        canvas.setAttribute('data-cursor', 'Push');
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const pos = getLocalPos(e.clientX, e.clientY);
      const dx = pointer.active ? pos.x - pointer.x : 0;
      const dy = pointer.active ? pos.y - pointer.y : 0;
      pointer.vx = dx;
      pointer.vy = dy;
      pointer.speed = Math.hypot(dx, dy);
      pointer.x = pos.x;
      pointer.y = pos.y;
      pointer.active = true;
      mouse.position.x = pos.x;
      mouse.position.y = pos.y;
      syncCursorHint(pos.x, pos.y);
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.speed = 0;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.hoveredId = null;
      canvas.removeAttribute('data-cursor');
    };

    const onTouchStart = (e) => {
      const t = e.touches[0];
      if (!t) return;
      const pos = getLocalPos(t.clientX, t.clientY);
      touchState = {
        id: t.identifier,
        startX: t.clientX,
        startY: t.clientY,
        localX: pos.x,
        localY: pos.y,
        dragging: false,
        cancelled: false,
      };
      clearTimeout(touchPressTimer);
      touchPressTimer = setTimeout(() => {
        if (!touchState || touchState.cancelled) return;
        const hits = Query.point(balls, { x: touchState.localX, y: touchState.localY });
        if (hits.length) {
          touchState.dragging = true;
          mouse.position.x = touchState.localX;
          mouse.position.y = touchState.localY;
          mouse.button = 0;
        }
      }, 160);
    };

    const onTouchMove = (e) => {
      if (!touchState) return;
      const t = Array.from(e.touches).find((item) => item.identifier === touchState.id);
      if (!t) return;
      const dy = Math.abs(t.clientY - touchState.startY);
      const dx = Math.abs(t.clientX - touchState.startX);

      if (!touchState.dragging) {
        if (dy > 10 || dx > 14) {
          touchState.cancelled = true;
          clearTimeout(touchPressTimer);
        }
        return;
      }

      e.preventDefault();
      const pos = getLocalPos(t.clientX, t.clientY);
      mouse.position.x = pos.x;
      mouse.position.y = pos.y;
    };

    const onTouchEnd = () => {
      clearTimeout(touchPressTimer);
      if (touchState && !touchState.dragging && !touchState.cancelled) {
        const hits = Query.point(balls, { x: touchState.localX, y: touchState.localY });
        for (const b of hits) {
          Body.setVelocity(b, {
            x: b.velocity.x + (Math.random() - 0.5) * 6,
            y: b.velocity.y - 10,
          });
        }
      }
      if (touchState?.dragging) {
        mouse.button = -1;
      }
      touchState = null;
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: true });

    const onBeforeUpdate = () => {
      if (!pointer.active || mouseConstraint.body) return;
      const speed = pointer.speed;
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        const r = b.plugin.skillRadius;
        const R = 1.4 * r + 60;
        const dx = b.position.x - pointer.x;
        const dy = b.position.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.5 && dist < R) {
          const falloff = 1 - dist / R;
          const massNorm = Math.max(0.75, Math.min(1.4, 24 / Math.max(8, b.mass)));
          const push = (0.45 + Math.min(speed, 48) * 0.26) * falloff * massNorm;
          const nvx = b.velocity.x + (dx / dist) * push + pointer.vx * 0.08 * falloff;
          const nvy = b.velocity.y + (dy / dist) * push + pointer.vy * 0.08 * falloff;
          const mag = Math.hypot(nvx, nvy);
          const clamp = 26;
          Body.setVelocity(b, mag > clamp ? { x: (nvx / mag) * clamp, y: (nvy / mag) * clamp } : { x: nvx, y: nvy });
        }
      }
      pointer.speed *= 0.78;
      pointer.vx *= 0.78;
      pointer.vy *= 0.78;
    };
    Events.on(engine, 'beforeUpdate', onBeforeUpdate);

    const onCollisionStart = (event) => {
      const now = performance.now();
      for (const pair of event.pairs) {
        const { bodyA, bodyB } = pair;
        if (bodyA.isStatic && bodyB.isStatic) continue;
        const rvx = bodyA.velocity.x - bodyB.velocity.x;
        const rvy = bodyA.velocity.y - bodyB.velocity.y;
        const impact = Math.hypot(rvx, rvy);
        if (impact < 4.2) continue;

        const contact = pair.collision.supports?.[0];
        const cx = contact ? contact.x : (bodyA.position.x + bodyB.position.x) / 2;
        const cy = contact ? contact.y : (bodyA.position.y + bodyB.position.y) / 2;
        const color = (!bodyA.isStatic && bodyA.plugin?.style?.shade) || (!bodyB.isStatic && bodyB.plugin?.style?.shade) || '#C9C1FF';

        const count = Math.min(6, Math.floor(impact / 2));
        for (let k = 0; k < count; k++) {
          if (sparkles.length > 48) break;
          sparkles.push({
            x: cx,
            y: cy,
            angle: Math.random() * Math.PI * 2,
            speed: 18 + Math.random() * 26,
            size: 2.2 + Math.random() * 2,
            born: now,
            life: 360,
            color,
          });
        }
      }
    };
    Events.on(engine, 'collisionStart', onCollisionStart);

    const triggerDrop = () => {
      if (hasDropped) return;
      hasDropped = true;
      const radii = computeBallRadii(skills, width, height);
      skills.forEach((label, i) => {
        const timer = setTimeout(() => {
          const r = radii[i];
          const lane = (i % 5) / 4;
          const jitter = (Math.random() - 0.5) * Math.min(90, width * 0.14);
          const x = Math.min(width - r - 12, Math.max(r + 12, r + 24 + lane * Math.max(40, width - r * 2 - 48) + jitter));
          const y = -r - 24 - (i % 3) * 42;
          const ball = makeBall(label, r, x, y);
          Body.setVelocity(ball, { x: (Math.random() - 0.5) * 1.6, y: 1.8 });
          balls.push(ball);
          Composite.add(engine.world, ball);
        }, i * 55);
        spawnTimers.push(timer);
      });
    };

    let inView = false;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now) => {
      if (!inView) {
        rafId = 0;
        return;
      }
      const dt = Math.min(now - lastTime, 1000 / 30);
      lastTime = now;

      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        const target = b.id === pointer.hoveredId ? 1.06 : 1;
        b.plugin.hoverScale += (target - b.plugin.hoverScale) * 0.2;
      }

      Engine.update(engine, dt);
      drawScene(ctx, width, height, balls, pointer.hoveredId, activeCategoryRef.current, sparkles, now, spriteCache, dpr);
      rafId = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (!rafId && inView) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      }
    };

    shakeHandlerRef.current = () => {
      if (prefersReduced || !balls.length) return;
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        Body.setVelocity(b, {
          x: (Math.random() - 0.5) * 18,
          y: -(10 + Math.random() * 11),
        });
        Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.14);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          triggerDrop();
          startLoop();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const ro = new ResizeObserver(() => {
      syncCanvasSize();
      Composite.remove(engine.world, walls);
      walls = createWalls(width, height);
      Composite.add(engine.world, walls);
      const nextRadii = computeBallRadii(skills, width, height);
      balls.forEach((b, idx) => {
        const oldR = b.plugin.skillRadius;
        const newR = nextRadii[idx];
        if (oldR > 0 && newR !== oldR) {
          Body.scale(b, newR / oldR, newR / oldR);
          b.plugin.skillRadius = newR;
        }
        Body.setPosition(b, {
          x: Math.min(width - newR - 4, Math.max(newR + 4, b.position.x)),
          y: Math.min(height - FLOOR_MARGIN - newR, b.position.y),
        });
      });
      drawScene(ctx, width, height, balls, pointer.hoveredId, activeCategoryRef.current, sparkles, performance.now(), spriteCache, dpr);
    });
    ro.observe(container);

    return () => {
      shakeHandlerRef.current = null;
      inView = false;
      cancelAnimationFrame(rafId);
      clearTimeout(touchPressTimer);
      spawnTimers.forEach(clearTimeout);
      io.disconnect();
      ro.disconnect();
      Events.off(engine, 'beforeUpdate', onBeforeUpdate);
      Events.off(engine, 'collisionStart', onCollisionStart);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
      canvas.removeAttribute('data-cursor');
      spriteCache.clear();
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, [skills, prefersReduced]);

  return (
    <div className="mt-8">
      {/* Category legend & pit toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-white/55 px-3 py-2.5 shadow-[0_6px_24px_rgba(42,27,77,0.05)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter highlight by skill category">
          {legend.map((cat) => {
            const isSelected = activeCategory === cat.label;
            return (
              <button
                key={cat.label}
                type="button"
                aria-pressed={isSelected}
                onMouseEnter={() => setActiveCategory(cat.label)}
                onMouseLeave={() => setActiveCategory(null)}
                onFocus={() => setActiveCategory(cat.label)}
                onBlur={() => setActiveCategory(null)}
                onClick={() => setActiveCategory((prev) => (prev === cat.label ? null : cat.label))}
                style={
                  isSelected
                    ? { background: `linear-gradient(135deg, ${cat.light}88, rgba(255,255,255,0.92))` }
                    : undefined
                }
                className={`mono inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] transition-all ${
                  isSelected
                    ? 'border-[var(--violet)] text-[var(--ink)] shadow-[0_4px_14px_rgba(102,68,235,0.16)]'
                    : 'border-[var(--line)] bg-white/80 text-[var(--ink-muted)] hover:border-[var(--violet)] hover:bg-white hover:text-[var(--ink)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ background: cat.swatch, boxShadow: `0 0 0 1px rgba(30,22,48,0.08), inset 0 1px 1px rgba(255,255,255,0.8)` }}
                  className="h-3 w-3 rounded-full"
                />
                <span>{cat.label}</span>
                <span className="rounded-full bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink)]">
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {!prefersReduced && (
          <button
            type="button"
            onClick={() => shakeHandlerRef.current?.()}
            className="mono inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full border border-[var(--line)] bg-white/85 px-4 py-1.5 text-[11px] text-[var(--ink)] transition-all hover:border-[var(--violet)] hover:bg-[var(--violet)] hover:text-white active:scale-[0.98] sm:self-auto"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2.5 8a5.5 5.5 0 0 1 9.55-3.7M13.5 8a5.5 5.5 0 0 1-9.55 3.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M12.5 2.2v2.4H10.1M3.5 13.8v-2.4h2.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Toss spheres
          </button>
        )}
      </div>

      {/* Glass bucket container with animated pastel rim */}
      <div className="card-grad-border mt-4 rounded-[2rem] p-[1.5px] shadow-[0_22px_55px_rgba(42,27,77,0.10)]">
        <div
          ref={containerRef}
          style={{
            background: 'linear-gradient(145deg, rgba(242, 235, 254, 0.94) 0%, rgba(252, 236, 246, 0.90) 100%)',
          }}
          className="relative h-[56svh] min-h-[390px] w-full overflow-hidden rounded-[calc(2rem-1.5px)] shadow-[inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-md sm:h-[62svh] sm:min-h-[430px] md:h-[74vh] md:min-h-[540px]"
        >
        {/* Subtle corner metadata inside bucket */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-4 z-20 flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[var(--ink-muted)]"
        >
          <span className="mono">{prefersReduced ? 'Static toolkit pile' : 'Interactive physics pit'}</span>
          <span className="mono hidden sm:inline">{skills.length} spheres · sweep or drag</span>
        </div>

        {/* Faint dot grid & blurred colour blobs */}
        <div
          aria-hidden="true"
          style={{
            backgroundImage: 'radial-gradient(rgba(30, 22, 48, 0.12) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
          className="pointer-events-none absolute inset-0 z-0 opacity-60"
        />
        <div
          aria-hidden="true"
          style={{ background: 'radial-gradient(circle, rgba(185, 167, 245, 0.48), transparent 70%)' }}
          className="pointer-events-none absolute -left-16 -top-16 z-0 h-64 w-64 rounded-full blur-3xl"
        />
        <div
          aria-hidden="true"
          style={{ background: 'radial-gradient(circle, rgba(247, 168, 208, 0.44), transparent 70%)' }}
          className="pointer-events-none absolute -bottom-16 right-8 z-0 h-72 w-72 rounded-full blur-3xl"
        />
        <div
          aria-hidden="true"
          style={{ background: 'radial-gradient(circle, rgba(61, 219, 194, 0.28), transparent 70%)' }}
          className="pointer-events-none absolute right-1/3 top-1/4 z-0 h-56 w-56 rounded-full blur-3xl"
        />

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ touchAction: 'pan-y' }}
          className="relative z-10 block h-full w-full"
        />

        {/* Thin inner glass rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[2rem] ring-1 ring-inset ring-white/70"
        />

        <ul className="sr-only pointer-events-none">
          {skills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
        </div>
      </div>
    </div>
  );
}
