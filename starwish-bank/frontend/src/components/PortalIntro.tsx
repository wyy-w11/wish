import { useEffect } from 'react';
import { VISUAL_STYLES, type VisualStyle } from '../theme';

/** 电影开篇级神秘世界入场动画（宽银幕黑边 + 多层光环跃迁 + 主题动态粒子 + 主标题逐层显现） */
export default function PortalIntro({
  styleId,
  userName,
  onDone,
}: {
  styleId: VisualStyle;
  userName: string;
  onDone: () => void;
}) {
  const st = VISUAL_STYLES[styleId];

  useEffect(() => {
    const t = setTimeout(onDone, 3100);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-gradient-to-br ${st.introBg}`}>
      {/* 电影宽银幕上下黑边 */}
      <div className="animate-cinema-top pointer-events-none fixed inset-x-0 top-0 z-20 bg-black" />
      <div className="animate-cinema-bottom pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-black" />

      {/* 多层神秘传送门光环 */}
      <div className="pointer-events-none absolute h-80 w-80 rounded-full border-2 border-white/35 animate-warp-beam" />
      <div className="pointer-events-none absolute h-80 w-80 rounded-full border border-amber-300/45 animate-warp-beam" style={{ animationDelay: '0.6s' }} />
      <div className="pointer-events-none absolute h-96 w-96 rounded-full border border-dashed border-white/30 animate-[spin_18s_linear_infinite]" />

      {/* 主题专属飞掠粒子 */}
      {styleId === 'scifi' && (
        <div className="pointer-events-none absolute left-0 top-1/3 flex items-center gap-2 text-5xl" style={{ animation: 'shipFly 2.4s ease-out forwards' }}>
          <span className="h-1 w-40 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-white" />🚀
        </div>
      )}
      {(styleId === 'fresh' || styleId === 'guofeng') && (
        <>
          <div className="pointer-events-none absolute left-1/4 top-0 text-5xl" style={{ animation: 'leafDrift 2.8s ease-out forwards' }}>{styleId === 'guofeng' ? '🍁' : '🍃'}</div>
          <div className="pointer-events-none absolute left-2/3 top-0 text-4xl" style={{ animation: 'leafDrift 2.5s ease-out 0.3s forwards' }}>{styleId === 'guofeng' ? '🎋' : '🌿'}</div>
        </>
      )}

      {/* 核心电影开篇主体 */}
      <div className="animate-portal-stage relative z-10 flex flex-col items-center px-6 text-center">
        <div className="mb-3 rounded-full border border-white/30 bg-black/25 px-4 py-1 text-xs font-bold tracking-[0.25em] backdrop-blur">
          {st.introChapter}
        </div>
        <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-white/50 bg-white/20 text-7xl shadow-[0_0_60px_rgba(255,255,255,0.45)] backdrop-blur-md">
          {st.introIcon}
        </div>
        <div className="brand-title animate-title-reveal mt-6 text-4xl font-black drop-shadow-lg md:text-6xl">
          {st.introTitle}
        </div>
        <div className="mt-3 max-w-xl text-lg font-semibold opacity-95 md:text-xl">
          欢迎进入，<b>{userName}</b> · {st.introSub}
        </div>
      </div>

      <button
        onClick={onDone}
        className="fixed bottom-6 right-6 z-30 rounded-full border border-white/30 bg-black/45 px-5 py-2 text-sm font-bold text-white backdrop-blur hover:bg-black/70"
      >
        跳过片头 →
      </button>
    </div>
  );
}
