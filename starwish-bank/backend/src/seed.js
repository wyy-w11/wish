// 种子数据：含 6 位数字 ID、默认家庭绑定、管理员授权、实物玩具照片、好友申请与私聊/群聊记录（兼容 Supabase PostgreSQL 与本地 SQLite）
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function seed({ run, get, transaction, fmt }) {
  const rand = mulberry32(20260520);
  const nowDate = new Date();

  function at(daysAgo, hh, mm = 0) {
    const d = new Date(nowDate);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hh, mm, Math.floor(rand() * 59), 0);
    if (d > nowDate) {
      const back = new Date(nowDate.getTime() - (60 + Math.floor(rand() * 600)) * 1000);
      return fmt(back);
    }
    return fmt(d);
  }

  await transaction(async () => {
    // ---------- 默认家庭 ----------
    const famId = (await run(
      'INSERT INTO families (name, invite_code, creator_id, created_at) VALUES (?,?,?,?)',
      ['小明的温馨星愿家', '886620', 1, at(14, 8)]
    )).lastInsertRowid;

    // ---------- 用户 ----------
    const users = [
      ['100001', 'admin', '爸爸（管理员）', 'admin', '🧑‍💼', '家庭积分系统创建者与管理员', famId, '爸爸(创建者)', 1, 0],
      ['100002', 'xiaoming', '小明', 'child', '👦', '三年级小学生，梦想成为宇航员 🚀', famId, '孩子', 0, 0],
      ['100003', 'mama', '妈妈', 'parent', '👩', '温柔又细心的“首席打分官”', famId, '妈妈', 1, 0],
      ['100004', 'baba', '爸爸', 'parent', '👨', '周末运动搭子 & 作业检查员', famId, '爸爸', 0, 0],
      ['100005', 'yeye', '爷爷', 'grandparent', '👴', '最爱给孙子点赞的爷爷', famId, '爷爷', 0, 1],
      ['100006', 'nainai', '奶奶', 'grandparent', '👵', '暖心评论担当', famId, '奶奶', 0, 1],
      ['100007', 'xiaohong', '小红', 'friend', '👧', '班级阅读之星', null, '同班好友', 0, 0],
      ['100008', 'xiaogang', '小刚', 'friend', '🧒', '运动小飞侠', null, '同班好友', 0, 0],
      ['100009', 'xiaomei', '小美', 'friend', '👱‍♀️', '家务小能手', null, '同班好友', 0, 0],
      ['100010', 'xiaole', '小乐', 'friend', '🧑', '快乐小画家', null, '同班好友', 0, 0],
      ['100011', 'xiaotian', '小天', 'friend', '🧑‍🚀', '天文小迷弟', null, '同班好友', 0, 0],
    ];
    const U = {};
    for (const u of users) {
      const uid = (await run(
        `INSERT INTO users (uid_code, username, name, role, avatar, password, bio, family_id, relation, is_family_admin, senior_mode)
         VALUES (?,?,?,?,?,'1234',?,?,?,?,?)`,
        u
      )).lastInsertRowid;
      U[u[2]] = uid;
    }
    const ADMIN = U['爸爸（管理员）'], CHILD = U['小明'], MOM = U['妈妈'], DAD = U['爸爸'], GPA = U['爷爷'], GMA = U['奶奶'];

    // ---------- 好友关系 ----------
    const addFriend = async (reqId, addrId, status, msg, d) => {
      const t = at(d, 16, 20);
      await run(
        'INSERT INTO friendships (requester_id, addressee_id, status, message, created_at, updated_at) VALUES (?,?,?,?,?,?)',
        [reqId, addrId, status, msg, t, t]
      );
    };
    await addFriend(CHILD, U['小红'], 'accepted', '小红我们一起打卡阅读吧！', 10);
    await addFriend(CHILD, U['小刚'], 'accepted', '周末一起比拼跳绳！', 9);
    await addFriend(U['小美'], CHILD, 'accepted', '小明加个好友互相督促呀～', 8);
    await addFriend(U['小乐'], CHILD, 'pending', '我是小乐（ID 100010），一起攒积分换礼物吧！', 1);

    // ---------- 日常任务 ----------
    const tasks = [
      ['按时完成家庭作业', '学习习惯', 10, '📚', '放学后自觉完成当天作业，字迹工整'],
      ['课外阅读 30 分钟', '学习习惯', 8, '📖', '阅读课外书并说出一个有趣的情节'],
      ['练字一页', '学习习惯', 5, '✍️', '认真临摹一页字帖'],
      ['背诵一首古诗', '学习习惯', 6, '📜', '能流利背诵并解释诗意'],
      ['整理自己的房间', '家务劳动', 8, '🧹', '书桌、床铺、玩具归位'],
      ['帮忙洗碗', '家务劳动', 6, '🍽️', '饭后主动帮忙洗碗擦桌'],
      ['倒垃圾并分类', '家务劳动', 3, '🗑️', '正确完成垃圾分类'],
      ['给植物浇水', '家务劳动', 3, '🪴', '照顾阳台上的小绿植'],
      ['跳绳 500 下', '运动健康', 8, '🤸', '分组完成 500 下跳绳'],
      ['户外运动 1 小时', '运动健康', 10, '⚽', '踢球、骑车、跑步均可'],
      ['21:30 前上床睡觉', '早睡早起', 5, '🌙', '洗漱完毕按时熄灯'],
      ['7:00 前自己起床', '早睡早起', 5, '☀️', '不赖床、自己穿衣叠被'],
    ];
    const taskIds = [];
    for (const t of tasks) {
      const tid = (await run('INSERT INTO tasks (name, category, points, icon, description) VALUES (?,?,?,?,?)', t)).lastInsertRowid;
      taskIds.push(tid);
    }

    // ---------- 心愿礼物 ----------
    const gifts = [
      ['乐高星际战舰', 'toy', 300, '🚀', '/gifts/lego.jpg', '1200+ 颗粒的超酷星际战舰，小明的头号心愿！', 3, 1],
      ['周末打一天游戏', 'privilege', 120, '🎮', '/gifts/game_day.jpg', '周末可以畅玩一天喜欢的游戏（需保护视力）', 99, 0],
      ['游乐园亲子一日游', 'privilege', 500, '🎡', '/gifts/theme_park.jpg', '全家一起去游乐园疯玩一整天', 5, 0],
      ['免做一次家务卡', 'privilege', 80, '🎫', '/gifts/no_chores.jpg', '合法躺平摸鱼卡！可抵消任意一次家务任务', 99, 0],
      ['科幻绘本套装', 'toy', 150, '📚', '/gifts/books.jpg', '《太空探险》系列精装科幻绘本套装', 10, 0],
      ['肯德基大餐', 'privilege', 200, '🍗', '/gifts/kfc_feast.jpg', '周末和爸爸妈妈去吃一顿肯德基全家桶', 99, 0],
      ['遥控越野赛车', 'toy', 260, '🏎️', '/gifts/rc_car.jpg', '四驱遥控越野车，大橡胶胎可爬坡涉水', 4, 0],
      ['天文望远镜', 'toy', 450, '🔭', '/gifts/telescope.jpg', '入门级折射式天文望远镜，一起看月亮环形山', 2, 0],
    ];
    const giftIds = [];
    for (const g of gifts) {
      const gid = (await run(
        'INSERT INTO gifts (name, type, cost, icon, image_url, description, stock, is_top_wish) VALUES (?,?,?,?,?,?,?,?)',
        g
      )).lastInsertRowid;
      giftIds.push(gid);
    }

    const audit = async (actorId, action, type, detail, created) => {
      const u = await get('SELECT name, role FROM users WHERE id = ?', [actorId]);
      await run(
        'INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, type, detail, created_at) VALUES (?,?,?,?,?,?,?)',
        [actorId, u.name, u.role, action, type, detail, created]
      );
    };

    // ---------- 系统参数 ----------
    const settings = [
      ['grandparent_daily_bonus_limit', '10', '爷爷奶奶每日额外加分上限（分）'],
      ['parent_max_task_points', '30', '父母单次打分最高分值（分）'],
      ['family_name', '小明的温馨星愿家', '家庭积分屋名称'],
    ];
    for (const s of settings) {
      await run('INSERT INTO settings (key, value, label, updated_at) VALUES (?,?,?,?)', [...s, at(14, 9)]);
    }
    await audit(ADMIN, '创建家庭「小明的温馨星愿家」（邀请码 886620）', 'config', '默认创建者为管理员', at(14, 9, 2));
    await audit(ADMIN, '初始化系统参数：爷爷奶奶每日加分上限 10 分', 'config', '系统初始化', at(14, 9, 5));

    // ---------- 近 14 天积分流水 ----------
    const addLog = async (delta, type, category, taskId, desc, comment, operator, created) => {
      await run(
        `INSERT INTO point_logs (child_id, delta, type, category, task_id, description, comment, operator_id, created_at)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [CHILD, delta, type, category, taskId, desc, comment, operator, created]
      );
      const opName = (await get('SELECT name FROM users WHERE id = ?', [operator])).name;
      await audit(operator, `${opName}${delta >= 0 ? '为小明加' : '扣减小明'} ${Math.abs(delta)} 分：${desc}`, type === 'redeem' ? 'redeem' : 'points', comment || '', created);
    };

    await addLog(50, 'adjust', '期初结转', null, '期初积分结转（上月余额）', '新学期继续加油！', ADMIN, at(14, 8));

    const praise = ['太棒了！', '继续保持！', '进步很大，妈妈为你骄傲', '认真负责，点赞！', '坚持就是胜利', '做得非常好', '自觉性越来越强啦', ''];
    for (let d = 13; d >= 0; d--) {
      const picks = new Set([0, rand() < 0.5 ? 10 : 11]);
      const extra = d === 0 ? 1 : 2 + Math.floor(rand() * 2);
      while (picks.size < 2 + extra) picks.add(Math.floor(rand() * tasks.length));
      let hour = 17;
      for (const ti of [...picks]) {
        const t = tasks[ti];
        const op = rand() < 0.6 ? MOM : DAD;
        const delta = t[2] + (rand() < 0.2 ? 2 : 0);
        const h = t[1] === '早睡早起' ? (ti === 11 ? 7 : 21) : hour++;
        await addLog(delta, 'task', t[1], taskIds[ti], t[0], praise[Math.floor(rand() * praise.length)], op, at(d, h, Math.floor(rand() * 50)));
      }
    }

    // ---------- 兑换记录 ----------
    const r1At = at(6, 19, 20);
    await addLog(-80, 'redeem', '礼物兑换', null, '兑换心愿：免做一次家务卡', '', CHILD, r1At);
    await run(
      `INSERT INTO redemptions (gift_id, child_id, gift_name, cost, status, created_at, fulfilled_at, fulfilled_by)
       VALUES (?, ?, '免做一次家务卡', 80, 'fulfilled', ?, ?, ?)`,
      [giftIds[3], CHILD, r1At, at(5, 18), MOM]
    );
    await audit(MOM, '确认兑现：免做一次家务卡', 'redeem', '已发放', at(5, 18));
    const r2At = at(2, 20, 10);
    await addLog(-200, 'redeem', '礼物兑换', null, '兑换心愿：肯德基大餐', '', CHILD, r2At);
    await run(
      `INSERT INTO redemptions (gift_id, child_id, gift_name, cost, status, created_at)
       VALUES (?, ?, '肯德基大餐', 200, 'pending', ?)`,
      [giftIds[5], CHILD, r2At]
    );

    // ---------- 小明表现动态（5 条） ----------
    const posts = [
      [4, '今天自己把书桌和衣柜整理得整整齐齐，妈妈说像新的一样！', '🧹', '家务劳动'],
      [3, '跳绳突破 600 下啦，比上周多了 100 下，手臂酸酸的但好开心！', '🤸', '运动健康'],
      [2, '读完了《海底两万里》，最喜欢鹦鹉螺号和尼摩船长！', '📖', '学习习惯'],
      [1, '连续一周 21:30 前睡觉，早上 6:50 就自己起床啦～', '🌙', '早睡早起'],
      [0, '数学小测得了 98 分！错题已经认真订正好了 💪', '📚', '学习习惯'],
    ];
    const postIds = [];
    for (const [d, content, emoji, cat] of posts) {
      const created = at(d, 18, 30);
      const id = (await run(
        'INSERT INTO posts (author_id, content, emoji, category, created_at) VALUES (?,?,?,?,?)',
        [CHILD, content, emoji, cat, created]
      )).lastInsertRowid;
      await audit(CHILD, `小明发布表现动态：${content.slice(0, 16)}…`, 'post', cat, created);
      postIds.push({ id, d });
    }

    const like = async (pi, uid, h = 19) => {
      const created = at(postIds[pi].d, h, Math.floor(rand() * 50));
      await run('INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?,?,?)', [postIds[pi].id, uid, created]);
      const n = (await get('SELECT name FROM users WHERE id = ?', [uid])).name;
      await audit(uid, `${n} 点赞了小明的动态`, 'like', `动态 #${postIds[pi].id}`, created);
    };
    const comment = async (pi, uid, content, bonus = 0, h = 20) => {
      const created = at(postIds[pi].d, h, Math.floor(rand() * 50));
      await run('INSERT INTO comments (post_id, user_id, content, bonus, created_at) VALUES (?,?,?,?,?)', [postIds[pi].id, uid, content, bonus, created]);
      const n = (await get('SELECT name FROM users WHERE id = ?', [uid])).name;
      await audit(uid, `${n} 评论：${content}`, 'comment', `动态 #${postIds[pi].id}`, created);
      if (bonus > 0) {
        await addLog(bonus, 'bonus', '宠爱加分', null, `${n}额外宠爱加分`, content, uid, created);
      }
    };

    await like(0, MOM); await like(0, GPA); await like(0, GMA); await like(0, U['小美']);
    await comment(0, MOM, '整理得真整齐，妈妈为你骄傲！');
    await comment(0, GMA, '乖孙子真能干，奶奶奖励你！', 5);
    await comment(0, U['小美'], '哇，比我的房间还干净，下次教教我～');

    await like(1, DAD); await like(1, GPA); await like(1, U['小刚']); await like(1, U['小红']);
    await comment(1, DAD, '坚持锻炼，周末爸爸陪你比赛！');
    await comment(1, GPA, '好小子，身体棒棒的！爷爷加分！', 5);
    await comment(1, U['小刚'], '我 650 下，来 PK 呀 😎');

    await like(2, MOM); await like(2, GMA); await like(2, U['小红']); await like(2, U['小天']);
    await comment(2, MOM, '读书笔记也写得很棒，继续加油！');
    await comment(2, GPA, '爷爷小时候也爱看这本书！', 2);
    await comment(2, GMA, '多读书，长大当科学家！', 2);
    await comment(2, U['小红'], '我也喜欢！我们交换书看吧 📚');

    await like(3, MOM); await like(3, DAD); await like(3, GMA); await like(3, U['小乐']);
    await comment(3, DAD, '作息规律，精神面貌一级棒！');
    await comment(3, GMA, '早睡早起身体好，奶奶给你点赞！', 5);
    await comment(3, U['小乐'], '我也要向你学习早睡！');

    await like(4, MOM); await like(4, GPA); await like(4, U['小红']);
    await comment(4, MOM, '细心订正错题，这个习惯特别好！', 0, 19);
    await comment(4, GMA, '奶奶的乖孙子最聪明啦！', 2, 19);

    // ---------- 小伙伴分维度数据 ----------
    const fs = [
      ['小红', 620, 260, 150, 120, 90, '读书使我快乐 📚'],
      ['小刚', 545, 120, 110, 235, 80, '生命在于运动 ⚽'],
      ['小美', 480, 180, 160, 70, 70, '家务小能手就是我 🧽'],
      ['小乐', 395, 130, 95, 110, 60, '画画和跳绳我都爱 🎨'],
      ['小天', 310, 105, 80, 70, 55, '目标是星辰大海 🔭'],
    ];
    for (const [n, ...rest] of fs) {
      await run('INSERT INTO friend_stats (user_id, total, study, chores, sports, sleep, motto) VALUES (?,?,?,?,?,?,?)', [U[n], ...rest]);
    }

    // ---------- 群聊与私聊初始会话 ----------
    const createRoom = async (type, name, familyId, creatorId, directKey, memberIds, created) => {
      const rid = (await run(
        'INSERT INTO chat_rooms (type, name, family_id, creator_id, direct_key, created_at) VALUES (?,?,?,?,?,?)',
        [type, name, familyId, creatorId, directKey, created]
      )).lastInsertRowid;
      for (const uid of memberIds) {
        await run('INSERT INTO chat_room_members (room_id, user_id, joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING', [rid, uid, created]);
      }
      return rid;
    };
    const addMsg = async (rid, senderId, msgType, content, meta, created) => {
      await run(
        'INSERT INTO chat_messages (room_id, sender_id, msg_type, content, meta_json, created_at) VALUES (?,?,?,?,?,?)',
        [rid, senderId, msgType, content, meta ? JSON.stringify(meta) : null, created]
      );
    };

    const famGroup = await createRoom('family', '🏡 温馨一家人群', famId, ADMIN, null, [ADMIN, CHILD, MOM, DAD, GPA, GMA], at(14, 9));
    await addMsg(famGroup, ADMIN, 'system', '爸爸（管理员）创建了家庭群「温馨一家人群」', null, at(14, 9));
    await addMsg(famGroup, MOM, 'text', '小明这周坚持早睡早起，还主动洗碗，大家都给点个赞！', null, at(1, 20, 10));
    await addMsg(famGroup, GMA, 'text', '乖孙真棒！这周末来奶奶家吃大饺子 🥟', null, at(1, 20, 15));
    await addMsg(famGroup, CHILD, 'text', '谢谢奶奶！离乐高星际战舰只差最后 22 分啦 🚀', null, at(0, 18, 45));

    const frGroup = await createRoom('friends', '🚀 三年级星愿打卡小队', null, CHILD, null, [CHILD, U['小红'], U['小刚'], U['小美']], at(8, 12));
    await addMsg(frGroup, CHILD, 'text', '大家今天都完成阅读和跳绳任务了吗？', null, at(1, 17, 30));
    await addMsg(frGroup, U['小红'], 'text', '我刚读完 30 分钟科普书，+8 分到手！', null, at(1, 17, 45));
    await addMsg(frGroup, U['小刚'], 'text', '跳绳 500 下完成，明天继续 PK！', null, at(0, 16, 20));

    const dmMom = await createRoom('direct', '妈妈 & 小明', famId, MOM, `dm:${Math.min(MOM, CHILD)}:${Math.max(MOM, CHILD)}`, [MOM, CHILD], at(6, 18));
    await addMsg(dmMom, MOM, 'fulfill', '妈妈已确认发奖：【免做一次家务卡】', { giftName: '免做一次家务卡', cost: 80 }, at(5, 18, 0));
    await addMsg(dmMom, CHILD, 'redeem', '小明申请兑换心愿：【肯德基大餐】（消耗 200 分）', { giftName: '肯德基大餐', cost: 200 }, at(2, 20, 10));
    await addMsg(dmMom, MOM, 'score', '妈妈为你打分 +10 分：按时完成家庭作业', { taskName: '按时完成家庭作业', points: 10, comment: '今天字迹特别工整！' }, at(0, 19, 10));
    await addMsg(dmMom, CHILD, 'text', '谢谢妈妈！周末我们去吃肯德基吧 🍗', null, at(0, 19, 12));

    const dmGma = await createRoom('direct', '奶奶 & 小明', famId, GMA, `dm:${Math.min(GMA, CHILD)}:${Math.max(GMA, CHILD)}`, [GMA, CHILD], at(4, 19));
    await addMsg(dmGma, GMA, 'bonus', '奶奶送出宠爱加分 +2 分：奶奶的乖孙子最聪明啦！', { points: 2 }, at(0, 19, 15));
    await addMsg(dmGma, CHILD, 'text', '谢谢奶奶，我会继续加油哒 ❤️', null, at(0, 19, 18));
  });
}

module.exports = { seed };
