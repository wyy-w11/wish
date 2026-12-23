import { api } from '../../utils/api';
import { AuditLog, PointLog } from '../../utils/types';

Page({
  data: {
    tab: 'points' as 'points' | 'audit',
    typeFilter: '',
    logs: [] as PointLog[],
    auditLogs: [] as AuditLog[],
  },

  onLoad() {
    this.loadData();
  },

  onPullDownRefresh() {
    this.loadData().finally(() => wx.stopPullDownRefresh());
  },

  async loadData() {
    const res = await Promise.all([
      api.getLogs(80, this.data.typeFilter),
      api.getAudit('', 80),
    ]);
    this.setData({ logs: res[0], auditLogs: res[1] });
  },

  onSwitchTab(e: WechatMiniprogram.BaseEvent) {
    const tab = e.currentTarget.dataset.tab as 'points' | 'audit';
    this.setData({ tab });
  },

  async onTypeFilter(e: WechatMiniprogram.BaseEvent) {
    const t = String(e.currentTarget.dataset.type || '');
    this.setData({ typeFilter: t });
    const logs = await api.getLogs(80, t);
    this.setData({ logs });
  },
});
