import { Award, Download, Sparkles } from 'lucide-react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, Loading, SectionTitle, celebrate, useApi, useApp } from './common';

export interface EconomyData {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  savingsActive: number;
  crowdfundTotal: number;
  coopCompleted: number;
  weekEarned: number;
  pendingCheckins: number;
  redeemRate: number;
  savingsRate: number;
  liquidRatio: number;
  healthStatus: string;
  healthLevel: 'good' | 'warn' | 'tight';
  economyAdvice: string;
  radar: { subject: string; score: number; raw: number }[];
  diagnosis: string;
  strongestCategory: string;
  weakestCategory: string;
}

function downloadCertificate(data: EconomyData, childName: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 850;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 暖米白纸张底色
  const bg = ctx.createLinearGradient(0, 0, 1200, 850);
  bg.addColorStop(0, '#fffdf5');
  bg.addColorStop(1, '#fef3c7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 850);

  // 外双层金色装饰边框
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 10;
  ctx.strokeRect(36, 36, 1128, 778);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, 1092, 742);

  // 标题
  ctx.fillStyle = '#92400e';
  ctx.font = 'bold 54px "SimSun", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.fillText('星愿成长荣誉奖状', 600, 155);

  ctx.fillStyle = '#b45309';
  ctx.font = 'italic 22px "Times New Roman", serif';
  ctx.fillText('STARWISH BANK · CERTIFICATE OF GROWTH ACHIEVEMENT', 600, 198);

  // 分隔线
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 224);
  ctx.lineTo(980, 224);
  ctx.stroke();

  // 正文称呼
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 38px "SimSun", serif';
  ctx.fillText(`特颁发给：${childName} 同学`, 600, 300);

  // 诊断评语（自动换行）
  ctx.fillStyle = '#334155';
  ctx.font = '25px "SimSun", serif';
  const text = `在本周期成长打卡中表现优异，累计获得 ${data.totalEarned} 星愿积分（近 7 天新增 +${data.weekEarned} 分），在「${data.strongestCategory}」维度尤为突出，展现出优秀的自律意识与家庭责任感！特发此状，以资鼓励！`;
  const maxWidth = 900;
  let line = '';
  let y = 372;
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, 600, y);
      line = ch;
      y += 44;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 600, y);

  // 核心指标卡
  const stats = [
    ['累计成长积分', `${data.totalEarned} 分`],
    ['当前可用余额', `${data.balance} 分`],
    ['星愿存钱罐在存', `${data.savingsActive} 分`],
    ['最强成长维度', data.strongestCategory],
  ];
  stats.forEach(([k, v], i) => {
    const x = 140 + i * 235;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x, 530, 210, 110);
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 530, 210, 110);
    ctx.fillStyle = '#64748b';
    ctx.font = '20px "SimSun", serif';
    ctx.fillText(k, x + 105, 572);
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 28px "SimSun", "Times New Roman", serif';
    ctx.fillText(v, x + 105, 616);
  });

  // 落款与日期
  const today = new Date().toISOString().slice(0, 10);
  ctx.fillStyle = '#475569';
  ctx.font = '22px "SimSun", "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.fillText('星愿积分屋家庭成长委员会', 1030, 720);
  ctx.fillText(`颁证日期：${today}`, 1030, 758);

  // 红色圆形认证印章
  ctx.save();
  ctx.translate(930, 705);
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
  ctx.font = 'bold 28px serif';
  ctx.textAlign = 'center';
  ctx.fillText('★', 0, 8);
  ctx.font = 'bold 16px "SimSun", serif';
  ctx.fillText('星愿成长认证', 0, -26);
  ctx.fillText('荣誉专用章', 0, 42);
  ctx.restore();

  const a = document.createElement('a');
  a.download = `星愿荣誉奖状-${childName}-${today}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}

export default function GrowthReportCard({ childName = '小明' }: { childName?: string }) {
  const { toast } = useApp();
  const eco = useApi<EconomyData>('/analytics/economy');
  const d = eco.data;

  const handleDownload = () => {
    if (!d) return;
    downloadCertificate(d, childName);
    celebrate(true);
    toast('🏅 高清《星愿成长荣誉奖状》PNG 已生成并下载！', 'success');
  };

  return (
    <Card>
      <SectionTitle
        icon={<Award className="text-amber-500" />}
        title="五维能力雷达诊断 & 荣誉奖状生成器"
        extra={
          <button onClick={handleDownload} disabled={!d} className="btn bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-1.5 text-xs text-white shadow">
            <Download className="h-4 w-4" /> 一键下载高清奖状 PNG
          </button>
        }
      />
      {!d ? <Loading /> : (
        <div className="grid items-center gap-6 lg:grid-cols-5">
          <div className="h-64 lg:col-span-2">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={d.radar}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="成长指数" dataKey="score" stroke="#0ea5e9" fill="#38bdf8" fillOpacity={0.45} />
                <Tooltip formatter={(v: number) => `${v} / 100`} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 lg:col-span-3">
            <div className="rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-sky-50 p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-500" /> 智能成长诊断周报
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{d.diagnosis}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-emerald-50 p-3">
                <div className="text-xs text-slate-500">最强王牌维度</div>
                <div className="mt-1 text-base font-extrabold text-emerald-700">{d.strongestCategory}</div>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3">
                <div className="text-xs text-slate-500">本周新增星光</div>
                <div className="mt-1 text-base font-extrabold text-amber-700">+{d.weekEarned} 分</div>
              </div>
              <div className="rounded-2xl bg-sky-50 p-3">
                <div className="text-xs text-slate-500">建议重点提升</div>
                <div className="mt-1 text-base font-extrabold text-sky-700">{d.weakestCategory}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
