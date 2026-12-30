#!/usr/bin/env node
// v7.0 Universal All-Occasion Self-Contained Gallery Builder (100% Pure AI, ZERO cheap 0-AI stickers, 0 external image src!).
// Strictly separates Ordinary-User Single-Image ("单图拟异形 / 画内全效") vs Full-Permission 3-Slot ("四大拓扑真透明三件套"),
// and covers ALL 8 year-round scenarios + 20 distilled visual effect engines!
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';

const ALL_ITEMS = [
  // ===================== 通道一：📱 普通用户专属 · 单图拟异形 / 画内全效（仅传 1 张封面图.jpg · 0 挂件）=====================
  // v7.0 全年 365 天通用全场景新品 (6 款)
  { id: 'v6-si-aurora-wish',         perm: 'single', scene: 'romance',  input: null,                                    inputLabel: '365天浪漫 · 冰岛极光', style: '浪漫风景大片 · 极光流星许愿', title: '冰岛翡翠极光雪夜玻璃屋',     wishes: '极光见证，岁岁欢喜' },
  { id: 'v6-si-glass-fluid',         perm: 'single', scene: 'tech',     input: null,                                    inputLabel: '现代极简 · 玻璃拟态', style: '玻璃拟态 × 流体渐变 · 光环锁开', title: '磨砂玻璃拟态全息流体卡',     wishes: '灵感爆棚，万事顺意' },
  { id: 'v6-si-pixel-game',          perm: 'single', scene: 'tech',     input: null,                                    inputLabel: '复古掌机 · 16-bit 像素', style: '16-bit 像素 RPG · 开宝箱喷币', title: '像素猫骑士开史诗宝箱',       wishes: '欧气爆棚，掉落史诗宝箱' },
  { id: 'v6-si-capybara-chill',      perm: 'single', scene: 'fun',      input: null,                                    inputLabel: '群聊整活 · 佛系卡皮巴拉', style: '搞笑治愈 · 顶三橘泡温泉搭开', title: '卡皮巴拉顶三橘泡温泉',       wishes: '情绪稳定，只收巨款' },
  { id: 'v6-si-birthday-cake',       perm: 'single', scene: 'life',     input: null,                                    inputLabel: '365天生日 · 草莓奶油', style: '生日仪式感 · 烛光暖照「开」', title: '草莓奶油烛光许愿蛋糕',       wishes: '生日快乐，所愿皆甜' },
  { id: 'v6-si-luxury-leather',      perm: 'single', scene: 'life',     input: null,                                    inputLabel: '商务/婚庆 · 高定小牛皮', style: '静奢高定 · 荔枝纹皮黄铜扣对开', title: '酒红荔枝纹小牛皮黄铜扣',     wishes: '致谢相伴，前程似锦' },

  // v5.0 单图拟异形 · 3D 器物悬空与破壳破屏 (8 款)
  { id: 'v5-si-box-panda',           perm: 'single', scene: 'daily',    input: 'web-samples/06-real-panda.jpg',         inputLabel: '实拍大熊猫',         style: '单图拟异形 · 悬空翡翠竹筒',   title: '悬空翡翠竹筒大熊猫派福',     wishes: '竹报平安，国宝派福' },
  { id: 'v5-si-box-blister',         perm: 'single', scene: 'daily',    input: 'web-samples/09-real-corgi.jpg',         inputLabel: '实拍微笑柯基',       style: '单图拟异形 · 吸塑盲盒破壳',   title: '潮玩吸塑盲盒破壳柯基',       wishes: '拆盒暴富，柿柿如意' },
  { id: 'v5-si-box-mahjong',         perm: 'single', scene: 'fun',      input: null,                                    inputLabel: '牌桌整活 · 白玉麻将', style: '单图拟异形 · 翡翠麻将推牌',   title: '翡翠白玉麻将推牌招财猫',     wishes: '杠上开花，马到成功' },
  { id: 'v5-si-box-win98',           perm: 'single', scene: 'fun',      input: 'web-samples/03-real-anime.png',         inputLabel: '二次元动漫原图',     style: '拟真 UI · Win98 弹窗破屏',    title: 'Win98 贺岁弹窗破屏少女',     wishes: '弹窗暴富，欧气拉满' },
  { id: 'v5-si-box-hotpot',          perm: 'single', scene: 'daily',    input: 'web-samples/17-real-ramen.jpg',         inputLabel: '实拍日式拉面',       style: '美食拟物 · 沸腾红油火锅夹饺', title: '九宫格红油火锅夹金饺',       wishes: '热气腾腾，团圆暴富' },
  { id: 'single-ai-shiba',           perm: 'single', scene: 'daily',    input: 'web-samples/02-real-cat.jpg',           inputLabel: '实拍柴犬',           style: '单图拟异形 · 雕窗破框托开',   title: '实拍柴犬破窗双爪托「开」',   wishes: '柴源滚滚，好事成双' },
  { id: 'single-ai-goat2027',        perm: 'single', scene: 'festival', input: null,                                    inputLabel: '2027 丁未羊年限定',   style: '单图拟异形 · 敦煌跃龛绕开',   title: '2027 敦煌瑞羊跃龛贺岁',      wishes: '丁未大吉，喜气洋洋' },
  { id: 'single-ai-racing',          perm: 'single', scene: 'tech',     input: 'web-samples/04-real-game.jpg',          inputLabel: '3D 赛车游戏截图',    style: '单图拟异形 · 冲破火环撒币',   title: '贺岁赛车冲破神庙火环',       wishes: '一路飙升，欧气爆棚' },

  // v5.0 名画 / 摄影 / 电影跨界二创 (6 款)
  { id: 'v5-si-art-vangogh-cny',     perm: 'single', scene: 'art',      input: 'web-samples/15-real-vangogh.jpg',       inputLabel: '梵高《星月夜》',     style: '名画二创 · 星夜烟花牧羊',     title: '梵高星夜烟花 2027 瑞羊跃月', wishes: '星河烟火，瑞羊纳福' },
  { id: 'v5-si-art-pearl-cny',       perm: 'single', scene: 'art',      input: 'web-samples/19-real-pearl-earring.jpg', inputLabel: '维米尔《珍珠耳环》', style: '名画二创 · 红灯笼耳坠捧封',   title: '戴红灯笼耳坠的贺岁少女',     wishes: '明珠添喜，岁岁顺意' },
  { id: 'v5-si-art-fox-cyanotype',   perm: 'single', scene: 'art',      input: 'web-samples/08-real-red-fox.jpg',       inputLabel: '实拍雪地红狐',       style: '19世纪蓝晒 · 衔压岁红封',     title: '普鲁士蓝晒雪狐衔压岁红包',   wishes: '瑞狐衔福，岁岁长安' },
  { id: 'v5-si-art-fuji-koi',        perm: 'single', scene: 'art',      input: 'web-samples/13-real-fuji.jpg',          inputLabel: '实拍富士山',         style: '瑞士粗野海报 · 锦鲤跃初日',   title: '瑞士海报红日富士跃双鲤',     wishes: '红日初升，锦鲤跃门' },
  { id: 'v5-si-art-lantern-cinema',  perm: 'single', scene: 'romance',  input: 'web-samples/01-real-portrait.jpg',      inputLabel: '实拍和服双人',       style: '王家卫 35mm · 除夕提花灯',    title: '35mm 雨夜手提大红花灯',      wishes: '灯火阑珊，花灯贺岁' },
  { id: 'v5-si-bold-vapor-lion',     perm: 'single', scene: 'tech',     input: 'web-samples/14-real-tokyo-neon.jpg',    inputLabel: '实拍东京霓虹街',     style: '80s 蒸汽波 · 赛博醒狮衔封',   title: '蒸汽波 VHS 赛博醒狮霓虹街',  wishes: '赛博醒狮，红运全开' },

  // v5.0 非遗微距与先锋跨媒介 (11 款)
  { id: 'v5-si-bold-papercut-peony', perm: 'single', scene: 'festival', input: 'web-samples/11-real-peony.jpg',         inputLabel: '实拍洛阳牡丹',       style: '非遗纸雕 · 6 层背光灯影盒',   title: '6 层立体纸雕牡丹喜鹊闹春',   wishes: '花开富贵，喜鹊报春' },
  { id: 'v5-si-bold-embroidery-koi', perm: 'single', scene: 'festival', input: 'web-samples/16-real-koi.jpg',           inputLabel: '实拍红白锦鲤',       style: '非遗苏绣 · 盘金织锦微距',     title: '盘金苏绣双鲤戏春荷',         wishes: '锦绣前程，年年有余' },
  { id: 'v5-si-bold-glass-lantern',  perm: 'single', scene: 'art',      input: 'web-samples/10-real-kingfisher.jpg',    inputLabel: '实拍蓝翠鸟',         style: '哥特彩绘花窗 · 红梅映宫灯',   title: '琉璃花窗翠鸟衔红梅迎灯',     wishes: '春梅报喜，流光溢彩' },
  { id: 'v5-si-bold-riso-catband',   perm: 'single', scene: 'fun',      input: 'web-samples/07-real-orange-cat.jpg',    inputLabel: '实拍狸花猫',         style: 'Riso 孔版撕纸 · 敲锣拜年',    title: 'Riso 孔版敲锣打鼓拜年猫',    wishes: '锣鼓喧天，喵运亨通' },
  { id: 'v4-si-ai-cat-woodblock',    perm: 'single', scene: 'art',      input: 'web-samples/07-real-orange-cat.jpg',    inputLabel: '实拍狸花猫',         style: '双色木刻版画 · 猫爪按「开」', title: '双色木刻版画踏浪招财猫',     wishes: '版画传福，招财进宝' },
  { id: 'v4-si-ai-corgi-clay',       perm: 'single', scene: 'daily',    input: 'web-samples/09-real-corgi.jpg',         inputLabel: '实拍微笑柯基',       style: '阿德曼黏土 · 双爪搭「开」',   title: '定格黏土红围巾柯基顶元宝',   wishes: '头顶元宝，旺到冒泡' },
  { id: 'bold-01-manga',             perm: 'single', scene: 'tech',     input: null,                                    inputLabel: '原创 · 2027 羊角少女', style: '黑白日漫撕页 · 破壁指「开」', title: '黑白网点日漫羊角少女指开',   wishes: '破壁纳福，羊眉吐气' },
  { id: 'bold-02-chrome',            perm: 'single', scene: 'tech',     input: null,                                    inputLabel: '原创 · 2027 液态瑞羊', style: '赛博液态金属 · Y2K 激光',     title: '赛博液态铬银 2027 瑞羊',     wishes: '赛博开运，全速进账' },
  { id: 'bold-03-ink',               perm: 'single', scene: 'art',      input: null,                                    inputLabel: '原创 · 当代水墨贺春', style: '当代玄墨泼朱 · 飞白写意',     title: '玄墨泼朱飞白春韵极简',       wishes: '墨韵生春，锦鲤纳福' },
  { id: 'bold-04-riso',              perm: 'single', scene: 'fun',      input: 'web-samples/02-real-cat.jpg',           inputLabel: '实拍柴犬',           style: 'Riso 孔版撕纸 · 潮狗贺岁',    title: 'Riso 孔版撕纸墨镜潮柴',      wishes: '不拘一格，旺到发光' },
  { id: 'bold-05-luxury',            perm: 'single', scene: 'life',     input: null,                                    inputLabel: '原创 · 2027 羊毛毡羊', style: '顶奢哈苏微距 · 丝绒系红绳',   title: '顶奢微距红绳手工羊毛毡羊',   wishes: '绒暖岁安，喜气洋洋' },

  // ===================== 通道二：🔓 开放平台完整权限 · 四大拓扑真透明三件套（封面+封面挂件+气泡挂件）=====================
  // v7.0 淘宝 / 小红书 / 闲鱼全场景爆款新品 (8-9 款，覆盖全部 4 种挂件拓扑！)
  { id: 'v7-fp-cloud-rain',            perm: 'full', scene: 'romance',  input: null,                                    inputLabel: '小红书 1.8万+ · 云朵光雨', style: '拓扑3 氛围破顶 · 发光橙金云雨', title: '发光橙金云朵垂落星雨花海',   wishes: '云开见月，星雨皆甜', bubbleY: 10 },
  { id: 'v7-fp-baroque-wings',         perm: 'full', scene: 'life',     input: null,                                    inputLabel: '小红书 1万+ · 巴洛克雕塑', style: '拓扑1 暗黑高定 · 鎏金羽翼浮雕', title: '巴洛克鎏金天使羽翼雕塑',     wishes: '璀璨夺目，万事胜意', bubbleY: 10, optional: true },
  { id: 'v7-fp-feedbag-meme',          perm: 'full', scene: 'fun',      input: null,                                    inputLabel: '月销第1 · 搞笑包装袋',     style: '拓扑4 拟物整活 · 透明挂孔纸袋', title: '搞笑强化投喂牛皮纸袋整物',   wishes: '强化投喂，快长肉肉', bubbleY: 10 },
  { id: 'v6-fp-cream-twincats',        perm: 'full', scene: 'daily',    input: null,                                    inputLabel: '淘宝爆款 · 奶油双猫贴贴', style: '拓扑2 波浪全包边 · 草莓衬字带', title: '奶油手绘双猫贴贴全包边',     wishes: '新年快乐，喵运暴富', bubbleY: 10 },
  { id: 'v6-fp-bear-stickers',         perm: 'full', scene: 'daily',    input: null,                                    inputLabel: '淘宝爆款 · 小熊手账轮廓', style: '拓扑2 全身小熊轮廓 · 萌宠贴贴', title: '冬日萌宠贴贴小熊轮廓手账',   wishes: '冬日贴贴，好运连连', bubbleY: 10 },
  { id: 'v6-fp-castle-fireworks',      perm: 'full', scene: 'romance',  input: null,                                    inputLabel: '淘宝爆款 · 烟火向星辰',   style: '拓扑3 星芒破顶 · 鎏金童话城堡', title: '烟火向星辰鎏金童话城堡',     wishes: '烟火向星辰，所愿皆成真', bubbleY: 10 },
  { id: 'v6-fp-boba-milktea',          perm: 'full', scene: 'daily',    input: null,                                    inputLabel: '365天请客 · 黑糖波霸奶茶', style: '拓扑1 饮品整物 · 奶盖小熊破顶', title: '满杯黑糖波霸奶茶立式整物',   wishes: '今日份快乐，请你喝奶茶', bubbleY: 10 },
  { id: 'v6-fp-temple-amulet',         perm: 'full', scene: 'life',     input: null,                                    inputLabel: '全年玄学 · 上上签御守',   style: '拓扑1 织锦锦囊 · 竹签流苏破顶', title: '红墙金瓦上上签御守锦囊',     wishes: '诸事顺遂，一举上岸', bubbleY: 10 },
  { id: 'v6-fp-gold-lamb2027',         perm: 'full', scene: 'festival', input: null,                                    inputLabel: '淘宝爆款 · 流金大萌羊',   style: '拓扑2 流金珠链全包边 · 满屏元宝', title: '2027 满屏金元宝喜庆大萌羊', wishes: '羊年大吉，金玉满堂', bubbleY: 10 },

  // v5.0 非遗百宝匣与名画立体三件套 (8 款)
  { id: 'v5-fp-ai-corgi-liondance',    perm: 'full', scene: 'festival', input: 'web-samples/09-real-corgi.jpg',         inputLabel: '实拍微笑柯基',       style: '广东醒狮戏台 · 顶饰狮头',     title: '非遗醒狮戏台舞狮柯基',       wishes: '醒狮贺岁，旺到飞起', bubbleY: 10 },
  { id: 'v5-fp-ai-peony-lacquer',      perm: 'full', scene: 'festival', input: 'web-samples/11-real-peony.jpg',         inputLabel: '实拍洛阳牡丹',       style: '宫廷剔红雕漆 · 牡丹蝶冠',     title: '宫廷剔红雕漆牡丹百宝匣',     wishes: '剔红纳祥，富贵满堂', bubbleY: 10 },
  { id: 'v5-fp-ai-kingfisher-cloisonne', perm: 'full', scene: 'festival', input: 'web-samples/10-real-kingfisher.jpg',  inputLabel: '实拍蓝翠鸟',         style: '非遗景泰蓝 · 掐丝珐琅屏',     title: '景泰蓝掐丝珐琅翠鸟报春',     wishes: '翠羽报春，金玉满堂', bubbleY: 10 },
  { id: 'v5-fp-ai-koi-lantern',        perm: 'full', scene: 'festival', input: 'web-samples/16-real-koi.jpg',           inputLabel: '实拍红白锦鲤',       style: '徽州鱼灯巡游 · 透光竹骨',     title: '非遗徽州竹骨锦鲤鱼灯楼',     wishes: '鱼灯巡游，年年有余', bubbleY: 10 },
  { id: 'v5-fp-ai-vangogh-firework-box', perm: 'full', scene: 'art',    input: 'web-samples/15-real-vangogh.jpg',       inputLabel: '梵高《星月夜》',     style: '名画立体盒 · 烟花瑞羊顶饰',   title: '梵高星夜烟花鎏金音乐盒',     wishes: '星夜礼花，羊年大吉', bubbleY: 10 },
  { id: 'v5-fp-ai-pearl-opera-box',    perm: 'full', scene: 'art',      input: 'web-samples/19-real-pearl-earring.jpg', inputLabel: '维米尔《珍珠耳环》', style: '复古西洋镜匣 · 红灯笼冠',     title: '东西合璧西洋镜贺岁少女匣',   wishes: '珠光贺岁，岁岁平安', bubbleY: 10 },
  { id: 'v5-fp-ai-fuji-daruma-shrine', perm: 'full', scene: 'life',     input: 'web-samples/13-real-fuji.jpg',          inputLabel: '实拍富士山',         style: '祈福神龛 · 红达摩注连绳',     title: '初日富士红金达摩祈福龛',     wishes: '必胜开运，初日纳福', bubbleY: 10 },
  { id: 'v5-fp-ai-ramen-hotpot-pot',   perm: 'full', scene: 'daily',    input: 'web-samples/17-real-ramen.jpg',         inputLabel: '实拍日式拉面',       style: '景泰蓝老铜锅 · 筷夹元宝顶',   title: '景泰蓝炭火铜锅团圆火锅',     wishes: '红红火火，团圆美满', bubbleY: 10 },

  // v4.0 / v3.0 / 原创三件套整物精品 (17 款)
  { id: 'v4-fp-ai-panda-bamboo',       perm: 'full', scene: 'daily',    input: 'web-samples/06-real-panda.jpg',         inputLabel: '实拍大熊猫',         style: '国潮盲盒 · 翡翠竹筒抱笋',     title: '翡翠竹筒大熊猫盲盒',         wishes: '竹报平安，国宝纳福', bubbleY: 10 },
  { id: 'v4-fp-ai-cat-ramen',          perm: 'full', scene: 'daily',    input: 'web-samples/07-real-orange-cat.jpg',    inputLabel: '实拍狸花猫+拉面',    style: '青花瓷 · 日式拉面屋',         title: '青花瓷拉面碗胖橘猫',         wishes: '热面暖心，招财进宝', bubbleY: 10 },
  { id: 'v4-fp-ai-fox-woodblock',      perm: 'full', scene: 'art',      input: 'web-samples/08-real-red-fox.jpg',       inputLabel: '实拍雪地红狐',       style: '非遗木刻 · 踏雪红枫戏匣',     title: '非遗朱砂木刻红狐戏匣',       wishes: '瑞狐踏雪，鸿运当头', bubbleY: 10 },
  { id: 'v4-fp-ai-coffee-clay',        perm: 'full', scene: 'daily',    input: 'web-samples/12-real-latte.jpg',         inputLabel: '实拍拿铁拉花',       style: '阿德曼黏土 · 定格手作杯',     title: '手作定格黏土咖啡杯',         wishes: '早C晚安，拿铁发财', bubbleY: 10 },
  { id: 'v4-fp-ai-cyber-arcade',       perm: 'full', scene: 'tech',     input: 'web-samples/14-real-tokyo-neon.jpg',    inputLabel: '实拍东京歌舞伎町',   style: '赛博朋克 · 招财猫锦鲤街机',   title: '赛博霓虹招财街机',           wishes: '赛博开局，欧气拉满', bubbleY: 10 },
  { id: 'v4-fp-ai-sakura-stainedglass',perm: 'full', scene: 'romance',  input: 'web-samples/18-real-sakura.jpg',        inputLabel: '实拍垂枝樱花',       style: '哥特教堂 · 琉璃樱花窗',       title: '哥特彩绘玻璃樱花盒',         wishes: '繁花似锦，琉璃呈祥', bubbleY: 10 },
  { id: 'v3-ai-shiba-box',             perm: 'full', scene: 'daily',    input: 'web-samples/02-real-cat.jpg',           inputLabel: '实拍柴犬',           style: '3D 礼盒 · 破箱跃出柴犬',      title: '实拍柴犬 3D 立体礼盒',       wishes: '旺财进门，万事大吉', bubbleY: 10 },
  { id: 'v3-ai-kimono-pavilion',       perm: 'full', scene: 'romance',  input: 'web-samples/01-real-portrait.jpg',      inputLabel: '实拍和服双人',       style: '3D 琉璃飞檐 · 灯笼戏楼',      title: '实拍和服 3D 琉璃花灯戏楼',   wishes: '花好月圆，岁岁平安', bubbleY: 10 },
  { id: 'v3-ai-racing-podium',         perm: 'full', scene: 'tech',     input: 'web-samples/04-real-game.jpg',          inputLabel: '3D 赛车游戏截图',    style: '3D 游戏 · 冠军奖台',          title: '实拍赛车 3D 冠军神庙奖台',   wishes: '一路领跑，马到成功', bubbleY: 10 },
  { id: 'v3-ai-ukiyoe-wave',           perm: 'full', scene: 'art',      input: 'web-samples/05-real-art.jpg',           inputLabel: '葛饰北斋《冲浪里》', style: '名画 3D 二创 · 金鲤跃大浪',   title: '浮世绘冲浪里 3D 跃金鲤',     wishes: '乘风破浪，鲤跃龙门', bubbleY: 10 },
  { id: 'luodian-goat-2027',           perm: 'full', scene: 'festival', input: null,                                    inputLabel: '原创 · 2027 丁未羊年', style: '非遗大漆 · 黑漆螺钿瑞羊',     title: '2027 非遗黑漆螺钿瑞羊',      wishes: '流光溢彩，喜气洋洋', bubbleY: 10 },
  { id: 'goat-2027-dunhuang',          perm: 'full', scene: 'festival', input: null,                                    inputLabel: '原创 · 2027 丁未羊年', style: '敦煌藻井 · 燕麦茶金捧柿',     title: '2027 敦煌茶金瑞羊神龛',      wishes: '瑞羊呈祥，柿柿如意', bubbleY: 10 },
  { id: 'fries-box',                   perm: 'full', scene: 'fun',      input: null,                                    inputLabel: '日常拟物 · 暴富薯条', style: '拟物爆款 · 金条薯条盒',       title: '暴富金条薯条盒整物',         wishes: '暴富加满，日进斗金', bubbleY: 10 },
  { id: 'win98-goat',                  perm: 'full', scene: 'fun',      input: null,                                    inputLabel: '职场整活 · Win98 弹窗', style: '千禧复古 · Win98 暴富弹窗',   title: '复古 Win98 暴富小羊弹窗',    wishes: '已自动到账，禁止拒绝', bubbleY: 10 },
  { id: 'shiba-gachapon',              perm: 'full', scene: 'daily',    input: null,                                    inputLabel: '含 48 帧闪粉动效',     style: '日系潮玩 · 招财扭蛋机动效',   title: '柴犬招财扭蛋机（动效）',     wishes: '好运扭出来，天天发大财', bubbleY: 10 },
  { id: 'starlight-cat',               perm: 'full', scene: 'romance',  input: null,                                    inputLabel: '原创 · 星夜折纸猫',   style: '星夜折纸 · 独立猫头气泡',     title: '星光折纸招财猫神龛',         wishes: '星河长伴，招财进宝', bubbleY: 10 },
  { id: 'dumpling-steamer',            perm: 'full', scene: 'daily',    input: null,                                    inputLabel: '日常美食 · 小狗汤包', style: '糖果手绘 · 蒸汽蒸笼汤包',     title: '热气腾腾小狗汤包蒸笼',       wishes: '热气腾腾，开心满格', bubbleY: 10 }
];

