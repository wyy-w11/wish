// 核心 API 链路实测脚本：node scripts/api-test.js [baseUrl]
// 默认通过前端 Vite 代理访问 http://localhost:5173/api（同时验证代理链路）
const BASE = process.argv[2] || 'http://localhost:5173/api';
let pass = 0;
let fail = 0;

async function call(method, path, body, userId) {
  const headers = { 'Content-Type': 'application/json' };
  if (userId) headers['x-user-id'] = String(userId);
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}
function check(name, cond, info = '') {
  if (cond) { pass++; console.log(`  ✅ ${name}${info ? ' — ' + info : ''}`); } else { fail++; console.log(`  ❌ ${name}${info ? ' — ' + info : ''}`); }
}

(async () => {
  const ADMIN = 1, CHILD = 2, MOM = 3, GPA = 5, GMA = 6, RED = 7;
  console.log(`== 星愿积分屋 API 实测  ${BASE} ==`);

  console.log('\n[1] 基础查询');
  let r = await call('GET', '/health'); check('GET /health', r.status === 200 && r.data.ok);
  r = await call('GET', '/users'); check('GET /users', r.data.length >= 10, `${r.data.length} 个用户，角色：${[...new Set(r.data.map((u) => u.role))].join('/')}`);
  r = await call('POST', '/auth/login', { userId: CHILD, password: '1234' }); check('POST /auth/login 正确密码', r.status === 200 && r.data.name === '小明');
  r = await call('POST', '/auth/login', { userId: CHILD, password: 'bad' }); check('POST /auth/login 错误密码拦截', r.status === 401, r.data.error);
  r = await call('GET', '/tasks'); check('GET /tasks', r.data.length >= 10, `${r.data.length} 条任务，分类 ${[...new Set(r.data.map((t) => t.category))].join('/')}`);
  r = await call('GET', '/gifts'); check('GET /gifts', r.data.length === 8, `${r.data.length} 个礼物（实物 ${r.data.filter((g) => g.type === 'toy').length} / 特权 ${r.data.filter((g) => g.type === 'privilege').length}）`);
  const sum0 = (await call('GET', '/child/summary')).data;
  check('GET /child/summary', sum0.balance > 0, `可用 ${sum0.balance} / 累计 ${sum0.totalEarned} / 连续 ${sum0.streak} 天 / ${sum0.level.title} / 头号心愿 ${sum0.topWish.name} ${sum0.topWish.progress}% / 勋章 ${sum0.badges.filter((b) => b.unlocked).length}/${sum0.badges.length}`);
  r = await call('GET', '/stats/trend?days=14'); check('GET /stats/trend', r.data.length === 14, `14 天，获得总计 ${r.data.reduce((s, x) => s + x.earned, 0)}`);
  r = await call('GET', '/stats/categories'); check('GET /stats/categories', r.data.length === 4, r.data.map((c) => `${c.category}:${c.points}`).join(' '));
  r = await call('GET', '/logs?limit=500'); check('GET /logs', r.data.length > 40, `${r.data.length} 条流水`);
  r = await call('GET', '/posts'); check('GET /posts', r.data.length === 5, `5 条动态，点赞 ${r.data.reduce((s, p) => s + p.likeCount, 0)}，评论 ${r.data.reduce((s, p) => s + p.comments.length, 0)}`);
  const postId = r.data[0].id;
  r = await call('GET', '/settings'); check('GET /settings', r.data.some((s) => s.key === 'grandparent_daily_bonus_limit'), r.data.map((s) => `${s.key}=${s.value}`).join(', '));

  console.log('\n[2] 父母打分');
  r = await call('POST', '/scores', { taskId: 1, points: 12, comment: '太棒了！ 作业又快又好' }, MOM);
  check('POST /scores 妈妈打分 +12', r.status === 201 && r.data.balance === sum0.balance + 12, `余额 ${sum0.balance} → ${r.data.balance}`);
  r = await call('POST', '/scores', { taskId: 1, points: 99 }, MOM); check('POST /scores 超出单次上限拦截', r.status === 400, r.data.error);
  r = await call('POST', '/scores', { taskId: 1, points: 5 }, CHILD); check('POST /scores 小明无权打分', r.status === 403, r.data.error);

  console.log('\n[3] 爷爷奶奶点赞 / 评论 / 额外加分');
  r = await call('POST', `/posts/${postId}/like`, {}, GPA); const liked = r.data.liked;
  check('POST /posts/:id/like 爷爷点赞（切换）', r.status === 200, `liked=${liked}, 点赞数 ${r.data.likeCount}`);
  if (!liked) { r = await call('POST', `/posts/${postId}/like`, {}, GPA); check('再次点赞恢复', r.data.liked === true); }
  r = await call('POST', `/posts/${postId}/comments`, { content: '好孙子，真棒！' }, GPA); check('POST /posts/:id/comments 爷爷评论', r.status === 201, `评论数 ${r.data.comments.length}`);
  let q = (await call('GET', '/grandparent/quota')).data; check('GET /grandparent/quota', q.limit === 10, `上限 ${q.limit} 已用 ${q.used} 剩余 ${q.remaining}`);
  r = await call('POST', `/posts/${postId}/bonus`, { points: 3 }, GPA); check('非法分值 +3 拦截', r.status === 400, r.data.error);
  r = await call('POST', `/posts/${postId}/bonus`, { points: 5 }, MOM); check('父母不能使用宠爱加分', r.status === 403, r.data.error);
  // 连续加分直到额度不足
  let blocked = null;
  for (let i = 0; i < 6; i++) {
    const who = i % 2 ? GMA : GPA;
    r = await call('POST', `/posts/${postId}/bonus`, { points: 5 }, who);
    if (r.status === 201) console.log(`     +5 成功，剩余额度 ${r.data.quota.remaining}`);
    else { blocked = r; break; }
  }
  check('超出每日上限被后端拦截', blocked && blocked.status === 400 && blocked.data.code === 'BONUS_LIMIT_EXCEEDED', blocked && blocked.data.error);
  q = (await call('GET', '/grandparent/quota')).data;
  if (q.remaining >= 2) { r = await call('POST', `/posts/${postId}/bonus`, { points: 2 }, GMA); check('剩余额度内 +2 成功', r.status === 201, `剩余 ${r.data.quota.remaining}`); }
  q = (await call('GET', '/grandparent/quota')).data; check('今日已用不超过上限', q.used <= q.limit, `已用 ${q.used}/${q.limit}`);

  console.log('\n[4] 小明发布动态与礼物兑换');
  r = await call('POST', '/posts', { content: '今天主动帮奶奶拖地啦！', category: '家务劳动', emoji: '🧹' }, CHILD); check('POST /posts 小明发布动态', r.status === 201, `#${r.data.id} ${r.data.content}`);
  r = await call('POST', `/posts/${r.data.id}/comments`, { content: '一起加油 💪' }, RED); check('好友小红留言打气', r.status === 201);
  r = await call('POST', `/posts/${postId}/like`, {}, RED); check('好友小红点赞', r.status === 200, `liked=${r.data.liked}`);
  const bal1 = (await call('GET', '/child/summary')).data.balance;
  r = await call('POST', '/redemptions', { giftId: 3 }, CHILD); check('兑换游乐园(500) 积分不足拦截', r.status === 400 && r.data.code === 'INSUFFICIENT_POINTS', r.data.error);
  r = await call('POST', '/redemptions', { giftId: 2 }, CHILD); check('兑换周末打一天游戏(120) 成功', r.status === 201 && r.data.balance === bal1 - 120, `余额 ${bal1} → ${r.data.balance}`);
  const redId = r.data.redemption.id;
  r = await call('POST', '/redemptions', { giftId: 2 }, MOM); check('非小明角色不能兑换', r.status === 403);
  r = await call('GET', '/redemptions?status=pending'); check('GET /redemptions 待兑现', r.data.some((x) => x.id === redId), `${r.data.length} 条待兑现`);
  r = await call('POST', `/redemptions/${redId}/fulfill`, {}, MOM); check('父母确认兑现', r.status === 200 && r.data.status === 'fulfilled');
  r = await call('POST', `/redemptions/${redId}/fulfill`, {}, MOM); check('重复兑现拦截', r.status === 409, r.data.error);

  console.log('\n[5] 好友排行与 PK');
  r = await call('GET', '/friends/leaderboard'); check('GET /friends/leaderboard', r.data.length === 6, r.data.map((x) => `${x.rank}.${x.name}(${x.total})`).join(' '));
  r = await call('GET', `/friends/compare/${RED}`); check('GET /friends/compare/小红', r.data.dims.length === 5, `${r.data.score.me}:${r.data.score.friend} ${r.data.verdict}`);
  r = await call('GET', '/friends/compare/999'); check('不存在好友 404', r.status === 404);

  console.log('\n[6] 管理员 CRUD 与规则配置');
  r = await call('GET', '/admin/kpi'); check('GET /admin/kpi', r.status === 200, JSON.stringify(r.data));
  r = await call('POST', '/tasks', { name: '测试任务-整理书包', category: '学习习惯', points: 4, icon: '🎒' }, ADMIN); check('POST /tasks 新增', r.status === 201, `#${r.data.id}`);
  const tid = r.data.id;
  r = await call('PUT', `/tasks/${tid}`, { points: 6 }, ADMIN); check('PUT /tasks 修改', r.data.points === 6);
  r = await call('POST', '/tasks', { name: 'x', category: '不存在', points: 4 }, ADMIN); check('POST /tasks 非法分类拦截', r.status === 400, r.data.error);
  r = await call('POST', '/tasks', { name: '越权', category: '学习习惯', points: 4 }, MOM); check('非管理员 CRUD 拦截', r.status === 403);
  r = await call('DELETE', `/tasks/${tid}`, null, ADMIN); check('DELETE /tasks 删除', r.data.ok);
  r = await call('POST', '/gifts', { name: '测试礼物-拼图', type: 'toy', cost: 66, icon: '🧩', stock: 5 }, ADMIN); check('POST /gifts 新增', r.status === 201);
  const gid = r.data.id;
  r = await call('PUT', `/gifts/${gid}`, { cost: 88 }, ADMIN); check('PUT /gifts 修改', r.data.cost === 88);
  r = await call('DELETE', `/gifts/${gid}`, null, ADMIN); check('DELETE /gifts 删除', r.data.ok);
  r = await call('PUT', '/settings', { grandparent_daily_bonus_limit: 15 }, ADMIN); check('PUT /settings 上限改为 15', r.data.find((s) => s.key === 'grandparent_daily_bonus_limit').value === '15');
  q = (await call('GET', '/grandparent/quota')).data; check('额度随配置实时变化', q.limit === 15, `剩余 ${q.remaining}`);
  r = await call('PUT', '/settings', { grandparent_daily_bonus_limit: 10 }, ADMIN); check('PUT /settings 恢复为 10', r.status === 200);
  r = await call('GET', '/audit?role=grandparent&type=bonus'); check('GET /audit 按角色+类型筛选', r.data.length > 0 && r.data.every((a) => a.actor_role === 'grandparent' && a.type === 'bonus'), `${r.data.length} 条`);
  r = await call('GET', '/audit?limit=1000'); check('GET /audit 全量', r.data.length > 50, `${r.data.length} 条`);

  console.log(`\n== 结果：${pass} 通过，${fail} 失败 ==`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
