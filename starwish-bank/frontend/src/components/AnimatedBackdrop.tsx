import type { VisualStyle } from '../theme';

/** 主题专属流动动态背景层（pointer-events-none，低干扰高氛围） */
export default function AnimatedBackdrop({ styleId }: { styleId: VisualStyle }) {
  if (styleId === 'scifi') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {[
          { top: '18%', dur: '11s', delay: '0s', size: 'text-3xl' },
          { top: '48%', dur: '16s', delay: '4s', size: 'text-2xl' },
          { top: '76%', dur: '13s', delay: '7s', size: 'text-3xl' },
        ].map((s, i) => (
          <div key={i} className={`absolute flex items-center gap-1 opacity-70 ${s.size}`} style={{ top: s.top, left: '-10vw', animation: `shipFly ${s.dur} linear ${s.delay} infinite` }}>
            <span className="h-0.5 w-20 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-white" />
            <span>🚀</span>
          </div>
        ))}
        {[12, 28, 44, 62, 78, 91].map((l, i) => (
          <div key={i} className="absolute h-1.5 w-1.5 rounded-full bg-cyan-300/70 animate-pulse" style={{ left: `${l}%`, top: `${(i * 17 + 10) % 85}%` }} />
        ))}
      </div>
    );
  }

  if (styleId === 'fresh' || styleId === 'guofeng') {
    const icon = styleId === 'guofeng' ? '🍁' : '🍃';
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {[
          { left: '5%', dur: '14s', delay: '0s', size: 'text-2xl' },
          { left: '25%', dur: '18s', delay: '3s', size: 'text-3xl' },
          { left: '48%', dur: '15s', delay: '6s', size: 'text-2xl' },
          { left: '70%', dur: '20s', delay: '2s', size: 'text-3xl' },
          { left: '85%', dur: '16s', delay: '8s', size: 'text-2xl' },
        ].map((lf, i) => (
          <div key={i} className={`absolute select-none opacity-60 ${lf.size}`} style={{ left: lf.left, top: '-8vh', animation: `leafDrift ${lf.dur} ease-in-out ${lf.delay} infinite` }}>
            {icon}
          </div>
        ))}
      </div>
    );
  }

  if (styleId === 'kawaii') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {[
          { top: '12%', dur: '28s', delay: '0s', icon: '☁️', size: 'text-6xl opacity-45' },
          { top: '34%', dur: '34s', delay: '6s', icon: '🎈', size: 'text-4xl opacity-45' },
          { top: '65%', dur: '25s', delay: '12s', icon: '☁️', size: 'text-5xl opacity-40' },
          { top: '80%', dur: '30s', delay: '3s', icon: '🌈', size: 'text-5xl opacity-35' },
        ].map((c, i) => (
          <div key={i} className={`absolute select-none ${c.size}`} style={{ top: c.top, left: '-15vw', animation: `cloudFloat ${c.dur} linear ${c.delay} infinite` }}>
            {c.icon}
          </div>
        ))}
      </div>
    );
  }

  if (styleId === 'dream') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {[10, 22, 35, 48, 60, 74, 86, 93].map((left, i) => (
          <div
            key={i}
            className="absolute h-3 w-3 rounded-full bg-fuchsia-300 shadow-[0_0_16px_#e879f9]"
            style={{
              left: `${left}%`,
              top: `${(i * 19 + 14) % 82}%`,
              animation: `fireflyGlow ${4 + (i % 4)}s ease-in-out ${i * 0.6}s infinite`,
            }}
          />
        ))}
      </div>
    );
  }

  // pop 元气潮玩风
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {['⭐', '⚡', '🎵', '💫', '🎨'].map((ic, i) => (
        <div
          key={i}
          className="absolute select-none text-4xl opacity-30"
          style={{
            left: `${12 + i * 20}%`,
            top: `${15 + (i % 3) * 26}%`,
            animation: `fireflyGlow ${5 + i}s ease-in-out ${i * 0.7}s infinite`,
          }}
        >
          {ic}
        </div>
      ))}
    </div>
  );
}
