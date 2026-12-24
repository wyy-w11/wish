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

/**
 * 全屏 60fps HTML5 Canvas 风景、阵风物理摇曳与左右翼卡通伴侣引擎（9 套主题全覆盖）
 * 特别针对宽屏左右留白区域进行丰富的风景与卡通元素填充，同时保持柔和通透不干扰正文阅读。
 */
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
      fresh: ['#10b981', '#34d399', '#84cc16', '#ffffff'],
      kawaii: ['#f472b6', '#38bdf8', '#fbbf24', '#c084fc'],
      pop: ['#8b5cf6', '#f97316', '#ec4899', '#06b6d4'],
      ink: ['#57534e', '#78716c', '#44403c', '#0f766e'],
      mecha: ['#f59e0b', '#38bdf8', '#fb923c', '#60a5fa'],
      minimal: ['#94a3b8', '#38bdf8', '#10b981', '#fbbf24'],
    };
    const cols = palettes[styleId];
    const count = styleId === 'scifi' || styleId === 'mecha' ? 72 : styleId === 'dream' ? 64 : 48;

    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: styleId === 'guofeng' || styleId === 'fresh' || styleId === 'ink' ? 0.55 + Math.random() * 0.9 : (Math.random() - 0.5) * 0.9,
      vy: styleId === 'kawaii' ? -(0.35 + Math.random() * 0.65) : styleId === 'guofeng' || styleId === 'fresh' ? 0.35 + Math.random() * 0.7 : (Math.random() - 0.5) * 0.85,
      r: styleId === 'kawaii' ? 7 + Math.random() * 11 : styleId === 'guofeng' || styleId === 'fresh' ? 4.5 + Math.random() * 5.5 : 2 + Math.random() * 3,
      a: styleId === 'minimal' ? 0.22 + Math.random() * 0.25 : 0.32 + Math.random() * 0.42,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.035,
      hue: cols[i % cols.length],
    }));

    const clouds = Array.from({ length: 5 }, (_, i) => ({
      x: (w / 5) * i + Math.random() * 80,
      y: 75 + (i % 3) * 48,
      scale: 0.75 + (i % 3) * 0.28,
      speed: 0.22 + (i % 2) * 0.14,
    }));

    const grassBlades = Array.from({ length: 95 }, (_, i) => ({
      ratio: i / 94,
      height: 36 + (i % 5) * 14 + Math.random() * 18,
      phase: i * 0.28,
      hasFlower: i % 9 === 0,
      flowerColor: ['#fef08a', '#fbcfe8', '#ffffff', '#fde68a'][i % 4],
    }));

    const meteors = Array.from({ length: 4 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.55,
      len: 110 + Math.random() * 120,
      speed: 7 + Math.random() * 5,
    }));

    const birds = Array.from({ length: 6 }, (_, i) => ({
      x: Math.random() * w,
      y: h * (0.12 + i * 0.05),
      vx: 0.75 + Math.random() * 0.55,
      phase: i * 1.15,
    }));

    let trainX = -260;
    let tick = 0;

    // 阵风函数：每隔 ~6 秒有一阵柔和微风从左向右吹过，产生真实草浪/垂柳/竹影摆动
    const windAt = (x: number, t: number) => {
      const cycle = t % 6.2;
      const gustWavePos = (cycle / 3.2) * (w + 400) - 200;
      const dist = Math.abs(x - gustWavePos);
      const gustStrength = cycle < 3.4 ? Math.max(0, Math.cos((Math.min(dist, 340) / 340) * (Math.PI / 2))) : 0;
      return Math.sin(t * 1.8 + x * 0.008) * 6 + gustStrength * 26;
    };

    const drawCloud = (cx: number, cy: number, s: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
      ctx.arc(cx + 22 * s, cy - 8 * s, 28 * s, 0, Math.PI * 2);
      ctx.arc(cx + 48 * s, cy, 22 * s, 0, Math.PI * 2);
      ctx.arc(cx + 24 * s, cy + 6 * s, 24 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // 可爱卡通小白兔（清新田园风右侧草坡）
    const drawBunny = (cx: number, cy: number, sway: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.72;
      // 耳朵（随风微摆）
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.save();
      ctx.rotate(-0.18 + sway * 0.008);
      ctx.beginPath(); ctx.ellipse(-10, -34, 7, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath(); ctx.ellipse(-10, -34, 3.5, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(0.18 + sway * 0.008);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(10, -34, 7, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath(); ctx.ellipse(10, -34, 3.5, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // 身体与圆脸
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, 14, 24, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -10, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // 眼睛（定时眨眼）
      const blinking = Math.sin(tick * 1.3) > 0.96;
      ctx.fillStyle = '#334155';
      if (blinking) {
        ctx.fillRect(-10, -13, 6, 2);
        ctx.fillRect(4, -13, 6, 2);
      } else {
        ctx.beginPath(); ctx.arc(-8, -12, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, -12, 3, 0, Math.PI * 2); ctx.fill();
      }
      // 腮红与小嘴
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.arc(-14, -6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.beginPath(); ctx.arc(0, -6, 3.5, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.restore();
    };

    // 田园风车（清新风左侧）
    const drawWindmill = (cx: number, cy: number, angle: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.58;
      // 塔身
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, 65); ctx.lineTo(-14, -30); ctx.lineTo(14, -30); ctx.lineTo(22, 65);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // 红屋顶
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.moveTo(-18, -28); ctx.lineTo(0, -50); ctx.lineTo(18, -28);
      ctx.closePath(); ctx.fill();
      // 门窗
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.roundRect(-7, 36, 14, 29, [7, 7, 0, 0]); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-6, -12, 12, 12);
      // 旋转叶片
      ctx.translate(0, -26);
      ctx.rotate(angle);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(4, -5, 44, 10, 3);
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    // 可爱卡通小熊（软萌风右侧）
    const drawBear = (cx: number, cy: number, wave: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(-16, -24, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -24, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(-16, -24, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -24, 4.5, 0, Math.PI * 2); ctx.fill();
      // 挥手小爪
      ctx.save();
      ctx.translate(22, 6);
      ctx.rotate(-0.5 + Math.sin(wave * 3) * 0.35);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(8, -4, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // 身体和头
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(0, 16, 24, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -8, 23, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.ellipse(0, -2, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath(); ctx.arc(-8, -12, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8, -12, 2.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -4, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const drawGear = (cx: number, cy: number, outerR: number, teeth: number, angle: number, color: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? outerR : outerR - 10;
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, outerR * 0.42, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    };

    const drawIntercityTrain = (yBase: number, bodyColor: string, accentColor: string, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, yBase + 22); ctx.lineTo(w, yBase + 22); ctx.stroke();
      for (let px = 40; px < w; px += 120) {
        ctx.beginPath(); ctx.moveTo(px, yBase + 22); ctx.lineTo(px, yBase + 46); ctx.stroke();
      }
      for (let c = 0; c < 3; c++) {
        const cx = trainX - c * 82;
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.roundRect(cx, yBase, 74, 20, c === 0 ? [4, 14, 4, 4] : 5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let wx = 10; wx < 56; wx += 16) ctx.fillRect(cx + wx, yBase + 5, 10, 6);
        ctx.fillStyle = accentColor;
        ctx.fillRect(cx + 2, yBase + 14, 70, 3);
      }
      ctx.restore();
    };

    const draw = () => {
      tick += 0.015;
      ctx.clearRect(0, 0, w, h);

      // ==================== 1. 清新田园森林风：蓝天田园山丘 + 阵风草浪 + 风车 + 草坡小兔 ====================
      if (styleId === 'fresh') {
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
        sky.addColorStop(0.55, 'rgba(236, 253, 245, 0.45)');
        sky.addColorStop(1, 'rgba(167, 243, 208, 0.55)');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // 左上角柔和暖阳
        const sun = ctx.createRadialGradient(95, 110, 12, 95, 110, 120);
        sun.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
        sun.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = sun;
        ctx.beginPath(); ctx.arc(95, 110, 120, 0, Math.PI * 2); ctx.fill();

        // 飘动白云
        clouds.forEach((c) => {
          c.x += c.speed;
          if (c.x > w + 120) c.x = -120;
          drawCloud(c.x, c.y, c.scale, 0.7);
        });

        // 远景青翠田园山丘（两层景深）
        ctx.save();
        ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.quadraticCurveTo(w * 0.22, h - 220, w * 0.5, h - 130);
        ctx.quadraticCurveTo(w * 0.8, h - 55, w, h - 190);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();

        ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.quadraticCurveTo(w * 0.3, h - 90, w * 0.65, h - 125);
        ctx.quadraticCurveTo(w * 0.88, h - 145, w, h - 95);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        ctx.restore();

        // 左侧转动田园风车 + 右侧草坡卡通小白兔
        if (w > 1024) {
          drawWindmill(78, h - 185, tick * 0.9);
          drawBunny(w - 78, h - 122, windAt(w - 78, tick));
        }

        // 全屏底部青草与野花：随阵风波浪式大幅摇曳！
        ctx.save();
        grassBlades.forEach((b) => {
          const bx = b.ratio * w;
          const by = h - 4;
          const bend = windAt(bx, tick) + Math.sin(tick * 2.2 + b.phase) * 4;
          ctx.strokeStyle = 'rgba(5, 150, 105, 0.45)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + bend * 0.45, by - b.height * 0.55, bx + bend, by - b.height);
          ctx.stroke();
          if (b.hasFlower) {
            ctx.fillStyle = b.flowerColor;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.arc(bx + bend, by - b.height, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        });
        ctx.restore();
      }

      // ==================== 2. 水墨丹青风：三层远山 + 左侧随风垂柳 + 右侧红日扁舟 ====================
      if (styleId === 'ink') {
        ctx.save();
        // 三层青绿水墨重峦
        const layers = [
          { color: 'rgba(120, 113, 108, 0.16)', y1: h - 260, y2: h - 160, y3: h - 240 },
          { color: 'rgba(87, 83, 78, 0.22)', y1: h - 170, y2: h - 100, y3: h - 185 },
          { color: 'rgba(15, 118, 110, 0.18)', y1: h - 105, y2: h - 55, y3: h - 115 },
        ];
        layers.forEach((L) => {
          ctx.fillStyle = L.color;
          ctx.beginPath();
          ctx.moveTo(0, h);
          ctx.quadraticCurveTo(w * 0.25, L.y1, w * 0.52, L.y2);
          ctx.quadraticCurveTo(w * 0.78, L.y3, w, L.y2 + 30);
          ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        });

        // 右上红日印章感
        ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
        ctx.beginPath(); ctx.arc(w - 110, 130, 38, 0, Math.PI * 2); ctx.fill();

        // 左侧随阵风轻摆的垂柳枝条
        if (w > 1024) {
          for (let i = 0; i < 6; i++) {
            const sx = 24 + i * 24;
            const len = 180 + (i % 3) * 70;
            const bend = windAt(sx, tick) * 1.1;
            ctx.strokeStyle = 'rgba(15, 118, 110, 0.34)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(sx, 64);
            ctx.quadraticCurveTo(sx + bend * 0.4, 64 + len * 0.5, sx + bend, 64 + len);
            ctx.stroke();
          }
          // 右下江面扁舟随波轻荡
          const boatY = h - 75 + Math.sin(tick * 2) * 3;
          ctx.fillStyle = 'rgba(68, 64, 60, 0.45)';
          ctx.beginPath();
          ctx.moveTo(w - 145, boatY);
          ctx.quadraticCurveTo(w - 100, boatY + 18, w - 55, boatY);
          ctx.closePath(); ctx.fill();
        }

        // 水墨飞鸟
        ctx.strokeStyle = 'rgba(68, 64, 60, 0.38)';
        ctx.lineWidth = 1.8;
        birds.forEach((b) => {
          b.x += b.vx;
          if (b.x > w + 40) b.x = -40;
          const flap = Math.sin(tick * 5 + b.phase) * 5;
          ctx.beginPath();
          ctx.moveTo(b.x - 10, b.y + flap);
          ctx.quadraticCurveTo(b.x - 4, b.y - 5, b.x, b.y);
          ctx.quadraticCurveTo(b.x + 4, b.y - 5, b.x + 10, b.y + flap);
          ctx.stroke();
        });
        ctx.restore();
      }

      // ==================== 3. 可爱软萌风：彩虹 + 左侧热气球 + 右侧挥手小熊 + 糖果火车 ====================
      if (styleId === 'kawaii') {
        // 柔和彩虹
        const rbColors = ['rgba(244,114,182,0.16)', 'rgba(251,191,36,0.16)', 'rgba(56,189,248,0.16)'];
        rbColors.forEach((rc, idx) => {
          ctx.strokeStyle = rc;
          ctx.lineWidth = 16;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.92, Math.min(w, h) * 0.65 - idx * 18, Math.PI, 0);
          ctx.stroke();
        });
        clouds.forEach((c) => {
          c.x += c.speed;
          if (c.x > w + 120) c.x = -120;
          drawCloud(c.x, c.y, c.scale, 0.72);
        });
        if (w > 1024) {
          // 左侧飘浮热气球
          const by = 220 + Math.sin(tick * 1.4) * 18;
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.fillStyle = '#f472b6';
          ctx.beginPath(); ctx.arc(82, by, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.ellipse(82, by, 14, 34, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#92400e';
          ctx.beginPath(); ctx.moveTo(72, by + 32); ctx.lineTo(75, by + 50); ctx.moveTo(92, by + 32); ctx.lineTo(89, by + 50); ctx.stroke();
          ctx.fillStyle = '#b45309';
          ctx.fillRect(72, by + 50, 20, 14);
          ctx.restore();
          // 右侧挥手卡通小熊
          drawBear(w - 78, h - 135, tick);
        }
        trainX = trainX > w + 280 ? -260 : trainX + 1.5;
        drawIntercityTrain(h - 52, '#f472b6', '#fbbf24', 0.34);
      }

      // ==================== 4. 酷炫国风：左侧摇曳翠竹 + 右侧暖光大红灯笼 ====================
      if (styleId === 'guofeng') {
        if (w > 1024) {
          // 左侧竹林随阵风摆动
          for (let i = 0; i < 4; i++) {
            const bx = 34 + i * 28;
            const bend = windAt(bx, tick) * 0.7;
            ctx.strokeStyle = 'rgba(21, 128, 61, 0.35)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(bx, h);
            ctx.quadraticCurveTo(bx + bend * 0.4, h - 180, bx + bend, h - 340);
            ctx.stroke();
          }
          // 右侧大红灯笼轻晃
          const swing = Math.sin(tick * 1.8) * 10;
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(w - 86, 64); ctx.lineTo(w - 86 + swing, 140); ctx.stroke();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.ellipse(w - 86 + swing, 175, 28, 36, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(w - 102 + swing, 136, 32, 8);
          ctx.fillRect(w - 102 + swing, 208, 32, 8);
          ctx.restore();
        }
      }

      // ==================== 5. 科幻 / 梦幻 / 潮玩 / 机甲：极光 + 两侧星球/齿轮/飞船 ====================
      if (styleId === 'scifi' || styleId === 'dream' || styleId === 'pop' || styleId === 'mecha') {
        const g1 = ctx.createRadialGradient(w * (0.2 + Math.sin(tick) * 0.08), h * 0.25, 20, w * 0.25, h * 0.3, w * 0.52);
        g1.addColorStop(0, styleId === 'scifi' ? 'rgba(14,165,233,0.22)' : styleId === 'dream' ? 'rgba(217,70,239,0.22)' : styleId === 'mecha' ? 'rgba(245,158,11,0.18)' : 'rgba(139,92,246,0.14)');
        g1.addColorStop(1, 'transparent');
        ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(w * 0.82, h * (0.72 + Math.cos(tick * 0.8) * 0.08), 20, w * 0.8, h * 0.72, w * 0.5);
        g2.addColorStop(0, styleId === 'scifi' ? 'rgba(124,58,237,0.22)' : styleId === 'dream' ? 'rgba(56,189,248,0.18)' : styleId === 'mecha' ? 'rgba(37,99,235,0.22)' : 'rgba(249,115,22,0.14)');
        g2.addColorStop(1, 'transparent');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);

        if (styleId === 'mecha') {
          drawGear(76, 220, 56, 12, tick * 0.5, 'rgba(245,158,11,0.34)');
          drawGear(w - 84, h - 170, 68, 14, -tick * 0.4, 'rgba(56,189,248,0.32)');
        }
        if (styleId === 'scifi' || styleId === 'dream') {
          // 左侧全息星环星球
          if (w > 1024) {
            ctx.save();
            ctx.globalAlpha = 0.48;
            const py = 230 + Math.sin(tick * 1.2) * 14;
            ctx.fillStyle = styleId === 'scifi' ? '#38bdf8' : '#d946ef';
            ctx.beginPath(); ctx.arc(80, py, 32, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(80, py, 56, 14, -0.35, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
          // 流星
          meteors.forEach((m) => {
            m.x += m.speed; m.y += m.speed * 0.42;
            if (m.x > w + 200 || m.y > h + 200) { m.x = -120; m.y = Math.random() * h * 0.45; }
            const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.len, m.y - m.len * 0.42);
            grad.addColorStop(0, styleId === 'scifi' ? 'rgba(56,189,248,0.65)' : 'rgba(244,114,182,0.65)');
            grad.addColorStop(1, 'transparent');
            ctx.strokeStyle = grad; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.len, m.y - m.len * 0.42); ctx.stroke();
          });
        }
        if (styleId === 'pop') {
          trainX = trainX > w + 280 ? -260 : trainX + 1.8;
          drawIntercityTrain(h - 52, '#8b5cf6', '#f97316', 0.32);
        }
      }

      // ==================== 6. 简约手账风：手绘云朵 + 城际轻轨 ====================
      if (styleId === 'minimal') {
        clouds.forEach((c) => {
          c.x += c.speed * 0.8;
          if (c.x > w + 120) c.x = -120;
          drawCloud(c.x, c.y, c.scale * 0.9, 0.55);
        });
        trainX = trainX > w + 280 ? -260 : trainX + 1.3;
        drawIntercityTrain(h - 52, '#64748b', '#38bdf8', 0.30);
      }

      // ==================== 通用飘浮粒子（蒲公英 / 嫩叶 / 枫叶 / 萤火虫 / 星光） ====================
      particles.forEach((p) => {
        const gustBoost = styleId === 'fresh' || styleId === 'guofeng' ? Math.max(0, windAt(p.x, tick) * 0.06) : 0;
        p.x += p.vx + gustBoost;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.x > w + 20) p.x = -20;
        if (p.x < -20) p.x = w + 20;
        if (p.y > h + 20) p.y = -20;
        if (p.y < -20) p.y = h + 20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.hue;
        if (styleId === 'fresh' || styleId === 'guofeng') {
          ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.58, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });

      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [styleId]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
