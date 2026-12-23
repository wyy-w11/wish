export interface CatalogWish {
  id: string;
  name: string;
  category: '积木玩具' | '科技数码' | '户外运动' | '美食大餐' | '亲子出游' | '搞笑特权';
  type: 'toy' | 'privilege';
  refCost: number;
  icon: string;
  imageUrl?: string;
  desc: string;
}

export const WAREHOUSE_CATEGORIES = ['全部', '积木玩具', '科技数码', '户外运动', '美食大餐', '亲子出游', '搞笑特权'] as const;

export const WISH_CATALOG: CatalogWish[] = [
  // 1. 积木玩具 (10)
  { id: 'w1', name: '乐高机械组超跑', category: '积木玩具', type: 'toy', refCost: 360, icon: '🏎️', imageUrl: '/gifts/rc_car.jpg', desc: '炫酷可动齿轮机械超跑积木套装' },
  { id: 'w2', name: '乐高霍格沃茨城堡', category: '积木玩具', type: 'toy', refCost: 520, icon: '🏰', imageUrl: '/gifts/lego.jpg', desc: '魔法城堡大型拼装积木，超有成就感' },
  { id: 'w3', name: '磁性百变建构片 100 片', category: '积木玩具', type: 'toy', refCost: 160, icon: '🧲', desc: '自由搭建摩天轮、城堡与立体轨道' },
  { id: 'w4', name: '高达拼装模型（入门版）', category: '积木玩具', type: 'toy', refCost: 140, icon: '🤖', desc: '帅气机甲拼装，锻炼耐心与动手力' },
  { id: 'w5', name: '奥特曼豪华变身套装', category: '积木玩具', type: 'toy', refCost: 180, icon: '⚡', desc: '声光特效齐备的英雄变身器' },
  { id: 'w6', name: '毛绒超大恐龙抱枕', category: '积木玩具', type: 'toy', refCost: 110, icon: '🦕', desc: '软乎乎一米长恐龙，睡觉超安心' },
  { id: 'w7', name: '盲盒手办全套抽 3 个', category: '积木玩具', type: 'toy', refCost: 190, icon: '🎁', desc: '任选最喜欢的潮玩盲盒连拆 3 盒！' },
  { id: 'w8', name: '3D 立体金属拼图', category: '积木玩具', type: 'toy', refCost: 95, icon: '🧩', desc: '航天火箭/古建筑精致金属拼装摆件' },
  { id: 'w9', name: '水弹软胶电动发射器', category: '积木玩具', type: 'toy', refCost: 150, icon: '🔫', desc: '安全吸水软弹，院子里打靶超酷' },
  { id: 'w10', name: '微缩食玩 DIY 烘焙屋', category: '积木玩具', type: 'toy', refCost: 120, icon: '🧁', desc: '亲手拼装带小夜灯的迷你甜品店' },

  // 2. 科技数码 (10)
  { id: 'w11', name: '儿童复古拍立得相机', category: '科技数码', type: 'toy', refCost: 260, icon: '📸', desc: '随时记录生活，热敏打印黑白涂鸦照' },
  { id: 'w12', name: '入门级四轴迷你无人机', category: '科技数码', type: 'toy', refCost: 340, icon: '🛸', desc: '带防撞保护圈，公园空地酷炫起飞' },
  { id: 'w13', name: '3D 打印涂鸦魔术笔', category: '科技数码', type: 'toy', refCost: 130, icon: '🖊️', desc: '低温安全耗材，把平面画变成立体模型' },
  { id: 'w14', name: '电子编程积木机器人', category: '科技数码', type: 'toy', refCost: 420, icon: '🦾', desc: '手机图形化编程控制机器人走迷宫' },
  { id: 'w15', name: '高倍生物学生显微镜', category: '科技数码', type: 'toy', refCost: 220, icon: '🔬', desc: '附带洋葱表皮标本，探索微观世界' },
  { id: 'w16', name: '蓝牙酷炫发光头戴耳机', category: '科技数码', type: 'toy', refCost: 170, icon: '🎧', desc: '儿童护耳音量限制，听故事看动画专用' },
  { id: 'w17', name: '星空银河投影小夜灯', category: '科技数码', type: 'toy', refCost: 90, icon: '🌌', desc: '把整个旋转星云投影到卧室天花板' },
  { id: 'w18', name: '电子手绘液晶大画板', category: '科技数码', type: 'toy', refCost: 85, icon: '📱', desc: '一键清屏环保护眼，随时练字画画' },
  { id: 'w19', name: '智能磁悬浮地球仪', category: '科技数码', type: 'toy', refCost: 240, icon: '🌍', desc: '带 LED 灯光悬浮旋转，地理启蒙神器' },
  { id: 'w20', name: 'Switch 热门游戏卡带 1 张', category: '科技数码', type: 'toy', refCost: 380, icon: '🎮', imageUrl: '/gifts/game_day.jpg', desc: '自选一张全家都能一起玩的合家欢卡带' },

  // 3. 户外运动 (10)
  { id: 'w21', name: '酷炫发光双翘滑板', category: '户外运动', type: 'toy', refCost: 210, icon: '🛹', desc: '夜滑自带炫彩轮灯，广场最靓的仔' },
  { id: 'w22', name: '可调码直排轮滑鞋套装', category: '户外运动', type: 'toy', refCost: 290, icon: '🛼', desc: '含头盔与全套护具，畅享风一样的速度' },
  { id: 'w23', name: '专业 5 号耐磨儿童篮球', category: '户外运动', type: 'toy', refCost: 110, icon: '🏀', desc: '高弹防滑手感，周末和爸爸单挑！' },
  { id: 'w24', name: '超轻碳素亲子羽毛球拍', category: '户外运动', type: 'toy', refCost: 130, icon: '🏸', desc: '双拍装含耐打球，晚饭后楼下对打' },
  { id: 'w25', name: '夏日电动连发大水枪', category: '户外运动', type: 'toy', refCost: 100, icon: '💦', desc: '射程超远，暑假打水仗全场 MVP' },
  { id: 'w26', name: '巨型老鹰/太空人风筝', category: '户外运动', type: 'toy', refCost: 65, icon: '🪁', desc: '微风易起飞，带防缠绕轮盘线轴' },
  { id: 'w27', name: '夜光飞盘亲子套装', category: '户外运动', type: 'toy', refCost: 55, icon: '🥏', desc: '软硅胶不伤手，草坪奔跑超解压' },
  { id: 'w28', name: '儿童专业防雾泳镜泳帽', category: '户外运动', type: 'toy', refCost: 90, icon: '🏊', desc: '高清广角视野，泳池里化身小飞鱼' },
  { id: 'w29', name: '室内悬挂式迷你投篮架', category: '户外运动', type: 'toy', refCost: 120, icon: '⛹️', desc: '挂在门后随时练习三分球，下雨也能玩' },
  { id: 'w30', name: '儿童山地变速自行车', category: '户外运动', type: 'toy', refCost: 600, icon: '🚲', imageUrl: '/gifts/bicycle.jpg', desc: '轻量化减震车架，周末绿道骑行兜风' },

  // 4. 美食大餐 (10)
  { id: 'w31', name: '芝士拉丝大披萨一顿', category: '美食大餐', type: 'privilege', refCost: 140, icon: '🍕', desc: '自选榴莲/培根双拼大披萨+烤翅！' },
  { id: 'w32', name: '回转寿司放开吃 10 盘', category: '美食大餐', type: 'privilege', refCost: 180, icon: '🍣', desc: '三文鱼、玉子烧、鳗鱼寿司随便拿！' },
  { id: 'w33', name: '全家铜锅/番茄大火锅', category: '美食大餐', type: 'privilege', refCost: 220, icon: '🍲', desc: '肥牛、虾滑、毛肚安排得明明白白' },
  { id: 'w34', name: '自选奶茶/鲜果茶 1 大杯', category: '美食大餐', type: 'privilege', refCost: 45, icon: '🧋', desc: '少糖去冰加珍珠波波，快乐续命水！' },
  { id: 'w35', name: '零食大礼包超市 3 分钟任装', category: '美食大餐', type: 'privilege', refCost: 160, icon: '🛒', desc: '小篮子装满为止（限额内自选零食）' },
  { id: 'w36', name: '现烤草莓奶油小蛋糕', category: '美食大餐', type: 'privilege', refCost: 75, icon: '🍰', desc: '不是生日也能享受的仪式感甜品！' },
  { id: 'w37', name: '夜市烤冷面 + 狼牙土豆套餐', category: '美食大餐', type: 'privilege', refCost: 50, icon: '🍢', desc: '爸妈陪逛夜市，解锁街头美味双拼' },
  { id: 'w38', name: '冰淇淋自由券（任选 3 球）', category: '美食大餐', type: 'privilege', refCost: 60, icon: '🍦', imageUrl: '/gifts/icecream.jpg', desc: '巧克力、抹茶、草莓三拼甜筒！' },
  { id: 'w39', name: '肯德基黄金炸鸡全家桶', category: '美食大餐', type: 'privilege', refCost: 200, icon: '🍗', imageUrl: '/gifts/kfc_feast.jpg', desc: '脆皮鸡腿+蛋挞+薯条一次吃到爽' },
  { id: 'w40', name: '家庭 DIY 自制章鱼小丸子夜', category: '美食大餐', type: 'privilege', refCost: 80, icon: '🍡', desc: '全家围坐一起烤小丸子、撒木鱼花！' },

  // 5. 亲子出游 (10)
  { id: 'w41', name: '周末海洋馆看海豚表演', category: '亲子出游', type: 'privilege', refCost: 320, icon: '🐬', desc: '打卡海底隧道、白鲸与梦幻水母馆' },
  { id: 'w42', name: '科技馆 4D 球幕影院一日游', category: '亲子出游', type: 'privilege', refCost: 180, icon: '🔭', imageUrl: '/gifts/telescope.jpg', desc: '体验火箭发射模拟与沉浸式太空球幕' },
  { id: 'w43', name: '野生动物园自驾喂长颈鹿', category: '亲子出游', type: 'privilege', refCost: 350, icon: '🦒', desc: '近距离投喂萌兽，拍一整天酷炫大片' },
  { id: 'w44', name: '室内大型蹦床主题公园', category: '亲子出游', type: 'privilege', refCost: 160, icon: '🤸', desc: '海绵池、攀岩墙、蜘蛛墙畅玩 2 小时' },
  { id: 'w45', name: '夏日水上乐园冲浪一天', category: '亲子出游', type: 'privilege', refCost: 340, icon: '🌊', desc: '造浪池 + 彩虹滑道，清凉玩到不想走' },
  { id: 'w46', name: '亲子卡丁车赛道极速体验', category: '亲子出游', type: 'privilege', refCost: 210, icon: '🏁', desc: '戴头盔开双人/儿童卡丁车飙 3 圈！' },
  { id: 'w47', name: '自然博物馆恐龙化石探秘', category: '亲子出游', type: 'privilege', refCost: 120, icon: '🦖', desc: '打卡巨型霸王龙骨架，买一枚纪念币' },
  { id: 'w48', name: '周末草坪露营烧烤野餐', category: '亲子出游', type: 'privilege', refCost: 280, icon: '🏕️', imageUrl: '/gifts/camping.jpg', desc: '搭帐篷、烤棉花糖、草坪踢球一整天' },
  { id: 'w49', name: '去萌宠乐园撸猫喂羊驼', category: '亲子出游', type: 'privilege', refCost: 220, icon: '🦙', imageUrl: '/gifts/pet_park.jpg', desc: '软萌小猫、柯尔鸭、羊驼亲密互动！' },
  { id: 'w50', name: '游乐园亲子畅玩通票', category: '亲子出游', type: 'privilege', refCost: 500, icon: '🎡', imageUrl: '/gifts/theme_park.jpg', desc: '摩天轮、过山车、旋转木马玩到闭园' },

  // 6. 搞笑特权 (10)
  { id: 'w51', name: '免做一次家务躺平卡', category: '搞笑特权', type: 'privilege', refCost: 80, icon: '🛋️', imageUrl: '/gifts/no_chores.jpg', desc: '合法摸鱼！盖毯子喝果汁看爸妈洗碗' },
  { id: 'w52', name: '“今天我当家”家庭总司令权', category: '搞笑特权', type: 'privilege', refCost: 150, icon: '👑', desc: '决定全家今晚吃什么、看什么、去哪散步！' },
  { id: 'w53', name: '爸爸扮大马骑脖子逛客厅', category: '搞笑特权', type: 'privilege', refCost: 40, icon: '🐴', desc: '搞笑互动特权：爸爸必须认真配合演戏 5 分钟！' },
  { id: 'w54', name: '周末晚睡半小时猫头鹰券', category: '搞笑特权', type: 'privilege', refCost: 55, icon: '🦉', desc: '仅限周五/周六晚上，合法晚睡 30 分钟' },
  { id: 'w55', name: '免吃一道讨厌蔬菜豁免卡', category: '搞笑特权', type: 'privilege', refCost: 60, icon: '🥦', desc: '今天这盘香菜/苦瓜/胡萝卜可以合法跳过一次！' },
  { id: 'w56', name: '让爸妈各夸我 1 分钟彩虹屁', category: '搞笑特权', type: 'privilege', refCost: 30, icon: '🌈', desc: '不许词穷！爸爸妈妈轮流花式夸奖 60 秒' },
  { id: 'w57', name: '私人家庭电影院（零食管够）', category: '搞笑特权', type: 'privilege', refCost: 90, icon: '🎬', imageUrl: '/gifts/movie_night.jpg', desc: '关灯拉窗帘，爆米花管够看动画大片' },
  { id: 'w58', name: '睡前故事加时 20 分钟券', category: '搞笑特权', type: 'privilege', refCost: 45, icon: '📖', imageUrl: '/gifts/books.jpg', desc: '爸爸妈妈声情并茂多讲两章冒险故事！' },
  { id: 'w59', name: '指定爸妈拍一段搞笑舞蹈视频', category: '搞笑特权', type: 'privilege', refCost: 95, icon: '🕺', desc: '家庭珍藏黑历史：爸妈配合跳一段热门舞！' },
  { id: 'w60', name: '作业写完免额外练习册 1 次', category: '搞笑特权', type: 'privilege', refCost: 110, icon: '🎉', desc: '校内作业全对的前提下，免除一次家长自加题！' },
];
