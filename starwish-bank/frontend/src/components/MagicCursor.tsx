import { useEffect, useRef } from 'react';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'star' | 'dot';
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

const COLORS = ['#fbbf24', '#fde047', '#38bdf8', '#f472b6', '#c084fc', '#ffffff'];

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const outerX = Math.cos(angle) * r;
    const outerY = Math.sin(angle) * r;
    const midAngle = angle + Math.PI / 4;
    const innerX = Math.cos(midAngle) * (r * 0.32);
    const innerY = Math.sin(midAngle) * (r * 0.32);
    if (i === 0) ctx.moveTo(outerX, outerY);
    else ctx.lineTo(outerX, outerY);
    ctx.lineTo(innerX, innerY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export default function MagicCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: Spark[] = [];
    const trail: TrailPoint[] = [];
    let rafId: number | null = null;
    let lastX = -999;
    let lastY = -999;

    const spawnSparks = (x: number, y: number, count: number, burst = false) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = burst ? 1.2 + Math.random() * 3.4 : 0.3 + Math.random() * 1.1;
        sparks.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (burst ? 0.6 : 0.25),
          size: burst ? 3.5 + Math.random() * 5.5 : 2.5 + Math.random() * 4.5,
          alpha: 1,
          decay: burst ? 0.022 + Math.random() * 0.018 : 0.026 + Math.random() * 0.02,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.16,
          shape: Math.random() > 0.3 ? 'star' : 'dot',
        });
      }
      if (sparks.length > 140) sparks.splice(0, sparks.length - 140);
    };

    const tick = () => {
      ctx.clearRect(0, 0, w, h);

      // 1. 绘制流光星河魔法棒拖尾丝带
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.065;
        if (trail[i].life <= 0) trail.splice(i, 1);
      }
      if (trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const ratio = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = `rgba(251, 191, 36, ${Math.max(0, p1.life * 0.55)})`;
          ctx.lineWidth = Math.max(1, ratio * 5.5 * p1.life);
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 10;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. 绘制闪烁星辰粒子
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.045;
        s.alpha -= s.decay;
        s.rotation += s.vRot;
        if (s.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 8;
        if (s.shape === 'star') {
          drawFourPointStar(ctx, s.x, s.y, s.size, s.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (sparks.length > 0 || trail.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const ensureLoop = () => {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist < 4) return;
      lastX = e.clientX;
      lastY = e.clientY;
      trail.push({ x: e.clientX, y: e.clientY, life: 1 });
      if (trail.length > 18) trail.shift();
      spawnSparks(e.clientX, e.clientY, dist > 20 ? 2 : 1, false);
      ensureLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      spawnSparks(e.clientX, e.clientY, 12, true);
      ensureLoop();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-[9999]" aria-hidden="true" />;
}
