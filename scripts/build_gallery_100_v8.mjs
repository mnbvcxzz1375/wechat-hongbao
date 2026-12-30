#!/usr/bin/env node
// v8.0 100-Style Dual-Permission Side-by-Side Self-Contained Gallery Builder (100 Styles x 2 Permissions = 200 Verified Pure-AI Packs!)
// Each card = 1 creative style showing BOTH [🔓 Full-Permission 3-Slot] AND [📱 Ordinary-User Single-Image] side-by-side!
// 100% Base64 inlined (0 external image src=) so it renders crisply in any IDE preview pane or offline browser.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';

const V8_66 = JSON.parse(readFileSync('scripts/styles_v8_66.json', 'utf8'));

// All 100 Styles: each entry has { num, cat, title, style, wishes, fp, si, input?, inputLabel }
const EXISTING_34 = [
  // 17 Existing Dedicated Dual-AI Pairs (#01..#17)
  { cat: 'heritage', title: '翡翠竹筒大熊猫盲盒',       style: '国潮盲盒 · 翡翠竹筒抱笋',     wishes: '竹报平安，国宝派福', fp: 'v4-fp-ai-panda-bamboo',       si: 'v5-si-box-panda',           input: 'web-samples/06-real-panda.jpg',         inputLabel: '实拍大熊猫' },
  { cat: 'daily',    title: '实拍柴犬破窗礼盒',         style: '3D 礼盒 · 破箱跃出柴犬',      wishes: '旺财进门，万事大吉', fp: 'v3-ai-shiba-box',             si: 'single-ai-shiba',           input: 'web-samples/02-real-cat.jpg',           inputLabel: '实拍柴犬' },
  { cat: 'heritage', title: '2027 敦煌茶金瑞羊神龛',     style: '敦煌藻井 · 燕麦茶金捧柿',     wishes: '丁未大吉，喜气洋洋', fp: 'goat-2027-dunhuang',          si: 'single-ai-goat2027',        input: null,                                    inputLabel: '2027 丁未羊年限定' },
  { cat: 'kinetic',  title: '3D 赛车神庙火环奖台',       style: '3D 游戏 · 冲破火环撒币',      wishes: '一路领跑，马到成功', fp: 'v3-ai-racing-podium',         si: 'single-ai-racing',          input: 'web-samples/04-real-game.jpg',          inputLabel: '3D 赛车游戏截图' },
  { cat: 'heritage', title: '梵高星夜烟花 2027 瑞羊',    style: '名画二创 · 星夜烟花牧羊',     wishes: '星河烟火，瑞羊纳福', fp: 'v5-fp-ai-vangogh-firework-box',si: 'v5-si-art-vangogh-cny',    input: 'web-samples/15-real-vangogh.jpg',       inputLabel: '梵高《星月夜》' },
  { cat: 'heritage', title: '维米尔红宫灯耳坠少女匣',    style: '名画二创 · 红灯笼耳坠捧封',   wishes: '明珠添喜，岁岁顺意', fp: 'v5-fp-ai-pearl-opera-box',    si: 'v5-si-art-pearl-cny',       input: 'web-samples/19-real-pearl-earring.jpg', inputLabel: '维米尔《珍珠耳环》' },
  { cat: 'fantasy',  title: '和服花灯雨夜戏楼',          style: '王家卫 35mm / 3D 琉璃飞檐',   wishes: '灯火阑珊，花灯贺岁', fp: 'v3-ai-kimono-pavilion',       si: 'v5-si-art-lantern-cinema',  input: 'web-samples/01-real-portrait.jpg',      inputLabel: '实拍和服双人' },
  { cat: 'kinetic',  title: '东京霓虹赛博街机醒狮',      style: '赛博霓虹 / 80s 蒸汽波 VHS',   wishes: '赛博开局，红运全开', fp: 'v4-fp-ai-cyber-arcade',       si: 'v5-si-bold-vapor-lion',     input: 'web-samples/14-real-tokyo-neon.jpg',    inputLabel: '实拍东京霓虹街' },
  { cat: 'food',     title: '景泰蓝铜锅九宫格红油火锅',  style: '美食暴击 · 沸腾红油夹金饺',   wishes: '热气腾腾，团圆美满', fp: 'v5-fp-ai-ramen-hotpot-pot',   si: 'v5-si-box-hotpot',          input: 'web-samples/17-real-ramen.jpg',         inputLabel: '实拍日式拉面' },
  { cat: 'fun',      title: '千禧复古 Win98 暴富弹窗',   style: '拟真 UI · Win98 弹窗破屏',    wishes: '已自动到账，禁止拒绝', fp: 'win98-goat',                si: 'v5-si-box-win98',           input: 'web-samples/03-real-anime.png',         inputLabel: '二次元动漫原图' },
  { cat: 'heritage', title: '初日富士红金达摩跃双鲤',    style: '祈福神龛 / 瑞士粗野海报',     wishes: '必胜开运，初日纳福', fp: 'v5-fp-ai-fuji-daruma-shrine', si: 'v5-si-art-fuji-koi',        input: 'web-samples/13-real-fuji.jpg',          inputLabel: '实拍富士山' },
  { cat: 'heritage', title: '故宫剔红牡丹 & 6 层纸雕',   style: '宫廷剔红雕漆 / 6 层背光纸雕', wishes: '花开富贵，剔红纳祥', fp: 'v5-fp-ai-peony-lacquer',      si: 'v5-si-bold-papercut-peony', input: 'web-samples/11-real-peony.jpg',         inputLabel: '实拍洛阳牡丹' },
  { cat: 'heritage', title: '徽州竹骨鱼灯 & 盘金苏绣鲤', style: '非遗鱼灯楼 / 盘金苏绣微距',   wishes: '鱼灯巡游，年年有余', fp: 'v5-fp-ai-koi-lantern',        si: 'v5-si-bold-embroidery-koi', input: 'web-samples/16-real-koi.jpg',           inputLabel: '实拍红白锦鲤' },
  { cat: 'heritage', title: '景泰蓝掐丝翠鸟 & 琉璃花窗', style: '景泰蓝掐丝 / 哥特彩绘玻璃',   wishes: '翠羽报春，金玉满堂', fp: 'v5-fp-ai-kingfisher-cloisonne',si: 'v5-si-bold-glass-lantern', input: 'web-samples/10-real-kingfisher.jpg',    inputLabel: '实拍蓝翠鸟' },
  { cat: 'daily',    title: '青花瓷拉面碗 & 木刻招财猫', style: '青花瓷面屋 / 双色木刻版画',   wishes: '热面暖心，招财进宝', fp: 'v4-fp-ai-cat-ramen',          si: 'v4-si-ai-cat-woodblock',    input: 'web-samples/07-real-orange-cat.jpg',    inputLabel: '实拍狸花猫' },
  { cat: 'heritage', title: '广东醒狮戏台 & 黏土微笑柯基',style: '非遗醒狮戏台 / 阿德曼黏土',   wishes: '醒狮贺岁，旺到飞起', fp: 'v5-fp-ai-corgi-liondance',    si: 'v4-si-ai-corgi-clay',       input: 'web-samples/09-real-corgi.jpg',         inputLabel: '实拍微笑柯基' },
  { cat: 'heritage', title: '朱砂木刻戏匣 & 普鲁士蓝晒狐',style: '非遗木刻 / 19世纪普鲁士蓝晒', wishes: '瑞狐衔福，鸿运当头', fp: 'v4-fp-ai-fox-woodblock',      si: 'v5-si-art-fox-cyanotype',   input: 'web-samples/08-real-red-fox.jpg',       inputLabel: '实拍雪地红狐' },

  // 17 Existing Whole-Object + Floating-3D Studio Twin Pairs (#18..#34)
  { cat: 'fantasy',  title: '发光橙金云朵落星雨花海',    style: '小红书 1.8万+ · 发光彩云光雨', wishes: '云开见月，星雨皆甜', fp: 'v7-fp-cloud-rain',            si: 'v7-fp-cloud-rain-si',       input: null, inputLabel: '小红书 1.8万+ 爆单公式' },
  { cat: 'heritage', title: '欧式巴洛克鎏金天使羽翼雕塑',style: '小红书 1万+ · 卢浮宫暗黑华丽', wishes: '璀璨夺目，万事胜意', fp: 'v7-fp-baroque-wings',         si: 'v7-fp-baroque-wings-si',    input: null, inputLabel: '小红书 1万+ 高定雕塑' },
  { cat: 'fun',      title: '搞笑强化投喂牛皮纸袋',      style: '月销第1 · 透明挂孔包装袋',    wishes: '强化投喂，快长肉肉', fp: 'v7-fp-feedbag-meme',          si: 'v7-fp-feedbag-meme-si',     input: null, inputLabel: '当月热销第1 · 整活袋' },
  { cat: 'daily',    title: '奶油手绘双猫贴贴全包边',    style: '淘宝爆款 · 波浪蕾丝全包边',   wishes: '新年快乐，喵运暴富', fp: 'v6-fp-cream-twincats',        si: 'v6-fp-cream-twincats-si',   input: null, inputLabel: '淘宝爆款 · 奶油双猫' },
  { cat: 'daily',    title: '冬日萌宠贴贴小熊轮廓手账',  style: '淘宝爆款 · 全身小熊轮廓包边', wishes: '冬日贴贴，好运连连', fp: 'v6-fp-bear-stickers',         si: 'v6-fp-bear-stickers-si',    input: null, inputLabel: '淘宝爆款 · 贴贴手账' },
  { cat: 'fantasy',  title: '烟火向星辰鎏金童话城堡',    style: '淘宝爆款 · 香槟金烟花城堡',   wishes: '烟火向星辰，所愿皆成真', fp: 'v6-fp-castle-fireworks',  si: 'v6-fp-castle-fireworks-si', input: null, inputLabel: '淘宝爆款 · 烟火城堡' },
  { cat: 'food',     title: '满杯黑糖波霸奶茶立式整物',  style: '365天日常请客 · 奶盖小熊破顶',wishes: '今日份快乐，请你喝奶茶', fp: 'v6-fp-boba-milktea',      si: 'v6-fp-boba-milktea-si',     input: null, inputLabel: '365天请客 · 波霸奶茶' },
  { cat: 'heritage', title: '红墙金瓦上上签御守锦囊',    style: '全年玄学祈福 · 竹签流苏破顶', wishes: '诸事顺遂，一举上岸', fp: 'v6-fp-temple-amulet',         si: 'v6-fp-temple-amulet-si',    input: null, inputLabel: '全年祈福 · 上上签御守' },
  { cat: 'heritage', title: '2027 满屏金元宝喜庆大萌羊', style: '淘宝爆款 · 流金珠链全包边',   wishes: '羊年大吉，金玉满堂', fp: 'v6-fp-gold-lamb2027',         si: 'v6-fp-gold-lamb2027-si',    input: null, inputLabel: '淘宝爆款 · 2027 大萌羊' },
  { cat: 'heritage', title: '2027 非遗黑漆螺钿瑞羊',     style: '非遗大漆 · 贝壳虹彩螺钿匣',   wishes: '流光溢彩，喜气洋洋', fp: 'luodian-goat-2027',           si: 'luodian-goat-2027-si',      input: null, inputLabel: '非遗螺钿 · 2027 瑞羊' },
  { cat: 'food',     title: '暴富金条薯条盒整物',        style: '小红书拟物爆款 · 金条破顶',   wishes: '暴富加满，日进斗金', fp: 'fries-box',                   si: 'fries-box-si',              input: null, inputLabel: '小红书拟物 · 金条薯条' },
  { cat: 'popmart',  title: '柴犬招财扭蛋机（含动效）',  style: '日系潮玩 · 48帧闪粉扭蛋机',   wishes: '好运扭出来，天天发大财', fp: 'shiba-gachapon',          si: 'shiba-gachapon-si',         input: null, inputLabel: '潮玩扭蛋 · 48帧动效' },
  { cat: 'fantasy',  title: '星光折纸招财猫神龛',        style: '轻奢折纸 · 独立猫头气泡',     wishes: '星河长伴，招财进宝', fp: 'starlight-cat',               si: 'starlight-cat-si',          input: null, inputLabel: '折纸轻奢 · 星光招财猫' },
  { cat: 'food',     title: '热气腾腾小狗汤包蒸笼',      style: '治愈美食 · 掀盖蒸汽汤包笼',   wishes: '热气腾腾，开心满格', fp: 'dumpling-steamer',            si: 'dumpling-steamer-si',       input: null, inputLabel: '治愈美食 · 小狗蒸笼' },
  { cat: 'food',     title: '阿德曼定格黏土咖啡杯',      style: '手作黏土 · 拉花热杯立式整物', wishes: '早C晚安，拿铁发财', fp: 'v4-fp-ai-coffee-clay',        si: 'v4-fp-ai-coffee-clay-si',   input: 'web-samples/12-real-latte.jpg',  inputLabel: '实拍拿铁拉花' },
  { cat: 'fantasy',  title: '哥特彩绘玻璃樱花花窗盒',    style: '哥特琉璃 · 迎春樱花尖拱顶',   wishes: '繁花似锦，琉璃呈祥', fp: 'v4-fp-ai-sakura-stainedglass',si: 'v4-fp-ai-sakura-stainedglass-si', input: 'web-samples/18-real-sakura.jpg', inputLabel: '实拍垂枝樱花' },
  { cat: 'heritage', title: '浮世绘冲浪里 3D 跃金鲤',    style: '名画 3D 二创 · 巨浪跃金鲤',   wishes: '乘风破浪，鲤跃龙门', fp: 'v3-ai-ukiyoe-wave',           si: 'v3-ai-ukiyoe-wave-si',      input: 'web-samples/05-real-art.jpg',    inputLabel: '葛饰北斋《冲浪里》' }
];

