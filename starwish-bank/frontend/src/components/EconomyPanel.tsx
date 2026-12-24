import { Activity, Download, ShieldAlert, TrendingUp } from 'lucide-react';
import { Card, Loading, SectionTitle, useApi } from './common';
import type { EconomyData } from './GrowthReportCard';

export default function EconomyPanel() {
  const eco = useApi<EconomyData>('/analytics/economy');
  const d = eco.data;

  const badgeCls =
    d?.healthLevel === 'good'
      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
      : d?.healthLevel === 'warn'
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-rose-100 text-rose-700 border-rose-200';

  return (
    <Card>
      <SectionTitle
        icon={<TrendingUp className="text-indigo-600" />}
        title="家庭微型经济体健康度仪表盘"
        extra={
          <a
            href="/api/export/logs.csv"
            download="starwish-point-logs.csv"
            className="btn bg-indigo-700 px-4 py-1.5 text-xs text-white shadow hover:bg-indigo-800"
          >
            <Download className="h-4 w-4" /> 一键导出成长账单 CSV
          </a>
        }
      />
      {!d ? <Loading /> : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">系统健康状态</div>
              <div className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-extrabold ${badgeCls}`}>
                {d.healthLevel === 'good' ? <Activity className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                {d.healthStatus}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">心愿兑现消耗率</div>
              <div className="mt-1 text-2xl font-extrabold text-sky-700">{d.redeemRate}%</div>
              <div className="text-[11px] text-slate-400">累计消耗 {d.totalSpent} / 发行 {d.totalEarned}</div>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">儿童财商储蓄率</div>
              <div className="mt-1 text-2xl font-extrabold text-amber-600">{d.savingsRate}%</div>
              <div className="text-[11px] text-slate-400">存钱罐锁仓 {d.savingsActive} 分</div>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
              <div className="text-xs text-slate-500">流通滞留比 / 待审打卡</div>
              <div className="mt-1 text-2xl font-extrabold text-indigo-700">{d.liquidRatio}% <span className="text-sm font-bold text-amber-600">· {d.pendingCheckins} 待审</span></div>
              <div className="text-[11px] text-slate-400">超过 72% 触发轻度通胀预警</div>
            </div>
          </div>
          <div className="rounded-2xl bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900">
            <b>💡 治理建议：</b>{d.economyAdvice}
          </div>
        </div>
      )}
    </Card>
  );
}
