import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import confetti from 'canvas-confetti';
import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';

// ---------- 全局上下文：当前用户、刷新信号、Toast ----------
interface Toast { id: number; kind: 'success' | 'error' | 'info'; text: string }
interface Ctx {
  user: User;
  refreshKey: number;
  refresh: () => void;
  toast: (text: string, kind?: Toast['kind']) => void;
}
export const AppCtx = createContext<Ctx | null>(null);
export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('AppCtx missing');
  return c;
}

/** 简易数据请求 hook：依赖 refreshKey 自动刷新 */
export function useApi<T>(path: string | null, extraDeps: unknown[] = []) {
  const { refreshKey } = useApp();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    if (!path) return;
    setLoading(true);
    api.get<T>(path)
      .then((d) => { setData(d); setError(null); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [path]);
  useEffect(() => { load(); }, [load, refreshKey, ...extraDeps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, loading, reload: load, setData };
}

export function ToastHost({ toasts, onClose }: { toasts: Toast[]; onClose: (id: number) => void }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`animate-pop flex items-start gap-2 rounded-2xl p-3 text-sm font-medium text-white shadow-xl ${
          t.kind === 'success' ? 'bg-emerald-500' : t.kind === 'error' ? 'bg-rose-500' : 'bg-slate-700'}`}>
          {t.kind === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : t.kind === 'error' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
          <span className="flex-1">{t.text}</span>
          <button onClick={() => onClose(t.id)}><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  );
}
export type { Toast };

// ---------- 撒花动效 ----------
export function celebrate(big = false) {
  const opts = { spread: 90, ticks: 220, gravity: 0.9, colors: ['#38bdf8', '#fbbf24', '#f472b6', '#34d399', '#a78bfa'] };
  confetti({ ...opts, particleCount: big ? 160 : 80, origin: { y: 0.6 } });
  if (big) {
    setTimeout(() => confetti({ ...opts, particleCount: 80, angle: 60, origin: { x: 0, y: 0.7 } }), 200);
    setTimeout(() => confetti({ ...opts, particleCount: 80, angle: 120, origin: { x: 1, y: 0.7 } }), 350);
  }
}

// ---------- 基础组件 ----------
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function SectionTitle({ icon, title, extra }: { icon: ReactNode; title: string; extra?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="section-title">{icon}<span>{title}</span></h2>
      {extra}
    </div>
  );
}

export function Progress({ value, className = 'h-3', barClass = 'bg-gradient-to-r from-sky-400 to-amber-400' }: { value: number; className?: string; barClass?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-200/80 ${className}`}>
      <div className={`h-full rounded-full transition-all duration-700 ${barClass}`} style={{ width: `${v}%` }} />
    </div>
  );
}

let openModalCount = 0;

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);

    // 锁定底层主页面滚动（兼容多层嵌套弹窗与手机端穿透滑动）
    openModalCount += 1;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    if (openModalCount === 1) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', h);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = prevBodyOverflow || '';
        document.documentElement.style.overflow = prevHtmlOverflow || '';
      }
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-4 backdrop-blur-sm overscroll-none"
      onClick={onClose}
    >
      <div
        className={`animate-pop flex max-h-[88dvh] w-full flex-col overflow-hidden ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-3xl sm:rounded-4xl bg-white shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3.5 sm:px-6 sm:py-4">
          <h3 className="text-lg sm:text-xl font-bold pr-2">{title}</h3>
          <button onClick={onClose} className="shrink-0 rounded-full p-1.5 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 scrollbar-thin"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="py-8 text-center text-sm text-slate-400">{text}</div>;
}

export function Loading() {
  return <div className="py-8 text-center text-sm text-slate-400 animate-pulse">加载中…</div>;
}

export function timeAgo(s: string) {
  const t = new Date(s.replace(' ', 'T')).getTime();
  const diff = (Date.now() - t) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} 天前`;
  return s.slice(5, 16);
}

export function StatPill({ icon, label, value, className = '' }: { icon: ReactNode; label: string; value: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl bg-white/25 px-4 py-3 backdrop-blur ${className}`}>
      <div className="shrink-0 text-2xl">{icon}</div>
      <div className="min-w-0">
        <div className="whitespace-nowrap text-xs opacity-90">{label}</div>
        <div className="whitespace-nowrap text-2xl font-extrabold leading-tight">{value}</div>
      </div>
    </div>
  );
}
