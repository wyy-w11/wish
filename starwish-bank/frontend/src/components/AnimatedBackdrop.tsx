import { useEffect, useRef } from 'react';
import type { VisualStyle } from '../theme';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  rot: number;
  vrot: number;
  hue: string;
}

/** 全屏 60fps HTML5 Canvas 气派动态特效背景引擎（科幻星网跃迁 / 极光萤火 / 水墨飞枫 / 森林流光 / 软萌泡泡 / 潮玩几何） */
export default function AnimatedBackdrop({ styleId }: { styleId: VisualStyle }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const palettes: Record<VisualStyle, string[]> = {
      scifi: ['#38bdf8', '#22d3ee', '#818cf8', '#c084fc'],
      dream: ['#e879f9', '#c084fc', '#f472b6', '#fbbf24'],
      guofeng: ['#b91c1c', '#d97706', '#92400e', '#ea580c'],
      fresh: ['#10b981', '#34d399', '#38bdf8', '#84cc16'],
      kawaii: ['#f472b6', '#38bdf8', '#fbbf24', '#c084fc'],
      pop: ['#8b5cf6', '#f97316', '#ec4899', '#06b6d4'],
    };
    const cols = palettes[styleId];
    const count = styleId === 'scifi' ? 78 : styleId === 'dream' ? 68 : 48;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: styleId === 'guofeng' || styleId === 'fresh' ? 0.5 + Math.random() * 0.9 : (Math.random() - 0.5) * 1.1,
      vy: styleId === 'kawaii' ? -(0.35 + Math.random() * 0.7) : styleId === 'guofeng' || styleId === 'fresh' ? 0.45 + Math.random() * 0.85 : (Math.random() - 0.5) * 1.1,
      r: styleId === 'kawaii' ? 6 + Math.random() * 14 : styleId === 'guofeng' || styleId === 'fresh' ? 6 + Math.random() * 7 : 1.8 + Math.random() * 3.2,
      a: 0.25 + Math.random() * 0.55,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.04,
      hue: cols[i % cols.length],
    }));

    // 科幻/梦幻流星数组
    const meteors = Array.from({ length: 4 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.6,
      len: 110 + Math.random() * 120,
      speed: 7 + Math.random() * 6,
      alpha: 0.5 + Math.random() * 0.4,
    }));

    let tick = 0;

    const draw = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, w, h);

      // 1. 全屏呼吸极光光幕（科幻 / 梦幻 / 潮玩）
      if (styleId === 'scifi' || styleId === 'dream' || styleId === 'pop') {
        const g1 = ctx.createRadialGradient(
          w * (0.25 + Math.sin(tick) * 0.12), h * (0.25 + Math.cos(tick * 0.8) * 0.1), 20,
          w * 0.3, h * 0.3, w * 0.55
        );
        g1.addColorStop(0, styleId === 'scifi' ? 'rgba(14,165,233,0.18)' : styleId === 'dream' ? 'rgba(217,70,239,0.20)' : 'rgba(139,92,246,0.12)');
        g1.addColorStop(1, 'transparent');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(
          w * (0.78 + Math.cos(tick * 0.9) * 0.1), h * (0.72 + Math.sin(tick * 0.7) * 0.1), 20,
          w * 0.75, h * 0.75, w * 0.5
        );
        g2.addColorStop(0, styleId === 'scifi' ? 'rgba(124,58,237,0.20)' : styleId === 'dream' ? 'rgba(56,189,248,0.16)' : 'rgba(249,115,22,0.12)');
        g2.addColorStop(1, 'transparent');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. 科幻 / 潮玩：全屏星际粒子连线网络（Cyber Constellation Mesh）
      if (styleId === 'scifi' || styleId === 'pop') {
        const maxDist = styleId === 'scifi' ? 145 : 120;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const d = Math.hypot(dx, dy);
            if (d < maxDist) {
              ctx.beginPath();
              ctx.strokeStyle = styleId === 'scifi'
                ? `rgba(56, 189, 248, ${(1 - d / maxDist) * 0.28})`
                : `rgba(139, 92, 246, ${(1 - d / maxDist) * 0.16})`;
              ctx.lineWidth = 1;
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.stroke();
            }
          }
        }
      }

      // 3. 科幻 / 梦幻：高速流光流星划过全屏
      if (styleId === 'scifi' || styleId === 'dream') {
        for (const m of meteors) {
          m.x += m.speed;
          m.y += m.speed * 0.38;
          if (m.x - m.len > w || m.y - m.len > h) {
            m.x = -Math.random() * 300;
            m.y = Math.random() * h * 0.65;
          }
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.len, m.y - m.len * 0.38);
          grad.addColorStop(0, styleId === 'scifi' ? 'rgba(186,230,253,0.95)' : 'rgba(245,208,254,0.95)');
          grad.addColorStop(1, 'transparent');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.len, m.y - m.len * 0.38);
          ctx.stroke();
        }
      }

      // 4. 更新并绘制每个主题专属粒子
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.x > w + 30) p.x = -25;
        if (p.x < -30) p.x = w + 25;
        if (p.y > h + 30) p.y = -25;
        if (p.y < -30) p.y = h + 25;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.a;

        if (styleId === 'guofeng' || styleId === 'fresh') {
          // 矢量风吹飘落树叶 / 红枫花瓣
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (styleId === 'kawaii') {
          // 柔和糖果玻璃泡泡
          ctx.strokeStyle = p.hue;
          ctx.lineWidth = 1.6;
          ctx.fillStyle = p.hue + '28';
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          // 发光科技星点 / 魔法萤火虫
          ctx.shadowBlur = styleId === 'scifi' || styleId === 'dream' ? 14 : 6;
          ctx.shadowColor = p.hue;
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [styleId]);

  return <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