export const CATALOG_V7 = ALL_ITEMS.filter(it => !it.optional || existsSync(`series/${it.id}/result/upload/封面图.jpg`));

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const thumbCache = new Map();
async function getInputThumbUri(path) {
  if (thumbCache.has(path)) return thumbCache.get(path);
  const buf = await sharp(path).rotate().resize(120, 120, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString('base64')}`;
  thumbCache.set(path, uri);
  return uri;
}
async function getCoverUri(path) {
  const buf = await sharp(path).resize(440, 588, { fit: 'fill' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}
async function getStripUri(path) {
  const buf = await sharp(path).resize(440, 162, { fit: 'fill' }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}
async function getAlphaPngUri(path, maxW) {
  const buf = await sharp(path).resize({ width: maxW }).png({ palette: true, quality: 85, compressionLevel: 9 }).toBuffer();
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const SCENE_LABELS = {
  daily: '🧋 日常请客/萌宠',
  romance: '🌌 浪漫风景/云雨',
  fun: '🤣 搞笑整活/包装袋',
  life: '🎂 生日/祈福/商务',
  tech: '🧊 玻璃/像素/赛博',
  art: '🖼️ 名画/摄影/版画',
  festival: '🏮 非遗/节庆/2027'
};

async function renderCard(it, idx) {
  const num = String(idx + 1).padStart(2, '0');
  const dir = `series/${it.id}`;
  const up = `${dir}/result/upload`;
  const coverUri = await getCoverUri(`${up}/封面图.jpg`);
  const hasPendant = it.perm === 'full' && existsSync(`${up}/封面挂件.png`);
  const hasBubble = it.perm === 'full' && existsSync(`${up}/气泡挂件.png`);
  const pendantUri = hasPendant ? await getAlphaPngUri(`${up}/封面挂件.png`, 480) : null;
  const bubbleUri = hasBubble ? await getAlphaPngUri(`${up}/气泡挂件.png`, 320) : null;
  const optStrip = `${dir}/result/optional/bubble-background.jpg`;
  const stripUri = existsSync(optStrip) ? await getStripUri(optStrip) : coverUri;
  const inputUri = it.input ? await getInputThumbUri(it.input) : null;
  let bubbleY = it.bubbleY;
  if (bubbleY === undefined) {
    try { bubbleY = JSON.parse(readFileSync(`${dir}/result/report.json`, 'utf8')).recommendedBubbleY ?? 58; } catch { bubbleY = 58; }
  }
  const srcType = it.input ? 'photo' : 'prompt';
  const isNewV7 = it.id.startsWith('v6-') || it.id.startsWith('v7-');
  const permBadge = it.perm === 'full'
    ? `<span class="badge full">🔓 完整权限 · 三件套</span>`
    : `<span class="badge single">📱 普通用户 · 单图全效</span>`;
  const sceneBadge = `<span class="badge cat">${SCENE_LABELS[it.scene] || it.scene}</span>`;
  const newBadge = isNewV7 ? `<span class="badge new">NEW v7</span>` : '';
  const inputBox = inputUri
    ? `<div class="io-bar"><img class="in-thumb" src="${inputUri}" alt="${esc(it.inputLabel)}"><div class="io-meta"><div class="io-k">输入原图</div><div class="io-v">${esc(it.inputLabel)}</div></div><span class="io-arrow">→</span></div>`
    : `<div class="io-bar prompt"><div class="in-chip">${isNewV7 ? '全场景' : '创意'}</div><div class="io-meta"><div class="io-k">主题驱动</div><div class="io-v">${esc(it.inputLabel)}</div></div><span class="io-arrow">→</span></div>`;

  return `<article class="card" data-perm="${it.perm}" data-scene="${it.scene}" data-source="${srcType}" data-new="${isNewV7 ? '1' : '0'}">
    <div class="card-top"><span class="num">#${num}</span><div class="badges">${newBadge}${permBadge}${sceneBadge}</div></div>
    ${inputBox}
    <div class="pkt-wrap"><div class="rp">
      <div class="pocket"><img class="picture" alt="封面图" src="${coverUri}"></div>
      ${pendantUri ? `<img class="addon" alt="封面挂件" src="${pendantUri}">` : ''}
      <div class="sender sys"><i>福</i>小满的红包</div>
      <div class="wishes sys">${esc(it.wishes)}</div>
      <div class="expired sys">该红包已超过24小时。如已领取，可在红包记录中查看</div>
      <div class="coin sys">开</div>
      <div class="taken sys">查看领取详情 〉</div>
    </div></div>
    <div class="chat-wrap"><div class="chat">
      <div class="msg"><img class="strip" alt="气泡底" src="${stripUri}" style="object-position:50% ${bubbleY}%"></div>
      ${bubbleUri ? `<img class="extra" alt="气泡挂件" src="${bubbleUri}">` : ''}
      <div class="cx sys"></div><div class="ct sys">恭喜发财</div>
      <div class="foot sys"><span>微信红包</span><span>小满</span></div>
    </div></div>
    <h3>${esc(it.title)}</h3>
    <p class="tag">${esc(it.style)}</p>
    <div class="links">
      <a href="${dir}/result/preview.html" target="_blank">单款全屏预览</a>
      <a href="${dir}/hongbao.zip" download>下载 ZIP（${it.perm === 'full' ? '三件套' : '单图'}）</a>
    </div>
  </article>`;
}

if (process.argv[1] && process.argv[1].endsWith('build_gallery_v7.mjs')) {
  const singleItems = CATALOG_V7.filter(x => x.perm === 'single');
  const fullItems = CATALOG_V7.filter(x => x.perm === 'full');
  const singleHtml = (await Promise.all(singleItems.map((it, i) => renderCard(it, i)))).join('\n');
  const fullHtml = (await Promise.all(fullItems.map((it, i) => renderCard(it, i + singleItems.length)))).join('\n');
  const total = CATALOG_V7.length;
  const newCount = CATALOG_V7.filter(x => x.id.startsWith('v6-') || x.id.startsWith('v7-')).length;

  const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>微信红包封面 Skill v7.0 · ${total} 款全场景通用纯 AI 双权限画廊</title>
<style>
.rp,.chat{position:relative;isolation:isolate;container-type:inline-size;line-height:1.36;text-align:center;margin:auto;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#ffedc9}
.rp{width:100%;aspect-ratio:1053/1746}
.rp img,.chat img{position:absolute;display:block;margin:0;max-width:none}
.rp .pocket{z-index:0;position:absolute;left:4.5584%;top:6.5292%;width:90.8832%;height:90.72165%;overflow:hidden;border-radius:3cqw;background:#f45644;box-shadow:0 2cqw 4cqw #521d0f22}
.rp .picture{width:100%;height:80.68182%;left:0;top:0;clip-path:ellipse(117% 100% at 50% 0);object-fit:cover}
.rp .addon{z-index:1;inset:0;width:100%;height:100%;pointer-events:none}
.rp .sender,.rp .wishes{position:absolute;z-index:3;width:90%;left:5%;text-shadow:0 .35cqw 1cqw #34130090;font-weight:500}
.rp .sender{font-size:4.7cqw;top:21.2%;display:flex;justify-content:center;align-items:center;gap:1.5cqw}
.rp .sender i{display:grid;place-items:center;background:#fbd291;color:#9f3721;border-radius:1.2cqw;font-size:4.6cqw;width:7.2cqw;height:7.2cqw;text-shadow:none;font-style:normal}
.rp .wishes{top:28.1%;font-size:6.6cqw}
.rp .coin{position:absolute;z-index:3;width:29.63%;left:35.185%;top:69.59%;aspect-ratio:1;display:grid;place-items:center;color:#5c4228;background:linear-gradient(160deg,#ffe1ab,#edc58d);font-size:12cqw;border-radius:100%;box-shadow:inset 0 -.85cqw .5cqw #a86b3690,0 1.1cqw 1.8cqw #48200030}
.rp .taken{display:none;position:absolute;z-index:3;top:90.2%;width:100%;font-size:4.2cqw}
.long .taken{display:block}.long .coin,.long .wishes{display:none}.long .expired{display:block}
.expired{display:none;position:absolute;z-index:3;left:12%;width:76%;top:28%;font-size:6.3cqw;text-shadow:0 .3cqw 1cqw #331000b0}
.off .addon,.off .extra,.clean .sys{display:none!important}
.chat{width:100%;aspect-ratio:735/384;color:#fff}
.chat .msg{position:absolute;left:2.040816%;width:97.959184%;top:15.625%;height:68.75%;background:#f79e41;overflow:hidden;border-radius:2cqw}
.chat .strip{object-fit:cover;width:100%;height:100%;left:0;opacity:.72}
.chat .msg:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#f69b35 3%,#f69b35f0 35%,#f69b352a 78%,#f69b3507)}
.chat .extra{position:absolute;left:33.06122%;width:65.30612%;top:0;height:100%}
.chat .ct{position:absolute;font-size:5.6cqw;left:24%;top:34%;text-shadow:0 1px .8cqw #7331;font-weight:500}
.chat .cx{position:absolute;left:8%;top:30%;width:12%;height:29%;border-radius:1cqw;background:radial-gradient(circle at 50% 45%,#ffd280 0 18%,transparent 19%),radial-gradient(ellipse 90% 60% at 50% 0%,#ffdeac 0 77%,#fa6449 79%)}
.chat .foot{display:flex;justify-content:space-between;position:absolute;left:6%;right:4.5%;bottom:19%;font-size:4.3cqw;color:#fff8eb}

*{box-sizing:border-box}
body{margin:0;padding:28px 20px 72px;background:#f4efe6;color:#2b231d;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
header{max-width:1460px;margin:0 auto 24px;text-align:center}
h1{font-size:30px;margin:0 0 8px}
.sub{color:#6f645a;font-size:14.5px;margin:0 0 18px}
.toolbar{display:flex;flex-direction:column;gap:10px;align-items:center}
.bar-row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;align-items:center}
button{font:inherit;font-size:13px;padding:7px 14px;border-radius:10px;border:1px solid #d7be9f;background:#fffaf2;color:#7d2316;cursor:pointer;transition:.15s;font-weight:500}
button:hover{background:#f7e7d5}
button.active,button[aria-pressed=true]{background:#8f2618;color:#fff;border-color:#8f2618}
.count-pill{font-size:13px;font-weight:600;padding:6px 12px;border-radius:99px;background:#e8dccb;color:#4f3522}
.channel{max-width:1480px;margin:30px auto 0}
.channel.hidden{display:none}
.ch-head{background:#fdfaf5;border:1px solid #e2d5c3;border-left:6px solid #1c3d6e;border-radius:14px;padding:16px 20px;margin-bottom:20px}
.ch-head.full{border-left-color:#8f2618}
.ch-head h2{margin:0 0 6px;font-size:21px;color:#261d17}
.ch-head p{margin:0;font-size:13.5px;color:#6c5f53;line-height:1.6}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:22px}
.card{background:#fdfaf5;border:1px solid #e5dacb;border-radius:18px;padding:14px 14px 16px;box-shadow:0 6px 20px #5e38190d;display:flex;flex-direction:column;align-items:center}
.card.hidden{display:none}
.card-top{width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.num{font-weight:700;font-size:14px;color:#8f2618;background:#f5e5d3;padding:2px 9px;border-radius:8px}
.badges{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
.badge{font-size:11px;font-weight:600;padding:2px 7px;border-radius:99px}
.badge.new{background:#d93829;color:#fff}
.badge.full{background:#8f2618;color:#fff3d6}
.badge.single{background:#1c3d6e;color:#eef4ff}
.badge.cat{background:#f0e4d6;color:#663e1f}
.io-bar{width:100%;display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:12px;background:#f5eee3;border:1px solid #e7dbc9;margin-bottom:12px}
.in-thumb{width:46px;height:46px;border-radius:8px;object-fit:cover;flex:none;border:1px solid #d4c4ae;background:#fff}
.in-chip{width:46px;height:46px;border-radius:8px;display:grid;place-items:center;flex:none;background:linear-gradient(135deg,#8f2618,#3a110c);color:#ffdf9e;font-size:10.5px;font-weight:700;text-align:center;line-height:1.15;padding:4px}
.io-meta{flex:1;min-width:0;text-align:left}
.io-k{font-size:10.5px;color:#8a7b6c}
.io-v{font-size:12.5px;font-weight:600;color:#382d25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.io-arrow{font-size:16px;font-weight:700;color:#b44b32;flex:none}
.pkt-wrap,.chat-wrap{width:100%;max-width:270px}
.chat-wrap{margin-top:12px}
h3{font-size:15.5px;margin:12px 0 4px;text-align:center}
.tag{font-size:12.5px;color:#7a6a5b;margin:0 0 11px;text-align:center}
.links{display:flex;gap:8px;width:100%;justify-content:center}
.links a{font-size:12.5px;color:#8f2618;text-decoration:none;padding:6px 11px;border-radius:8px;background:#f7ebe0;font-weight:500}
.links a:hover{background:#edd5bf}
</style>
<body>
<header>
  <h1>微信红包封面 Skill v7.0 · ${total} 款全年全场景通用纯 AI 双权限画廊</h1>
  <p class="sub">不止春节！覆盖全年 365 天 8 大商业场景 × 20 大视觉特效引擎（淘宝奶油全包边、小红书 1.8 万+ 发光彩云光雨、搞笑包装袋、奶茶、极光、玻璃拟态、像素、生日、静奢皮革与非遗） · 100% 纯 AI · 全内联预览</p>
  <div class="toolbar">
    <div class="bar-row">
      <button class="f-perm active" data-val="all">🎨 全部双通道（${total} 款）</button>
      <button class="f-perm" data-val="new">✨ 仅看 v7.0 全场景商业新品（${newCount} 款）</button>
      <button class="f-perm" data-val="single">📱 普通用户 · 单图拟异形（${singleItems.length} 款）</button>
      <button class="f-perm" data-val="full">🔓 开放平台 · 完整权限三件套（${fullItems.length} 款）</button>
      <span class="count-pill" id="cnt">当前显示 ${total} / ${total} 款</span>
    </div>
    <div class="bar-row">
      <button class="f-scene active" data-val="all">全部全年场景</button>
      <button class="f-scene" data-val="daily">🧋 日常请客 / 萌宠贴贴</button>
      <button class="f-scene" data-val="romance">🌌 浪漫风景 / 发光云雨</button>
      <button class="f-scene" data-val="fun">🤣 搞笑整活 / 包装袋</button>
      <button class="f-scene" data-val="life">🎂 生日 / 祈福 / 静奢商务</button>
      <button class="f-scene" data-val="tech">🧊 玻璃拟态 / 像素 / 赛博</button>
      <button class="f-scene" data-val="art">🖼️ 名画 / 摄影 / 版画</button>
      <button class="f-scene" data-val="festival">🏮 非遗 / 节庆 / 2027</button>
    </div>
    <div class="bar-row">
      <button id="t-addon" aria-pressed="false">隐藏挂件（看裸底图）</button>
      <button id="t-long" aria-pressed="false">切换 24h 长提示</button>
      <button id="t-ui" aria-pressed="false">隐藏微信界面</button>
    </div>
  </div>
</header>

<section class="channel" id="ch-single">
  <div class="ch-head">
    <h2>📱 通道一：普通用户专属 · 单图拟异形 / 画内全效（${singleItems.length} 款 · 仅传 1 张封面图，0 挂件）</h2>
    <p>专为个人普通账号定制：全年 365 天覆盖冰岛极光、玻璃拟态流体、16-bit 像素 RPG、卡皮巴拉温泉、生日烛光蛋糕、静奢小牛皮锁扣，以及暗景 3D 器物悬空、盲盒破壳、名画二创与非遗微距——单图还原 80% 立体感。</p>
  </div>
  <main class="grid">${singleHtml}</main>
</section>

<section class="channel" id="ch-full">
  <div class="ch-head full">
    <h2>🔓 通道二：开放平台完整权限 · 四大挂件拓扑真透明三件套（${fullItems.length} 款 · 封面图 + 封面挂件 + 气泡挂件）</h2>
    <p>打破单一盒子形态，实战全部 4 大挂件拓扑：小红书 1.8 万+ 发光彩云落光雨、搞笑透明挂孔牛皮纸袋、淘宝奶油双猫波浪全包边、冬日小熊全身轮廓手账、烟火向星辰城堡、波霸奶茶整物、红墙上上签御守及非遗百宝匣。</p>
  </div>
  <main class="grid">${fullHtml}</main>
</section>

<script>
const S = { perm: 'all', scene: 'all' };
const cards = [...document.querySelectorAll('.card')];
const cnt = document.getElementById('cnt');
const chSingle = document.getElementById('ch-single');
const chFull = document.getElementById('ch-full');
function apply() {
  let sVis = 0, fVis = 0;
  for (const c of cards) {
    const pOk = S.perm === 'all' || (S.perm === 'new' ? c.dataset.new === '1' : c.dataset.perm === S.perm);
    const ok = pOk && (S.scene === 'all' || c.dataset.scene === S.scene);
    c.classList.toggle('hidden', !ok);
    if (ok) { if (c.dataset.perm === 'single') sVis++; else fVis++; }
  }
  chSingle.classList.toggle('hidden', sVis === 0);
  chFull.classList.toggle('hidden', fVis === 0);
  cnt.textContent = \`当前显示 \${sVis + fVis} / \${cards.length} 款\`;
}
function bindGroup(sel, key) {
  const btns = [...document.querySelectorAll(sel)];
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    S[key] = b.dataset.val;
    apply();
  }));
}
bindGroup('.f-perm', 'perm');
bindGroup('.f-scene', 'scene');
for (const [id, cls] of [['t-addon','off'],['t-long','long'],['t-ui','clean']]) {
  const b = document.getElementById(id);
  b.onclick = () => {
    const on = document.body.classList.toggle(cls);
    b.setAttribute('aria-pressed', on);
  };
}
</script>
</body>
</html>`;

  writeFileSync('index.html', html);
  console.log(`Built v7.0 self-contained index.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB): single=${singleItems.length}, full=${fullItems.length}, total=${total}, newV7=${newCount}`);
}
