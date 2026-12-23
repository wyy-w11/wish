import { useEffect } from 'react';
import { VISUAL_STYLES, type VisualStyle } from '../theme';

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
    const t = setTimeout(onDone, 2100);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-gradient-to-br ${st.introBg}`}>
      {/* 主题专属氛围装饰 */}
      {styleId === 'scifi' && (
        <>
          <div className="pointer-events-none absolute h-72 w-72 rounded-full border-2 border-cyan-400/50 animate-ring-expand" />
          <div className="pointer-events-none absolute h-72 w-72 rounded-full border border-violet-400/40 animate-ring-expand" style={{ animationDelay: '0.5s' }} />
        </>
      )}
      {styleId === 'kawaii' && (
        <>
          <div className="pointer-events-none absolute left-1/4 top-1/4 text-5xl animate-bounce">☁️</div>
          <div className="pointer-events-none absolute right-1/4 bottom-1/4 text-5xl animate-bounce" style={{ animationDelay: '0.3s' }}>✨</div>
        </>
      )}
      {styleId === 'guofeng' && (
        <div className="pointer-events-none absolute inset-x-10 h-64 rounded-2xl border-y-4 border-red-900/40 bg-amber-50/40 animate-scroll-open" />
      )}

      <div className="animate-portal-zoom relative flex flex-col items-center px-6 text-center">
        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-white/25 text-7xl shadow-2xl backdrop-blur-md border-2 border-white/40">
          {st.introIcon}
        </div>
        <div className="brand-title mt-5 text-3xl font-black md:text-5xl">{st.introTitle}</div>
        <div className="mt-2 text-base font-semibold opacity-90 md:text-lg">
          {userName} · {st.introSub}
        </div>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-black/15 px-4 py-1 text-xs font-bold backdrop-blur">
          当前世界：{st.badge} {st.name}
        </div>
      </div>

      <button
        onClick={onDone}
        className="absolute bottom-8 right-8 rounded-full bg-black/25 px-4 py-2 text-xs font-bold text-white backdrop-blur hover:bg-black/40"
      >
        跳过动画 →
      </button>
    </div>
  );
}
