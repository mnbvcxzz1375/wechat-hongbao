#!/usr/bin/env node
// Builds the 50-cover interactive Input -> Output HTML gallery with ALL images inlined as crisp @2x base64 data URIs
// so it renders 100% cleanly inside sandboxed IDE preview panes, offline browsers, and file:// windows!
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';

export const CATALOG_50 = [
  // ===================== 完整权限 · 开放平台三件套（25 款）=====================
  { id: 'v4-fp-ai-panda-bamboo',        perm: 'full', engine: 'ai',     input: 'web-samples/06-real-panda.jpg',      inputLabel: '实拍大熊猫',         style: '国潮盲盒 · 翡翠竹筒',   title: '翡翠竹筒大熊猫盲盒',     wishes: '竹报平安，国宝纳福', bubbleY: 10 },
  { id: 'v4-fp-ai-cat-ramen',           perm: 'full', engine: 'ai',     input: 'web-samples/07-real-orange-cat.jpg', inputLabel: '实拍狸花猫+拉面',    style: '青花瓷 · 日式拉面屋',   title: '青花瓷拉面碗胖橘猫',     wishes: '热面暖心，招财进宝', bubbleY: 10 },
  { id: 'v4-fp-ai-fox-woodblock',       perm: 'full', engine: 'ai',     input: 'web-samples/08-real-red-fox.jpg',    inputLabel: '实拍雪地红狐',       style: '非遗木刻 · 朱砂戏匣',   title: '非遗朱砂木刻红狐戏匣',   wishes: '瑞狐踏雪，鸿运当头', bubbleY: 10 },
  { id: 'v4-fp-ai-coffee-clay',         perm: 'full', engine: 'ai',     input: 'web-samples/12-real-latte.jpg',      inputLabel: '实拍拿铁拉花',       style: '阿德曼黏土 · 定格手作', title: '手作定格黏土咖啡杯',     wishes: '早C晚安，拿铁发财', bubbleY: 10 },
  { id: 'v4-fp-ai-cyber-arcade',        perm: 'full', engine: 'ai',     input: 'web-samples/14-real-tokyo-neon.jpg', inputLabel: '实拍东京歌舞伎町',   style: '赛博朋克 · 霓虹街机',   title: '赛博霓虹招财街机',       wishes: '赛博开局，欧气拉满', bubbleY: 10 },
  { id: 'v4-fp-ai-sakura-stainedglass', perm: 'full', engine: 'ai',     input: 'web-samples/18-real-sakura.jpg',     inputLabel: '实拍垂枝樱花',       style: '哥特教堂 · 彩绘花窗',   title: '哥特彩绘玻璃樱花盒',     wishes: '繁花似锦，琉璃呈祥', bubbleY: 10 },

  { id: 'v4-fp-zeroai-corgi-riso',      perm: 'full', engine: 'zeroai', input: 'web-samples/09-real-corgi.jpg',      inputLabel: '实拍微笑柯基',       style: 'Riso 孔版 · 撞色撕纸',  title: 'Riso 撞色撕纸破框柯基',  wishes: '基运亨通，财源滚滚', bubbleY: 8 },
  { id: 'v4-fp-zeroai-panda-ink',       perm: 'full', engine: 'zeroai', input: 'web-samples/06-real-panda.jpg',      inputLabel: '实拍大熊猫',         style: '当代玄墨 · 泼朱宣纸',   title: '玄墨泼朱破框大熊猫',     wishes: '墨韵国宝，大吉大利', bubbleY: 8 },
  { id: 'v4-fp-zeroai-fox-woodblock',   perm: 'full', engine: 'zeroai', input: 'web-samples/08-real-red-fox.jpg',    inputLabel: '实拍雪地红狐',       style: '新中式 · 双色木刻版画', title: '朱砂木刻破框雪地红狐',   wishes: '鸿运当头，福星高照', bubbleY: 8 },
  { id: 'v4-fp-zeroai-bird-cyanotype',  perm: 'full', engine: 'zeroai', input: 'web-samples/10-real-kingfisher.jpg', inputLabel: '实拍蓝翠鸟',         style: '19世纪 · 普鲁士蓝晒',   title: '普鲁士蓝晒破框翠鸟',     wishes: '青云直上，前程似锦', bubbleY: 8 },
  { id: 'v4-fp-zeroai-peony-papercut',  perm: 'full', engine: 'zeroai', input: 'web-samples/11-real-peony.jpg',      inputLabel: '实拍洛阳牡丹',       style: '立体纸雕 · 多层灯影盒', title: '多层纸雕灯影破框牡丹',   wishes: '花开富贵，岁岁平安', bubbleY: 8 },

  { id: 'v3-ai-shiba-box',              perm: 'full', engine: 'ai',     input: 'web-samples/02-real-cat.jpg',        inputLabel: '实拍柴犬',           style: '3D 礼盒 · 破箱跃出',    title: '实拍柴犬 3D 立体礼盒',   wishes: '旺财进门，万事大吉', bubbleY: 10 },
  { id: 'v3-ai-kimono-pavilion',        perm: 'full', engine: 'ai',     input: 'web-samples/01-real-portrait.jpg',   inputLabel: '实拍和服双人',       style: '3D 琉璃 · 飞檐戏楼',    title: '实拍和服 3D 琉璃戏楼',   wishes: '花好月圆，岁岁平安', bubbleY: 10 },
  { id: 'v3-ai-racing-podium',          perm: 'full', engine: 'ai',     input: 'web-samples/04-real-game.jpg',       inputLabel: '3D 赛车游戏截图',    style: '3D 游戏 · 热带神庙台',  title: '实拍赛车 3D 神庙奖台',   wishes: '一路领跑，马到成功', bubbleY: 10 },
  { id: 'v3-ai-ukiyoe-wave',            perm: 'full', engine: 'ai',     input: 'web-samples/05-real-art.jpg',        inputLabel: '葛饰北斋《冲浪里》', style: '3D 浮世绘 · 金鲤浪涛',  title: '浮世绘冲浪里 3D 金鲤',   wishes: '乘风破浪，鲤跃龙门', bubbleY: 10 },

  { id: 'v3-popout-shiba',              perm: 'full', engine: 'zeroai', input: 'web-samples/02-real-cat.jpg',        inputLabel: '实拍柴犬',           style: '零AI 3D · 绯红鎏金破框', title: '绯红流金破框柴犬',       wishes: '财源广进，柴运亨通', bubbleY: 8 },
  { id: 'v3-popout-portrait',           perm: 'full', engine: 'zeroai', input: 'web-samples/01-real-portrait.jpg',   inputLabel: '实拍和服双人',       style: '零AI 3D · 星夜流光破框', title: '星夜浮光破框和服双人',   wishes: '喜乐顺遂，长安常乐', bubbleY: 8 },
  { id: 'v3-popout-anime',              perm: 'full', engine: 'zeroai', input: 'web-samples/03-real-anime.png',      inputLabel: '二次元动漫原图',     style: '零AI 3D · 绯樱梦境破框', title: '绯樱梦境破框动漫少女',   wishes: '欧气满满，一发入魂', bubbleY: 8 },

  { id: 'luodian-goat-2027',            perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 2027丁未羊年非遗', style: '非遗大漆 · 黑漆螺钿',   title: '2027 非遗黑漆螺钿瑞羊',  wishes: '流光溢彩，喜气洋洋', bubbleY: 10 },
  { id: 'goat-2027-dunhuang',           perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 2027丁未羊年国潮', style: '敦煌藻井 · 燕麦茶金',   title: '2027 敦煌茶金瑞羊神龛',  wishes: '瑞羊呈祥，大吉大利', bubbleY: 10 },
  { id: 'fries-box',                    perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 小红书拟物爆款',   style: '小红书拟物 · 金条薯条', title: '暴富金条薯条盒整物',     wishes: '暴富加满，日进斗金', bubbleY: 10 },
  { id: 'win98-goat',                   perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 复古打工人整活',   style: '千禧复古 · Win98 弹窗', title: '复古 Win98 暴富小羊',    wishes: '已自动到账，禁止拒绝', bubbleY: 10 },
  { id: 'shiba-gachapon',               perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 含 48帧闪粉动效',  style: '日系潮玩 · 扭蛋机动效', title: '柴犬招财扭蛋机（动效）', wishes: '好运扭出来，新年发大财', bubbleY: 10 },
  { id: 'starlight-cat',                perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 折纸轻奢幻想',     style: '星夜折纸 · 独立猫气泡', title: '星光折纸猫神龛',         wishes: '星河长伴，招财进宝', bubbleY: 10 },
  { id: 'dumpling-steamer',             perm: 'full', engine: 'ai',     input: null, inputLabel: '原创 · 治愈美食拟物',     style: '糖果手绘 · 蒸笼汤包',   title: '热气腾腾小狗汤包蒸笼',   wishes: '热气腾腾，团圆美满', bubbleY: 10 },

  // ===================== 普通用户 · 纯单图极效版（25 款，0 挂件）=====================
  { id: 'v4-si-ai-cat-woodblock',       perm: 'single', engine: 'ai',     input: 'web-samples/07-real-orange-cat.jpg', inputLabel: '实拍狸花猫',         style: '双色木刻版画 · 爪按开', title: '双色木刻版画招财猫',     wishes: '版画传福，招财进宝' },
  { id: 'v4-si-ai-fuji-swiss',          perm: 'single', engine: 'ai',     input: 'web-samples/13-real-fuji.jpg',       inputLabel: '实拍富士山',         style: '瑞士粗野海报 · 包豪斯', title: '瑞士粗野海报红日富士',   wishes: '日出东方，步步高升' },
  { id: 'v4-si-ai-fox-cyanotype',       perm: 'single', engine: 'ai',     input: 'web-samples/08-real-red-fox.jpg',    inputLabel: '实拍雪地红狐',       style: '19世纪蓝晒 · 朱砂落红', title: '普鲁士蓝晒摄影红狐',     wishes: '青云得路，岁岁如愿' },
  { id: 'v4-si-ai-vangogh-glass',       perm: 'single', engine: 'ai',     input: 'web-samples/15-real-vangogh.jpg',    inputLabel: '梵高《星月夜》',     style: '哥特彩绘花窗 · 铅条玻璃', title: '哥特彩绘花窗星月夜',   wishes: '星河长明，岁岁顺意' },
  { id: 'v4-si-ai-corgi-clay',          perm: 'single', engine: 'ai',     input: 'web-samples/09-real-corgi.jpg',      inputLabel: '实拍微笑柯基',       style: '阿德曼黏土 · 双爪搭开', title: '定格黏土短腿柯基举元宝', wishes: '头顶元宝，旺到冒泡' },
  { id: 'v4-si-ai-tokyo-vapor',         perm: 'single', engine: 'ai',     input: 'web-samples/14-real-tokyo-neon.jpg', inputLabel: '实拍东京歌舞伎町',   style: '80s 蒸汽波 · VHS 赛博', title: '蒸汽波 VHS 霓虹赤门',    wishes: '霓虹不夜，红运满街' },

  { id: 'v4-si-zeroai-latte-swiss',     perm: 'single', engine: 'zeroai', input: 'web-samples/12-real-latte.jpg',      inputLabel: '实拍拿铁拉花',       style: '零AI · 瑞士粗野平面',   title: '瑞士粗野网格拿铁',       wishes: '日进斗金，灵感常满' },
  { id: 'v4-si-zeroai-cat-vapor',       perm: 'single', engine: 'zeroai', input: 'web-samples/07-real-orange-cat.jpg', inputLabel: '实拍狸花猫',         style: '零AI · 蒸汽波VHS色散',  title: '蒸汽波 VHS 色散猫咪',    wishes: '赛博吸猫，欧气爆棚' },
  { id: 'v4-si-zeroai-koi-glass',       perm: 'single', engine: 'zeroai', input: 'web-samples/16-real-koi.jpg',        inputLabel: '实拍红白锦鲤',       style: '零AI · 哥特彩绘花窗',   title: '哥特彩绘花窗锦鲤',       wishes: '锦鲤附体，万事胜意' },
  { id: 'v4-si-zeroai-pearl-film',      perm: 'single', engine: 'zeroai', input: 'web-samples/19-real-pearl-earring.jpg', inputLabel: '维米尔《戴珍珠耳环》', style: '零AI · 王家卫35mm胶片', title: '35mm 港风胶片名画',     wishes: '流金岁月，顺遂安康' },
  { id: 'v4-si-zeroai-ramen-woodblock', perm: 'single', engine: 'zeroai', input: 'web-samples/17-real-ramen.jpg',      inputLabel: '实拍日式拉面',       style: '零AI · 双色木刻版画',   title: '双色木刻版画拉面',       wishes: '热气腾腾，丰衣足食' },
  { id: 'v4-si-zeroai-sakura-cyanotype',perm: 'single', engine: 'zeroai', input: 'web-samples/11-real-peony.jpg',      inputLabel: '实拍洛阳牡丹',       style: '零AI · 普鲁士蓝晒显影', title: '普鲁士蓝晒植物牡丹',     wishes: '春风得意，繁花似锦' },
  { id: 'v4-si-zeroai-corgi-chrome',    perm: 'single', engine: 'zeroai', input: 'web-samples/09-real-corgi.jpg',      inputLabel: '实拍微笑柯基',       style: '零AI · Y2K液态金属',    title: 'Y2K 液态酸性金属柯基',   wishes: '旺到飞起，财神偏爱' },

  { id: 'bold-01-manga',                perm: 'single', engine: 'ai',     input: null, inputLabel: '原创 · 2027羊角少女',     style: '黑白日漫 · 撕页指「开」', title: '黑白网点漫画撕页指开', wishes: '破壁纳福，羊眉吐气' },
  { id: 'bold-02-chrome',               perm: 'single', engine: 'ai',     input: null, inputLabel: '原创 · 2027液态瑞羊',     style: '赛博液态金属 · Y2K',    title: '赛博液态金属 Y2K 瑞羊',  wishes: '赛博开运，全速进账' },
  { id: 'bold-03-ink',                  perm: 'single', engine: 'ai',     input: null, inputLabel: '原创 · 当代水墨艺术',     style: '玄墨泼朱 · 暴力飞白',   title: '当代玄墨泼朱飞白极简',   wishes: '墨韵生春，锦鲤纳福' },
  { id: 'bold-04-riso',                 perm: 'single', engine: 'ai',     input: 'web-samples/02-real-cat.jpg',        inputLabel: '实拍柴犬',           style: 'Riso 孔版 · 撕纸波普',  title: 'Riso 孔版撕纸潮狗',      wishes: '不拘一格，旺到发光' },
  { id: 'bold-05-luxury',               perm: 'single', engine: 'ai',     input: null, inputLabel: '原创 · 2027羊毛毡瑞羊',   style: '顶奢影棚 · 哈苏微距',   title: '顶奢丝绒微距羊毛毡羊',   wishes: '绒暖岁安，喜气洋洋' },
  { id: 'bold-06-cinema',               perm: 'single', engine: 'ai',     input: 'web-samples/01-real-portrait.jpg',   inputLabel: '实拍和服双人',       style: '王家卫 · 35mm霓虹雨夜', title: '35mm 霓虹雨夜电影剧照',  wishes: '灯火阑珊，岁岁相逢' },

  { id: 'bold-zeroai-riso',             perm: 'single', engine: 'zeroai', input: 'web-samples/02-real-cat.jpg',        inputLabel: '实拍柴犬',           style: '零AI · Riso 撞色撕纸',  title: 'Riso 撞色撕纸柴犬',      wishes: '撕破平庸，柴运当头' },
  { id: 'bold-zeroai-manga',            perm: 'single', engine: 'zeroai', input: 'web-samples/03-real-anime.png',      inputLabel: '二次元动漫原图',     style: '零AI · 黑白漫画集中线', title: '黑白漫画集中线动漫',     wishes: '破壁登场，欧气全开' },
  { id: 'bold-zeroai-velvet',           perm: 'single', engine: 'zeroai', input: 'web-samples/01-real-portrait.jpg',   inputLabel: '实拍和服双人',       style: '零AI · 静奢丝绒影棚',   title: '静奢丝绒影棚和服双人',   wishes: '静奢微光，岁岁长安' },

  { id: 'single-ai-shiba',              perm: 'single', engine: 'ai',     input: 'web-samples/02-real-cat.jpg',        inputLabel: '实拍柴犬',           style: '画内3D假破框 · 爪托开', title: '柴犬破窗双爪托「开」',   wishes: '柴源滚滚，好事成双' },
  { id: 'single-ai-goat2027',           perm: 'single', engine: 'ai',     input: null, inputLabel: '原创 · 2027敦煌瑞羊',     style: '画内3D假破框 · 飘带绕开', title: '2027 敦煌瑞羊跃龛',    wishes: '丁未大吉，喜气洋洋' },
  { id: 'single-ai-racing',             perm: 'single', engine: 'ai',     input: 'web-samples/04-real-game.jpg',       inputLabel: '3D 赛车游戏截图',    style: '画内3D假破框 · 火环冲出', title: '赛车冲破神庙传送门',   wishes: '一路飙升，欧气爆棚' }
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));

// Cache compact @2x JPEG data URIs for shared input thumbnails
const thumbCache = new Map();
async function getInputThumbUri(path) {
  if (thumbCache.has(path)) return thumbCache.get(path);
  const buf = await sharp(path).rotate().resize(120, 120, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString('base64')}`;
  thumbCache.set(path, uri);
  return uri;
}

async function getCoverUri(path) {
  const buf = await sharp(path).resize(480, 640, { fit: 'fill' }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

async function getStripUri(path) {
  const buf = await sharp(path).resize(480, 176, { fit: 'fill' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

async function getAlphaPngUri(path, maxW) {
  const buf = await sharp(path).resize({ width: maxW }).png({ palette: true, quality: 88, compressionLevel: 9 }).toBuffer();
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const cards = [];
for (let idx = 0; idx < CATALOG_50.length; idx++) {
  const it = CATALOG_50[idx];
  const num = String(idx + 1).padStart(2, '0');
  const dir = `series/${it.id}`;
  const up = `${dir}/result/upload`;

  const coverUri = await getCoverUri(`${up}/封面图.jpg`);
  const hasPendant = it.perm === 'full' && existsSync(`${up}/封面挂件.png`);
  const hasBubble = it.perm === 'full' && existsSync(`${up}/气泡挂件.png`);
  const pendantUri = hasPendant ? await getAlphaPngUri(`${up}/封面挂件.png`, 526) : null;
  const bubbleUri = hasBubble ? await getAlphaPngUri(`${up}/气泡挂件.png`, 360) : null;

  const optStrip = `${dir}/result/optional/bubble-background.jpg`;
  const stripUri = existsSync(optStrip) ? await getStripUri(optStrip) : coverUri;
  const inputUri = it.input ? await getInputThumbUri(it.input) : null;

  let bubbleY = it.bubbleY;
  if (bubbleY === undefined) {
    try {
      const rep = JSON.parse(readFileSync(`${dir}/result/report.json`, 'utf8'));
      bubbleY = rep.recommendedBubbleY ?? 55;
    } catch { bubbleY = 55; }
  }
  const srcType = it.input ? 'photo' : 'prompt';
  const permBadge = it.perm === 'full'
    ? `<span class="badge full">完整权限 · 三件套</span>`
    : `<span class="badge single">普通用户 · 纯单图</span>`;
  const engBadge = it.engine === 'ai'
    ? `<span class="badge ai">AI 重构</span>`
    : `<span class="badge zeroai">零AI 0.4s</span>`;

  const inputBox = inputUri
    ? `<div class="io-bar"><img class="in-thumb" src="${inputUri}" alt="${esc(it.inputLabel)}"><div class="io-meta"><div class="io-k">输入原图</div><div class="io-v">${esc(it.inputLabel)}</div></div><span class="io-arrow">→</span></div>`
    : `<div class="io-bar prompt"><div class="in-chip">Prompt</div><div class="io-meta"><div class="io-k">原创主题驱动</div><div class="io-v">${esc(it.inputLabel)}</div></div><span class="io-arrow">→</span></div>`;

  cards.push(`<article class="card" data-perm="${it.perm}" data-engine="${it.engine}" data-source="${srcType}">
    <div class="card-top">
      <span class="num">#${num}</span>
      <div class="badges">${permBadge}${engBadge}</div>
    </div>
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
      <div class="cx sys"></div><div class="ct sys">新年快乐</div>
      <div class="foot sys"><span>微信红包</span><span>小满</span></div>
    </div></div>
    <h3>${esc(it.title)}</h3>
    <p class="tag">${esc(it.style)}</p>
    <div class="links">
      <a href="${dir}/result/preview.html" target="_blank">单款全屏预览</a>
      <a href="${dir}/hongbao.zip" download>下载 ZIP（${it.perm === 'full' ? '三件套' : '单图'}）</a>
    </div>
  </article>`);
}

const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>微信红包封面 v4.0 · 50 款全风格「输入 → 输出」双权限矩阵</title>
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
h1{font-size:30px;margin:0 0 8px;letter-spacing:.3px}
.sub{color:#6f645a;font-size:14.5px;margin:0 0 18px}
.toolbar{display:flex;flex-direction:column;gap:10px;align-items:center}
.bar-row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;align-items:center}
button{font:inherit;font-size:13.5px;padding:7px 14px;border-radius:10px;border:1px solid #d7be9f;background:#fffaf2;color:#7d2316;cursor:pointer;transition:.15s}
button:hover{background:#f7e7d5}
button.active,button[aria-pressed=true]{background:#8f2618;color:#fff;border-color:#8f2618}
.count-pill{font-size:13px;font-weight:600;padding:6px 12px;border-radius:99px;background:#e8dccb;color:#4f3522}
.grid{max-width:1480px;margin:22px auto 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:22px}
.card{background:#fdfaf5;border:1px solid #e5dacb;border-radius:18px;padding:14px 14px 16px;box-shadow:0 6px 20px #5e38190d;display:flex;flex-direction:column;align-items:center}
.card.hidden{display:none}
.card-top{width:100%;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.num{font-weight:700;font-size:14px;color:#8f2618;background:#f5e5d3;padding:2px 9px;border-radius:8px}
.badges{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
.badge{font-size:11.5px;font-weight:600;padding:3px 8px;border-radius:99px}
.badge.full{background:#8f2618;color:#fff3d6}
.badge.single{background:#1c3d6e;color:#eef4ff}
.badge.ai{background:#f2e4d5;color:#6e3a18}
.badge.zeroai{background:#e1efe7;color:#14573a}
.io-bar{width:100%;display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:12px;background:#f5eee3;border:1px solid #e7dbc9;margin-bottom:12px}
.in-thumb{width:48px;height:48px;border-radius:8px;object-fit:cover;flex:none;border:1px solid #d4c4ae;background:#fff}
.in-chip{width:48px;height:48px;border-radius:8px;display:grid;place-items:center;flex:none;background:linear-gradient(135deg,#2a1f1b,#593226);color:#ffdf9e;font-size:11px;font-weight:700}
.io-meta{flex:1;min-width:0;text-align:left}
.io-k{font-size:10.5px;color:#8a7b6c;text-transform:uppercase;letter-spacing:.4px}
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
  <h1>微信红包封面 v4.0 · 50 款全风格「输入 → 输出」双权限画廊</h1>
  <p class="sub">覆盖 19 组真实网络实拍/名画素材 + 12 组原创主题 · 精准 25 款「完整权限三件套」+ 25 款「普通用户纯单图（0挂件）」· 全图内嵌自包含，IDE 预览框即开即看</p>
  <div class="toolbar">
    <div class="bar-row">
      <button class="f-perm active" data-val="all">全部（50 款）</button>
      <button class="f-perm" data-val="full">🔓 完整权限 · 三件套（25 款）</button>
      <button class="f-perm" data-val="single">📱 普通用户 · 纯单图（25 款）</button>
      <span class="count-pill" id="cnt">当前显示 50 / 50 款</span>
    </div>
    <div class="bar-row">
      <button class="f-eng active" data-val="all">全部引擎</button>
      <button class="f-eng" data-val="ai">🤖 AI 跨媒介深度重构（32 款）</button>
      <button class="f-eng" data-val="zeroai">⚡ 零 AI 像素级风格引擎 0.4s 直出（18 款）</button>
      <button class="f-src active" data-val="all">全部来源</button>
      <button class="f-src" data-val="photo">🖼️ 真实来图改造（38 款）</button>
      <button class="f-src" data-val="prompt">✨ 原创主题直出（12 款）</button>
    </div>
    <div class="bar-row">
      <button data-sw="off">隐藏挂件</button>
      <button data-sw="long">切换 24h 长提示</button>
      <button data-sw="clean">隐藏微信界面</button>
    </div>
  </div>
</header>
<main class="grid" id="grid">
${cards.join('\n')}
</main>
<script>
let perm = 'all', eng = 'all', src = 'all';
const cards = [...document.querySelectorAll('.card')];
const cnt = document.getElementById('cnt');
function apply() {
  let shown = 0;
  for (const c of cards) {
    const ok = (perm === 'all' || c.dataset.perm === perm)
            && (eng === 'all' || c.dataset.engine === eng)
            && (src === 'all' || c.dataset.source === src);
    c.classList.toggle('hidden', !ok);
    if (ok) shown++;
  }
  cnt.textContent = '当前显示 ' + shown + ' / ' + cards.length + ' 款';
}
document.querySelectorAll('.f-perm').forEach(b => b.onclick = () => {
  document.querySelectorAll('.f-perm').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); perm = b.dataset.val; apply();
});
document.querySelectorAll('.f-eng').forEach(b => b.onclick = () => {
  document.querySelectorAll('.f-eng').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); eng = b.dataset.val; apply();
});
document.querySelectorAll('.f-src').forEach(b => b.onclick = () => {
  document.querySelectorAll('.f-src').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); src = b.dataset.val; apply();
});
document.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  document.body.classList.toggle(b.dataset.sw, on);
});
</script>
</body>
</html>`;

writeFileSync('index.html', html, 'utf8');
const mb = (Buffer.byteLength(html) / 1024 / 1024).toFixed(2);
console.log(`Built self-contained index.html (${mb} MB) with 50 inlined cards, 0 external image dependencies!`);
