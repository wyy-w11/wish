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

/** 全屏 60fps HTML5 Canvas 风景与卡通动态背景引擎（9 套主题，柔和低饱和度不干扰主页面阅读） */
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
      ink: ['#57534e', '#78716c', '#44403c', '#a8a29e'],
      mecha: ['#f59e0b', '#38bdf8', '#fb923c', '#60a5fa'],
      minimal: ['#94a3b8', '#38bdf8', '#cbd5e1', '#fbbf24'],
    };
    const cols = palettes[styleId];
    const count = styleId === 'scifi' || styleId === 'mecha' ? 66 : styleId === 'dream' ? 58 : styleId === 'minimal' ? 26 : 42;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: styleId === 'guofeng' || styleId === 'fresh' || styleId === 'ink' ? 0.45 + Math.random() * 0.75 : (Math.random() - 0.5) * 0.9,
      vy: styleId === 'kawaii' ? -(0.3 + Math.random() * 0.6) : styleId === 'guofeng' || styleId === 'fresh' ? 0.4 + Math.random() * 0.75 : (Math.random() - 0.5) * 0.9,
      r: styleId === 'kawaii' ? 6 + Math.random() * 12 : styleId === 'guofeng' || styleId === 'fresh' ? 5 + Math.random() * 6 : 1.8 + Math.random() * 2.8,
      a: styleId === 'minimal' || styleId === 'ink' ? 0.16 + Math.random() * 0.24 : 0.22 + Math.random() * 0.42,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.03,
      hue: cols[i % cols.length],
    }));

    const meteors = Array.from({ length: 4 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.6,
      len: 100 + Math.random() * 110,
      speed: 6.5 + Math.random() * 5,
    }));

    // 底部卡通城际列车位置
    let trainX = -260;
    // 树荫漫步卡通小人位置
    let walkerX = -60;
    // 水墨飞鸟群
    const birds = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random() * w,
      y: h * (0.14 + i * 0.06),
      vx: 0.7 + Math.random() * 0.5,
      phase: i * 1.1,
    }));

    let tick = 0;

    // 柔和绘制齿轮（变形金刚机甲风）
    const drawGear = (cx: number, cy: number, outerR: number, teeth: number, angle: number, color: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? outerR : outerR - 9;
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, outerR * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    // 柔和绘制城际轻轨 / 卡通列车穿梭（kawaii / minimal / pop）
    const drawIntercityTrain = (yBase: number, bodyColor: string, accentColor: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      // 柔和轨道高架线
      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, yBase + 22);
      ctx.lineTo(w, yBase + 22);
      ctx.stroke();
      for (let px = 40; px < w; px += 120) {
        ctx.beginPath();
        ctx.moveTo(px, yBase + 22);
        ctx.lineTo(px, yBase + 46);
        ctx.stroke();
      }
      // 3 节卡通流线型列车
      for (let c = 0; c < 3; c++) {
        const cx = trainX - c * 82;
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.roundRect(cx, yBase, 74, 20, c === 0 ? [4, 14, 4, 4] : 5);
        ctx.fill();
        // 车窗
        ctx.fillStyle = '#ffffff';
        for (let wx = 10; wx < 56; wx += 16) {
          ctx.fillRect(cx + wx, yBase + 5, 10, 6);
        }
        // 车身色带
        ctx.fillStyle = accentColor;
        ctx.fillRect(cx + 2, yBase + 14, 70, 3);
      }
      ctx.restore();
    };

    const draw = () => {
      tick += 0.012;
      ctx.clearRect(0, 0, w, h);

      // 1. 全屏呼吸极光光幕（科幻 / 梦幻 / 潮玩 / 机甲）
      if (styleId === 'scifi' || styleId === 'dream' || styleId === 'pop' || styleId === 'mecha') {
        const g1 = ctx.createRadialGradient(
          w * (0.25 + Math.sin(tick) * 0.1), h * (0.25 + Math.cos(tick * 0.8) * 0.08), 20,
          w * 0.3, h * 0.3, w * 0.55
        );
        g1.addColorStop(0, styleId === 'scifi' ? 'rgba(14,165,233,0.16)' : styleId === 'dream' ? 'rgba(217,70,239,0.18)' : styleId === 'mecha' ? 'rgba(245,158,11,0.14)' : 'rgba(139,92,246,0.10)');
        g1.addColorStop(1, 'transparent');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(
          w * (0.78 + Math.cos(tick * 0.9) * 0.1), h * (0.72 + Math.sin(tick * 0.7) * 0.08), 20,
          w * 0.75, h * 0.75, w * 0.5
        );
        g2.addColorStop(0, styleId === 'scifi' ? 'rgba(124,58,237,0.18)' : styleId === 'dream' ? 'rgba(56,189,248,0.14)' : styleId === 'mecha' ? 'rgba(37,99,235,0.18)' : 'rgba(249,115,22,0.10)');
        g2.addColorStop(1, 'transparent');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. 专属风景与卡通动效层（全部保持柔和低透明度，绝不干扰主页面文字阅读）
      if (styleId === 'fresh') {
        // 树荫漫步风景：底部柔和山坡 + 摇曳树冠 + 漫步卡通小人
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.quadraticCurveTo(w * 0.25, h - 110, w * 0.55, h - 55);
        ctx.quadraticCurveTo(w * 0.82, h - 10, w, h - 85);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        // 树冠剪影
        [w * 0.14, w * 0.34, w * 0.72, w * 0.88].forEach((tx, idx) => {
          const sway = Math.sin(tick * 1.4 + idx) * 4;
          ctx.fillStyle = '#059669';
          ctx.fillRect(tx - 4, h - 110, 8, 55);
          ctx.beginPath();
          ctx.arc(tx + sway, h - 122, 34, 0, Math.PI * 2);
          ctx.arc(tx - 20 + sway, h - 106, 24, 0, Math.PI * 2);
          ctx.arc(tx + 20 + sway, h - 106, 24, 0, Math.PI * 2);
          ctx.fill();
        });
        // 树荫下漫步的卡通小人
        walkerX = walkerX > w + 50 ? -50 : walkerX + 0.85;
        const step = Math.sin(tick * 8) * 5;
        ctx.globalAlpha = 0.26;
        ctx.strokeStyle = '#047857';
        ctx.fillStyle = '#047857';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(walkerX, h - 52, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(walkerX, h - 46);
        ctx.lineTo(walkerX, h - 30);
        ctx.moveTo(walkerX, h - 30);
        ctx.lineTo(walkerX + step, h - 18);
        ctx.moveTo(walkerX, h - 30);
        ctx.lineTo(walkerX - step, h - 18);
        ctx.stroke();
        ctx.restore();
      } else if (styleId === 'kawaii' || styleId === 'minimal' || styleId === 'pop') {
        // 卡通城际轻轨穿梭
        trainX = trainX > w + 320 ? -280 : trainX + (styleId === 'minimal' ? 1.5 : 1.9);
        const yRail = h - 56;
        if (styleId === 'kawaii') drawIntercityTrain(yRail, '#f472b6', '#38bdf8', 0.22);
        else if (styleId === 'minimal') drawIntercityTrain(yRail, '#64748b', '#0ea5e9', 0.16);
        else drawIntercityTrain(yRail, '#8b5cf6', '#f97316', 0.18);
      } else if (styleId === 'ink') {
        // 水墨丹青：流动远山层峦 + 翩飞水墨小鸟
        ctx.save();
        ctx.globalAlpha = 0.11;
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 60) {
          const y = h - 95 - Math.sin(x * 0.004 + tick * 0.3) * 45 - Math.cos(x * 0.009) * 22;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 0.07;
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 60) {
          const y = h - 55 - Math.cos(x * 0.005 - tick * 0.2) * 32;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // 水墨飞鸟
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 1.6;
        for (const b of birds) {
          b.x = b.x > w + 30 ? -30 : b.x + b.vx;
          const flap = Math.sin(tick * 7 + b.phase) * 4;
          ctx.beginPath();
          ctx.moveTo(b.x - 8, b.y + flap);
          ctx.quadraticCurveTo(b.x - 3, b.y - 4, b.x, b.y);
          ctx.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 8, b.y + flap);
          ctx.stroke();
        }
        ctx.restore();
      } else if (styleId === 'mecha') {
        // 变形金刚机甲风：角落柔和旋转机械齿轮 + 扫描光线
        drawGear(w - 110, h - 105, 68, 12, tick * 0.6, 'rgba(245, 158, 11, 0.20)');
        drawGear(w - 205, h - 55, 42, 8, -tick * 0.9, 'rgba(56, 189, 248, 0.22)');
        drawGear(110, h - 90, 52, 10, tick * 0.5, 'rgba(56, 189, 248, 0.16)');
        // 能量扫描线
        const scanY = ((tick * 75) % (h + 120)) - 60;
        const sg = ctx.createLinearGradient(0, scanY - 30, 0, scanY + 30);
        sg.addColorStop(0, 'transparent');
        sg.addColorStop(0.5, 'rgba(56, 189, 248, 0.10)');
        sg.addColorStop(1, 'transparent');
        ctx.fillStyle = sg;
        ctx.fillRect(0, scanY - 30, w, 60);
      }

      // 3. 科幻 / 机甲 / 潮玩：星际粒子连线网络
      if (styleId === 'scifi' || styleId === 'mecha' || styleId === 'pop') {
        const maxDist = styleId === 'scifi' ? 140 : 115;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const d = Math.hypot(particles[i].x - particles[j].x, particles[i].y - particles[j].y);
            if (d < maxDist) {
              ctx.beginPath();
              ctx.strokeStyle = styleId === 'mecha'
                ? `rgba(245, 158, 11, ${(1 - d / maxDist) * 0.22})`
                : styleId === 'scifi'
                  ? `rgba(56, 189, 248, ${(1 - d / maxDist) * 0.26})`
                  : `rgba(139, 92, 246, ${(1 - d / maxDist) * 0.14})`;
              ctx.lineWidth = 1;
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.stroke();
            }
          }
        }
      }

      // 4. 科幻 / 梦幻：高速流光流星
      if (styleId === 'scifi' || styleId === 'dream') {
        for (const m of meteors) {
          m.x += m.speed;
          m.y += m.speed * 0.38;
          if (m.x - m.len > w || m.y - m.len > h) {
            m.x = -Math.random() * 300;
            m.y = Math.random() * h * 0.65;
          }
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.len, m.y - m.len * 0.38);
          grad.addColorStop(0, styleId === 'scifi' ? 'rgba(186,230,253,0.9)' : 'rgba(245,208,254,0.9)');
          grad.addColorStop(1, 'transparent');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.len, m.y - m.len * 0.38);
          ctx.stroke();
        }
      }

      // 5. 更新并绘制每个主题专属粒子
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
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (styleId === 'kawaii') {
          ctx.strokeStyle = p.hue;
          ctx.lineWidth = 1.5;
          ctx.fillStyle = p.hue + '22';
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (styleId === 'minimal') {
          ctx.fillStyle = p.hue;
          ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
        } else {
          ctx.shadowBlur = styleId === 'scifi' || styleId === 'dream' || styleId === 'mecha' ? 12 : 4;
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