// Normalize categories from V8_66 into 6 clean filter tabs
function mapCat(c) {
  if (c === 'popmart') return 'popmart';
  if (c === 'kinetic' || c === 'tech') return 'kinetic';
  if (c === 'fantasy' || c === 'romance') return 'fantasy';
  if (c === 'food') return 'food';
  if (c === 'fun') return 'fun';
  return 'heritage';
}

export const CATALOG_100 = [
  ...EXISTING_34,
  ...V8_66.map(it => ({
    cat: mapCat(it.cat),
    title: it.title,
    style: it.style,
    wishes: it.wishes,
    fp: it.id,
    si: it.siExisting || `${it.id}-si`,
    input: null,
    inputLabel: it.style.split('·')[0].trim(),
    isV8: true
  }))
];

if (CATALOG_100.length !== 100) throw new Error(`Expected 100 styles, got ${CATALOG_100.length}`);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const uriCache = new Map();

async function getCoverUri(path) {
  if (uriCache.has('c:' + path)) return uriCache.get('c:' + path);
  const buf = await sharp(path).resize(300, 400, { fit: 'fill' }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
  const uri = `data:image/jpeg;base64,${buf.toString('base64')}`;
  uriCache.set('c:' + path, uri);
  return uri;
}
async function getAlphaPngUri(path, maxW) {
  const key = `a:${maxW}:${path}`;
  if (uriCache.has(key)) return uriCache.get(key);
  const buf = await sharp(path).resize({ width: maxW }).png({ palette: true, quality: 80, compressionLevel: 9 }).toBuffer();
  const uri = `data:image/png;base64,${buf.toString('base64')}`;
  uriCache.set(key, uri);
  return uri;
}

const CAT_LABELS = {
  popmart: '🧸 泡泡玛特潮玩',
  kinetic: '⚙️ 浮夸机关/科技',
  fantasy: '🌌 超现实奇观/浪漫',
  food:    '🍰 美食甜品暴击',
  fun:     '🤣 脑洞整活/包装',
  daily:   '🐱 奶油萌宠/日常',
  heritage:'🏮 非遗/名画/高定'
};

async function renderStyleCard(it, idx) {
  const num = String(idx + 1).padStart(3, '0');
  const fpUp = `series/${it.fp}/result/upload`;
  const siUp = `series/${it.si}/result/upload`;
  const fpCover = await getCoverUri(`${fpUp}/封面图.jpg`);
  const fpPendant = existsSync(`${fpUp}/封面挂件.png`) ? await getAlphaPngUri(`${fpUp}/封面挂件.png`, 310) : null;
  const fpBubble = existsSync(`${fpUp}/气泡挂件.png`) ? await getAlphaPngUri(`${fpUp}/气泡挂件.png`, 210) : null;
  const siCover = await getCoverUri(`${siUp}/封面图.jpg`);
  let siBubbleY = 58;
  try { siBubbleY = JSON.parse(readFileSync(`series/${it.si}/result/report.json`, 'utf8')).recommendedBubbleY ?? 58; } catch {}

  const newBadge = it.isV8 ? `<span class="badge new">v8 新品</span>` : '';
  const catBadge = `<span class="badge cat">${CAT_LABELS[it.cat] || it.cat}</span>`;
  const searchStr = `${num} ${it.title} ${it.style} ${it.wishes} ${it.inputLabel || ''}`.toLowerCase();

  return `<article class="card" data-cat="${it.cat}" data-v8="${it.isV8 ? '1' : '0'}" data-q="${esc(searchStr)}">
    <div class="card-head">
      <div class="head-l"><span class="num">#${num}</span><h3>${esc(it.title)}</h3></div>
      <div class="badges">${newBadge}${catBadge}</div>
    </div>
    <p class="subtag">${esc(it.style)} · 祝福语：「${esc(it.wishes)}」</p>
    <div class="dual">
      <div class="col col-fp">
        <div class="col-lbl fp">🔓 完整权限 · 真异形三件套</div>
        <div class="pkt-wrap"><div class="rp">
          <div class="pocket"><img class="picture" alt="完整权限封面" src="${fpCover}"></div>
          ${fpPendant ? `<img class="addon" alt="封面挂件" src="${fpPendant}">` : ''}
          <div class="sender sys"><i>福</i>小满的红包</div>
          <div class="wishes sys">${esc(it.wishes)}</div>
          <div class="expired sys">该红包已超过24小时。如已领取，可在红包记录中查看</div>
          <div class="coin sys">开</div>
          <div class="taken sys">查看领取详情 〉</div>
        </div></div>
        <div class="chat-wrap"><div class="chat">
          <div class="msg"><img class="strip" alt="气泡底" src="${fpCover}" style="object-position:50% 10%"></div>
          ${fpBubble ? `<img class="extra" alt="气泡挂件" src="${fpBubble}">` : ''}
          <div class="cx sys"></div><div class="ct sys">恭喜发财</div>
          <div class="foot sys"><span>微信红包</span><span>小满</span></div>
        </div></div>
        <div class="links">
          <a href="series/${it.fp}/result/preview.html" target="_blank">预览</a>
          <a href="series/${it.fp}/hongbao.zip" download>下载三件套 ZIP</a>
        </div>
      </div>

      <div class="col col-si">
        <div class="col-lbl si">📱 普通用户 · 单图拟异形（0 挂件）</div>
        <div class="pkt-wrap"><div class="rp">
          <div class="pocket"><img class="picture" alt="普通用户单图" src="${siCover}"></div>
          <div class="sender sys"><i>福</i>小满的红包</div>
          <div class="wishes sys">${esc(it.wishes)}</div>
          <div class="expired sys">该红包已超过24小时。如已领取，可在红包记录中查看</div>
          <div class="coin sys">开</div>
          <div class="taken sys">查看领取详情 〉</div>
        </div></div>
        <div class="chat-wrap"><div class="chat">
          <div class="msg"><img class="strip" alt="气泡底" src="${siCover}" style="object-position:50% ${siBubbleY}%"></div>
          <div class="cx sys"></div><div class="ct sys">恭喜发财</div>
          <div class="foot sys"><span>微信红包</span><span>小满</span></div>
        </div></div>
        <div class="links">
          <a href="series/${it.si}/result/preview.html" target="_blank">预览</a>
          <a href="series/${it.si}/hongbao.zip" download>下载单图 ZIP</a>
        </div>
      </div>
    </div>
  </article>`;
}

if (process.argv[1] && process.argv[1].endsWith('build_gallery_100_v8.mjs')) {
  // Re-order so the most eye-catching Pop-Mart & Wild Hyper-3D v8 showcases appear FIRST, followed by all other genres!
  const v8PopFirst = [
    ...CATALOG_100.filter(x => x.isV8 && x.cat === 'popmart'),
    ...CATALOG_100.filter(x => x.isV8 && x.cat === 'kinetic'),
    ...CATALOG_100.filter(x => x.isV8 && x.cat === 'fantasy'),
    ...CATALOG_100.filter(x => x.isV8 && (x.cat === 'food' || x.cat === 'fun')),
    ...CATALOG_100.filter(x => x.isV8 && x.cat === 'heritage'),
    ...CATALOG_100.filter(x => !x.isV8)
  ];
  const cardsHtml = [];
  for (let i = 0; i < v8PopFirst.length; i++) {
    cardsHtml.push(await renderStyleCard(v8PopFirst[i], i));
  }

  const counts = { popmart: 0, kinetic: 0, fantasy: 0, food: 0, fun: 0, daily: 0, heritage: 0 };
  for (const it of v8PopFirst) counts[it.cat] = (counts[it.cat] || 0) + 1;

  const html = `<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>微信红包封面 Skill v8.0 · 100 款全脑洞双权限对照画廊（200 套纯 AI 交付包）</title>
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
.rp .wishes{top:28.1%;font-size:6.5cqw}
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
body{margin:0;padding:24px 16px 72px;background:#f4efe6;color:#2b231d;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
header{max-width:1520px;margin:0 auto 22px;text-align:center}
h1{font-size:28px;margin:0 0 8px}
.sub{color:#6f645a;font-size:14px;margin:0 0 16px;line-height:1.55}
.toolbar{display:flex;flex-direction:column;gap:9px;align-items:center}
.bar-row{display:flex;justify-content:center;gap:7px;flex-wrap:wrap;align-items:center}
button{font:inherit;font-size:12.5px;padding:7px 13px;border-radius:10px;border:1px solid #d7be9f;background:#fffaf2;color:#7d2316;cursor:pointer;transition:.15s;font-weight:500}
button:hover{background:#f7e7d5}
button.active,button[aria-pressed=true]{background:#8f2618;color:#fff;border-color:#8f2618}
.search-box{font:inherit;font-size:13px;padding:7px 14px;border-radius:10px;border:1px solid #d7be9f;background:#fff;width:240px;outline:none}
.count-pill{font-size:12.5px;font-weight:600;padding:6px 12px;border-radius:99px;background:#e8dccb;color:#4f3522}

.grid{max-width:1560px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:20px}
@media (max-width: 600px){ .grid{grid-template-columns:1fr} }
.card{background:#fdfaf5;border:1px solid #e5dacb;border-radius:18px;padding:14px 14px 16px;box-shadow:0 6px 20px #5e38190d}
.card.hidden{display:none}
.card-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap}
.head-l{display:flex;align-items:center;gap:8px;min-width:0}
.num{font-weight:700;font-size:13px;color:#8f2618;background:#f5e5d3;padding:2px 8px;border-radius:7px;flex:none}
h3{font-size:16px;margin:0;color:#261d17}
.subtag{font-size:12px;color:#7a6a5b;margin:0 0 12px}
.badges{display:flex;gap:4px;flex-wrap:wrap}
.badge{font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px}
.badge.new{background:#d93829;color:#fff}
.badge.cat{background:#f0e4d6;color:#663e1f}

.dual{display:grid;grid-template-columns:1fr 1fr;gap:14px}
body.only-fp .col-si, body.only-si .col-fp{display:none}
body.only-fp .dual, body.only-si .dual{grid-template-columns:1fr;max-width:270px;margin:0 auto}
.col{background:#f7f1e7;border:1px solid #e8dccb;border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center}
.col-lbl{font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:99px;margin-bottom:8px;width:100%;text-align:center}
.col-lbl.fp{background:#8f2618;color:#fff3d6}
.col-lbl.si{background:#1c3d6e;color:#eef4ff}
.pkt-wrap,.chat-wrap{width:100%;max-width:225px}
.chat-wrap{margin-top:8px}
.links{display:flex;gap:6px;width:100%;justify-content:center;margin-top:10px}
.links a{font-size:11.5px;color:#8f2618;text-decoration:none;padding:5px 9px;border-radius:7px;background:#efe2d2;font-weight:500}
.links a:hover{background:#e4cdb3}
</style>
<body>
<header>
  <h1>微信红包封面 Skill v8.0 · 100 款全脑洞双权限对照大满贯画廊</h1>
  <p class="sub">严格按「1 款 = 同风格 🔓 完整权限真异形三件套 + 📱 普通用户单图拟异形」双版本 1:1 并排对照（共 <strong>100 款风格 × 2 = 200 套</strong> 100% 纯 AI 交付包，全部通过 pack.mjs verify 硬校验，0 外链秒开）</p>
  <div class="toolbar">
    <div class="bar-row">
      <button class="f-cat active" data-val="all">🎨 全部 100 款</button>
      <button class="f-cat" data-val="v8">✨ 仅看 v8 泡泡玛特/脑洞新品（66 款）</button>
      <button class="f-cat" data-val="popmart">🧸 泡泡玛特盲盒（${counts.popmart}）</button>
      <button class="f-cat" data-val="kinetic">⚙️ 浮夸机关/科技（${counts.kinetic}）</button>
      <button class="f-cat" data-val="fantasy">🌌 超现实奇观/浪漫（${counts.fantasy}）</button>
      <button class="f-cat" data-val="food">🍰 浮夸美食甜品（${counts.food}）</button>
      <button class="f-cat" data-val="fun">🤣 脑洞整活/包装（${counts.fun}）</button>
      <button class="f-cat" data-val="daily">🐱 奶油萌宠（${counts.daily}）</button>
      <button class="f-cat" data-val="heritage">🏮 非遗/名画/高定（${counts.heritage}）</button>
    </div>
    <div class="bar-row">
      <input class="search-box" id="q" placeholder="搜索风格/材质/关键词（如 泡泡、金库、水母、奶猫）...">
      <button class="f-view active" data-val="both">⚖️ 双权限并排对照</button>
      <button class="f-view" data-val="fp">🔓 只看完整权限三件套</button>
      <button class="f-view" data-val="si">📱 只看普通用户单图</button>
      <button id="t-addon" aria-pressed="false">隐藏挂件</button>
      <button id="t-long" aria-pressed="false">24h 长提示</button>
      <button id="t-ui" aria-pressed="false">隐藏微信UI</button>
      <span class="count-pill" id="cnt">当前显示 100 / 100 款（200 套）</span>
    </div>
  </div>
</header>

<main class="grid">${cardsHtml.join('\n')}</main>

<script>
let curCat = 'all', curQ = '';
const cards = [...document.querySelectorAll('.card')];
const cnt = document.getElementById('cnt');
function apply() {
  let n = 0;
  for (const c of cards) {
    const catOk = curCat === 'all' || (curCat === 'v8' ? c.dataset.v8 === '1' : c.dataset.cat === curCat);
    const qOk = !curQ || c.dataset.q.includes(curQ);
    const ok = catOk && qOk;
    c.classList.toggle('hidden', !ok);
    if (ok) n++;
  }
  cnt.textContent = \`当前显示 \${n} / 100 款（\${n * 2} 套）\`;
}
document.querySelectorAll('.f-cat').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.f-cat').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); curCat = b.dataset.val; apply();
}));
document.getElementById('q').addEventListener('input', e => { curQ = e.target.value.trim().toLowerCase(); apply(); });
document.querySelectorAll('.f-view').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.f-view').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  document.body.classList.remove('only-fp', 'only-si');
  if (b.dataset.val === 'fp') document.body.classList.add('only-fp');
  if (b.dataset.val === 'si') document.body.classList.add('only-si');
}));
for (const [id, cls] of [['t-addon','off'],['t-long','long'],['t-ui','clean']]) {
  const b = document.getElementById(id);
  b.onclick = () => { const on = document.body.classList.toggle(cls); b.setAttribute('aria-pressed', on); };
}
</script>
</body>
</html>`;

  writeFileSync('index.html', html);
  console.log(`Built v8.0 100-Style Dual-Permission index.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB): 100 styles = 200 verified packs!`);
}
