#!/usr/bin/env node
// v9.1 Minimalist Gallery + Full Authentic WeChat Red Packet Lifecycle Animation + Sandbox-Safe Preview & Download
// 100 Styles x 2 Permissions = 200 Verified Pure-AI Packs (100% Base64 inlined, 0 external src=)
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';
import { CATALOG_100 as V8_CATALOG } from './build_gallery_100_v8.mjs';

const WORKSPACE_ROOT = resolve('.');
const V9_12 = JSON.parse(readFileSync('scripts/styles_v9_12.json', 'utf8'));

const REPLACED_BY_V9 = new Set([
  'v8-15-pop-monster-plush',
  'v8-53-icecream-tower',
  'v8-25-pop-dragon-jade',
  'v8-39-jellyfish-tank',
  'v8-21-pop-gothic-doll',
  'v8-07-manga-frame',
  'v8-60-express-parcel',
  'v8-44-frozen-rose',
  'v8-66-grand-blindbox',
  'v3-ai-ukiyoe-wave',
  'v8-18-pop-crystal-tears',
  'v8-22-pop-cyber-bunny'
]);

function mapCat(c) {
  if (c === 'popmart') return 'popmart';
  if (c === 'kinetic' || c === 'tech') return 'kinetic';
  if (c === 'fantasy' || c === 'romance') return 'fantasy';
  if (c === 'food') return 'food';
  if (c === 'fun') return 'fun';
  if (c === 'daily') return 'daily';
  return 'heritage';
}

const V9_ENTRIES = V9_12.map(it => ({
  cat: mapCat(it.cat),
  title: it.title,
  style: it.style,
  wishes: it.wishes,
  fp: it.id,
  si: `${it.id}-si`,
  isV9: true,
  isV8: false
}));

const REMAINING_88 = V8_CATALOG.filter(it => !REPLACED_BY_V9.has(it.fp));

export const CATALOG_100_V9 = [
  ...V9_ENTRIES,
  ...REMAINING_88.filter(x => x.isV8 && x.cat === 'popmart'),
  ...REMAINING_88.filter(x => x.isV8 && x.cat === 'kinetic'),
  ...REMAINING_88.filter(x => x.isV8 && x.cat === 'fantasy'),
  ...REMAINING_88.filter(x => x.isV8 && (x.cat === 'food' || x.cat === 'fun')),
  ...REMAINING_88.filter(x => x.isV8 && x.cat === 'heritage'),
  ...REMAINING_88.filter(x => !x.isV8)
];

if (CATALOG_100_V9.length !== 100) {
  throw new Error(`Expected 100 styles in v9 catalog, got ${CATALOG_100_V9.length}`);
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const uriCache = new Map();

async function getCoverUri(path) {
  if (uriCache.has('c:' + path)) return uriCache.get('c:' + path);
  const buf = await sharp(path).resize(340, 454, { fit: 'fill' }).jpeg({ quality: 76, mozjpeg: true }).toBuffer();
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
function kb(path) {
  try { return Math.round(statSync(path).size / 1024); } catch { return 0; }
}

async function buildDataAndCards() {
  const metaList = [];
  const cardsHtml = [];
  const counts = { popmart: 0, kinetic: 0, fantasy: 0, food: 0, fun: 0, daily: 0, heritage: 0 };

  for (let i = 0; i < CATALOG_100_V9.length; i++) {
    const it = CATALOG_100_V9[i];
    counts[it.cat] = (counts[it.cat] || 0) + 1;
    const num = String(i + 1).padStart(3, '0');
    const fpUp = `series/${it.fp}/result/upload`;
    const siUp = `series/${it.si}/result/upload`;
    const fpCover = await getCoverUri(`${fpUp}/封面图.jpg`);
    const fpPendant = existsSync(`${fpUp}/封面挂件.png`) ? await getAlphaPngUri(`${fpUp}/封面挂件.png`, 340) : '';
    const fpBubble = existsSync(`${fpUp}/气泡挂件.png`) ? await getAlphaPngUri(`${fpUp}/气泡挂件.png`, 220) : '';
    const siCover = await getCoverUri(`${siUp}/封面图.jpg`);
    let siBubbleY = 54;
    try { siBubbleY = JSON.parse(readFileSync(`series/${it.si}/result/report.json`, 'utf8')).recommendedBubbleY ?? 54; } catch {}

    // Store light metadata only (image data URIs are read straight from DOM imgs on click so we NEVER duplicate Base64!)
    metaList.push({
      i,
      num,
      title: it.title,
      wishes: it.wishes,
      cat: it.cat,
      v9: !!it.isV9,
      fp: it.fp,
      si: it.si,
      fpZipKB: kb(`series/${it.fp}/hongbao.zip`),
      siZipKB: kb(`series/${it.si}/hongbao.zip`),
      fpPsdKB: kb(`series/${it.fp}/result/proof/分层源文件.psd`),
      siBubbleY,
      hasP: !!fpPendant,
      hasB: !!fpBubble
    });

    const searchStr = `${num} ${it.title} ${it.style} ${it.wishes} ${it.isV9 ? 'v9 无框 破边' : ''}`.toLowerCase();

    cardsHtml.push(`<article class="card${it.isV9 ? ' is-v9' : ''}" data-idx="${i}" data-cat="${it.cat}" data-v9="${it.isV9 ? '1' : '0'}" data-q="${esc(searchStr)}">
  <div class="card-top">
    <div class="card-title"><span class="num">${num}</span><h3>${esc(it.title)}</h3></div>
    ${it.isV9 ? '<span class="pill-v9">无框破边</span>' : ''}
  </div>
  <div class="pair">
    <div class="pane pane-fp">
      <div class="stage" data-act="play" data-idx="${i}" data-mode="fp" title="点击体验微信收包与拆红包全流程动画">
        <div class="rp">
          <div class="pocket"><img class="picture js-fp-cover" alt="" src="${fpCover}"></div>
          ${fpPendant ? `<img class="addon js-fp-pendant" alt="" src="${fpPendant}">` : ''}
          <div class="sender"><i>福</i>小满的红包</div>
          <div class="wishes">${esc(it.wishes)}</div>
          <div class="coin">开</div>
        </div>
        ${fpBubble ? `<img class="hidden-src js-fp-bubble" alt="" src="${fpBubble}">` : ''}
        <span class="play-hint">▶ 拆包演示</span>
      </div>
      <div class="pane-bar">
        <span class="tag fp">完整权限</span>
        <div class="acts">
          <button type="button" class="act" data-act="play" data-idx="${i}" data-mode="fp">预览</button>
          <button type="button" class="act" data-act="dl" data-idx="${i}" data-mode="fp">下载</button>
        </div>
      </div>
    </div>

    <div class="pane pane-si">
      <div class="stage" data-act="play" data-idx="${i}" data-mode="si" title="点击体验微信收包与拆红包全流程动画">
        <div class="rp">
          <div class="pocket"><img class="picture js-si-cover" alt="" src="${siCover}"></div>
          <div class="sender"><i>福</i>小满的红包</div>
          <div class="wishes">${esc(it.wishes)}</div>
          <div class="coin">开</div>
        </div>
        <span class="play-hint">▶ 拆包演示</span>
      </div>
      <div class="pane-bar">
        <span class="tag si">普通用户</span>
        <div class="acts">
          <button type="button" class="act" data-act="play" data-idx="${i}" data-mode="si">预览</button>
          <button type="button" class="act" data-act="dl" data-idx="${i}" data-mode="si">下载</button>
        </div>
      </div>
    </div>
  </div>
</article>`);
  }

  return { metaList, cardsHtml, counts };
}

if (process.argv[1] && process.argv[1].endsWith('build_gallery_100_v9.mjs')) {
  const { metaList, cardsHtml, counts } = await buildDataAndCards();
  const safeMetaJson = JSON.stringify(metaList).replace(/</g, '\\u003c');
  const safeWorkspace = JSON.stringify(WORKSPACE_ROOT).replace(/</g, '\\u003c');
  const GITHUB_URL = 'https://github.com/mnbvcxzz1375/wechat-hongbao';
  const UPSTREAM_URL = 'https://github.com/Return7-T/wechat-hongbao';
  const USDT_ADDR = 'TH7s1jHqdLMhbQwHaW2S7fGWJPXhfEQ9Hs';
  const wxQrUri = `data:image/png;base64,${(await sharp('media/sponsor/wechat-pay.png').resize({ width: 560 }).png({ palette: true, quality: 92 }).toBuffer()).toString('base64')}`;
  const usdtQrUri = `data:image/jpeg;base64,${(await sharp('media/sponsor/usdt-trc20.jpg').resize({ width: 560 }).jpeg({ quality: 90, mozjpeg: true }).toBuffer()).toString('base64')}`;

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>微信红包封面画廊 · 100 款双权限交互预览</title>
<style>
:root{
  --bg:#f6f3ee; --surface:#ffffff; --soft:#f1ece4; --line:#e7dfd4;
  --ink:#1f1916; --muted:#7a6f66; --red:#b5261b; --red-soft:#fdf0ee;
  --blue:#204578; --blue-soft:#edf3fb; --radius:16px;
}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","SF Pro Text","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;white-space:nowrap}

/* Slim Sticky Topbar */
.topbar{position:sticky;top:0;z-index:30;background:rgba(246,243,238,.86);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-bottom:1px solid var(--line)}
.topbar-in{max-width:1440px;margin:0 auto;padding:12px 20px 10px;display:flex;flex-direction:column;gap:10px}
.row-main{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.brand{display:flex;align-items:baseline;gap:10px}
.brand h1{font-size:18px;font-weight:700;margin:0;letter-spacing:-.01em}
.brand .stat{font-size:12px;color:var(--muted);font-weight:500}
.controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.search{height:34px;padding:0 12px;border-radius:9px;border:1px solid var(--line);background:var(--surface);font-size:13px;width:190px;outline:none;transition:.15s}
.search:focus{border-color:#c6a98b;width:220px}
.seg{display:inline-flex;background:var(--soft);padding:3px;border-radius:10px;gap:2px}
.seg button{height:28px;padding:0 11px;border-radius:7px;font-size:12px;font-weight:600;color:var(--muted);transition:.15s}
.seg button.active{background:var(--surface);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.08)}
.btn-ghost{height:34px;padding:0 12px;border-radius:9px;border:1px solid var(--line);background:var(--surface);font-size:12px;font-weight:600;color:var(--ink);transition:.15s;display:inline-flex;align-items:center;gap:5px;text-decoration:none;white-space:nowrap;flex:none}
.btn-ghost:hover{background:var(--soft)}
.btn-sponsor{border-color:#e9bcb3;color:var(--red);background:var(--red-soft)}
.btn-sponsor:hover{background:#fae0dc}
.btn-gh{width:34px;padding:0;justify-content:center}
.btn-gh svg{width:17px;height:17px;fill:currentColor}

/* Single-row minimalist category tabs */
.tabs{display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.tabs::-webkit-scrollbar{display:none}
.tab{flex:none;height:30px;padding:0 12px;border-radius:99px;font-size:12.5px;font-weight:500;color:var(--muted);background:transparent;transition:.15s}
.tab:hover{background:var(--soft);color:var(--ink)}
.tab.active{background:var(--ink);color:#fff}
.tab.v9-tab{color:var(--red);font-weight:600}
.tab.v9-tab.active{background:linear-gradient(135deg,#c92c20,#8e1c52);color:#fff}
.tab em{font-style:normal;opacity:.62;margin-left:3px;font-size:11px}

/* Airy Gallery Grid */
.grid{max-width:1440px;margin:0 auto;padding:20px 20px 72px;display:grid;grid-template-columns:repeat(auto-fill,minmax(460px,1fr));gap:18px}
@media(max-width:560px){.grid{grid-template-columns:1fr;padding:14px}}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:14px;transition:transform .2s,box-shadow .2s}
.card:hover{box-shadow:0 10px 28px rgba(48,30,18,.07)}
.card.is-v9{border-color:#e9b7aa}
.card.hidden{display:none}
.card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.card-title{display:flex;align-items:center;gap:8px;min-width:0}
.num{font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--muted);background:var(--soft);padding:2px 7px;border-radius:6px;flex:none}
.card.is-v9 .num{background:var(--red-soft);color:var(--red)}
.card-title h3{font-size:14.5px;font-weight:600;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill-v9{font-size:10.5px;font-weight:700;color:#fff;background:linear-gradient(135deg,#d13125,#911e54);padding:2px 8px;border-radius:99px;flex:none}

.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
body.view-fp .pane-si,body.view-si .pane-fp{display:none}
body.view-fp .pair,body.view-si .pair{grid-template-columns:1fr;max-width:240px;margin:0 auto}
.pane{background:#faf7f2;border-radius:12px;padding:10px 10px 8px;display:flex;flex-direction:column;gap:8px}
.stage{position:relative;width:100%;max-width:205px;margin:0 auto;cursor:pointer;border-radius:10px;transition:transform .22s cubic-bezier(.22,1,.36,1)}
.stage:hover{transform:translateY(-3px)}
.play-hint{position:absolute;left:50%;bottom:10%;transform:translateX(-50%) translateY(4px);opacity:0;background:rgba(20,16,14,.78);backdrop-filter:blur(6px);color:#fff;font-size:11px;font-weight:600;padding:4px 10px;border-radius:99px;white-space:nowrap;pointer-events:none;transition:.18s;z-index:6}
.stage:hover .play-hint{opacity:1;transform:translateX(-50%) translateY(0)}
.hidden-src{display:none}

.pane-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:2px}
.tag{font-size:11px;font-weight:600;padding:2px 7px;border-radius:6px;white-space:nowrap;flex:none}
.tag.fp{background:var(--red-soft);color:var(--red)}
.tag.si{background:var(--blue-soft);color:var(--blue)}
.acts{display:flex;gap:4px;flex:none}
.act{height:26px;padding:0 9px;border-radius:6px;font-size:11.5px;font-weight:600;background:var(--surface);border:1px solid var(--line);color:var(--ink);transition:.15s;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center}
.act:hover{background:var(--ink);color:#fff;border-color:var(--ink)}

/* Mobile Responsive Polish (<= 640px) */
@media(max-width:640px){
  .topbar{position:static}
  .topbar-in{padding:10px 12px 8px;gap:8px}
  .row-main{gap:8px}
  .brand{width:100%;justify-content:space-between;align-items:center}
  .brand h1{font-size:16.5px}
  .controls{width:100%;gap:6px}
  .search{width:100%;flex:1 1 100%;height:34px}
  .search:focus{width:100%}
  .seg{flex:none}
  .seg button{padding:0 9px;font-size:11.5px}
  .btn-ghost{height:32px;padding:0 9px;font-size:11.5px}
  .btn-gh{width:32px;padding:0}
  .tabs{gap:5px}
  .tab{height:28px;padding:0 10px;font-size:12px}
  .grid{padding:12px 10px 48px;gap:12px}
  .card{padding:11px;border-radius:14px}
  .card-top{margin-bottom:9px}
  .card-title h3{font-size:13.5px}
  .pair{gap:8px}
  .pane{padding:8px 7px 7px;gap:7px;border-radius:10px}
  .pane-bar{flex-direction:column;align-items:stretch;gap:6px;padding-top:2px}
  .pane-bar .tag{align-self:center;font-size:11px;padding:2px 9px}
  .pane-bar .acts{display:grid;grid-template-columns:1fr 1fr;gap:5px;width:100%}
  .pane-bar .act{height:28px;padding:0 4px;font-size:11.5px;width:100%}
  .sheet{border-radius:16px}
  .sheet-hd{padding:13px 16px}
  .sheet-hd h2{font-size:14.5px}
  .sheet-bd{padding:14px 16px 18px!important}
  .dl-actions{flex-direction:column}
  .dl-actions .btn-primary,.dl-actions .btn-soft{width:100%;justify-content:center}
  .asset-grid{grid-template-columns:1fr 1fr;gap:8px}
  .guide-tabs{gap:5px;margin-bottom:14px}
  .guide-tabs button{font-size:12px;padding:7px 6px;min-height:34px}
  .prompt-box{padding:12px 12px}
  .prompt-hd{flex-wrap:wrap;gap:6px;margin-bottom:8px}
  .prompt-hd strong{font-size:12.5px}
  .prompt-pre{padding:10px 11px;font-size:11.5px;line-height:1.65}
  .sim-bar{gap:6px}
  .sim-pill{height:30px;padding:0 10px;font-size:11.5px}
}

/* Authentic WeChat Red Packet & Chat Bubble Geometry */
.rp,.chat{position:relative;isolation:isolate;container-type:inline-size;line-height:1.36;text-align:center;margin:auto;color:#ffedc9;user-select:none}
.rp{width:100%;aspect-ratio:1053/1746}
.rp img,.chat img{position:absolute;display:block;margin:0;max-width:none}
.rp .pocket{z-index:0;position:absolute;left:4.5584%;top:6.5292%;width:90.8832%;height:90.72165%;overflow:hidden;border-radius:3.2cqw;background:#f45644;box-shadow:0 2cqw 5cqw rgba(40,14,6,.18)}
.rp .picture{width:100%;height:80.68182%;left:0;top:0;clip-path:ellipse(117% 100% at 50% 0);object-fit:cover}
.rp .addon{z-index:2;inset:0;width:100%;height:100%;pointer-events:none}
.rp .sender,.rp .wishes{position:absolute;z-index:3;width:90%;left:5%;text-shadow:0 .35cqw 1cqw rgba(40,12,0,.62);font-weight:500}
.rp .sender{font-size:4.7cqw;top:21.2%;display:flex;justify-content:center;align-items:center;gap:1.5cqw}
.rp .sender i{display:grid;place-items:center;background:#fbd291;color:#9f3721;border-radius:1.2cqw;font-size:4.6cqw;width:7.2cqw;height:7.2cqw;text-shadow:none;font-style:normal;font-weight:700}
.rp .wishes{top:28.1%;font-size:6.4cqw}
.rp .coin{position:absolute;z-index:4;width:29.63%;left:35.185%;top:69.59%;aspect-ratio:1;display:grid;place-items:center;color:#5c4228;background:linear-gradient(155deg,#ffe5b3 0%,#ecc184 65%,#dfa964 100%);font-size:12cqw;font-weight:600;border-radius:100%;box-shadow:inset 0 -.85cqw .5cqw rgba(168,107,54,.55),0 1.2cqw 2.4cqw rgba(72,32,0,.28)}

/* Modal Backdrop */
.modal{position:fixed;inset:0;z-index:100;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(15,12,10,.62);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.modal.open{display:flex;animation:fadeIn .2s ease}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}

/* Generic Clean Sheet Modal (Rules & Download) */
.sheet{background:var(--surface);border-radius:20px;width:min(560px,96vw);max-height:88vh;overflow:auto;box-shadow:0 24px 64px rgba(0,0,0,.32);animation:sheetUp .24s cubic-bezier(.22,1,.36,1)}
@keyframes sheetUp{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.sheet-hd{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--surface);z-index:2}
.sheet-hd h2{font-size:16px;margin:0}
.xbtn{width:30px;height:30px;border-radius:99px;background:var(--soft);display:grid;place-items:center;font-size:15px;color:var(--muted)}
.xbtn:hover{background:var(--line);color:var(--ink)}
.sheet-bd{padding:18px 20px 22px}

/* Permission Rules Comparison Cards */
.rule-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media(max-width:520px){.rule-grid{grid-template-columns:1fr}}
.rule-box{border:1px solid var(--line);border-radius:14px;padding:14px;background:#faf8f4}
.rule-box.fp{border-color:#e9bcb3;background:#fffaf9}
.rule-box.si{border-color:#c6d7ee;background:#f8fbff}
.rule-box h3{font-size:14px;margin:0 0 8px;display:flex;align-items:center;gap:6px}
.rule-box ul{margin:0;padding-left:16px;font-size:12.5px;line-height:1.68;color:#3d342e}
.rule-box li{margin-bottom:4px}
.rule-note{margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--soft);font-size:12px;line-height:1.6;color:var(--muted)}

/* Download Sheet */
.dl-actions{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.btn-primary{height:38px;padding:0 16px;border-radius:10px;background:var(--ink);color:#fff;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px;text-decoration:none}
.btn-primary:hover{background:#372e28}
.btn-red{background:var(--red)}.btn-red:hover{background:#941d14}
.btn-soft{height:38px;padding:0 14px;border-radius:10px;background:var(--soft);color:var(--ink);font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:6px;text-decoration:none}
.btn-soft:hover{background:var(--line)}
.path-bar{display:flex;align-items:center;gap:8px;background:var(--soft);padding:8px 10px;border-radius:10px;margin-bottom:14px}
.path-bar code{flex:1;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#4a3f37;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.asset-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:10px}
.asset-card{border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;background:#faf8f4;display:flex;flex-direction:column;align-items:center}
.asset-thumb{width:100%;height:118px;display:flex;align-items:center;justify-content:center;border-radius:8px;overflow:hidden;background:repeating-conic-gradient(#e7e3dc 0 25%,#f9f7f4 0 50%) 0/14px 14px;margin-bottom:8px}
.asset-thumb img{max-width:100%;max-height:100%;object-fit:contain}
.psd-badge{width:100%;height:118px;border-radius:8px;background:linear-gradient(145deg,#091e3a,#143a6b);color:#52b8ff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px;margin-bottom:8px;text-align:center}
.psd-badge strong{font-size:22px;letter-spacing:.04em;color:#fff}
.psd-badge span{font-size:10px;line-height:1.4;color:#a8dcff;margin-top:4px}
.asset-name{font-size:11.5px;font-weight:600;margin-bottom:2px}
.asset-spec{font-size:10.5px;color:var(--muted);margin-bottom:8px}

/* =========================================================
   AUTHENTIC WECHAT IPHONE INTERACTIVE LIFECYCLE SIMULATOR
   Stage 1: chat -> Stage 2: packet -> Stage 3: opening -> Stage 4: opened
   ========================================================= */
.sim-shell{display:flex;flex-direction:column;align-items:center;gap:12px;width:min(380px,96vw)}
.sim-top{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;color:#fff}
.sim-top .seg{background:rgba(255,255,255,.14)}
.sim-top .seg button{color:rgba(255,255,255,.78)}
.sim-top .seg button.active{background:#fff;color:var(--ink)}
.sim-close{width:34px;height:34px;border-radius:99px;background:rgba(255,255,255,.16);color:#fff;font-size:16px;display:grid;place-items:center}
.sim-close:hover{background:rgba(255,255,255,.28)}

.phone{position:relative;width:356px;max-width:94vw;height:696px;max-height:76vh;border-radius:40px;background:#ededed;box-shadow:0 28px 70px rgba(0,0,0,.55),0 0 0 8px #1b1918,0 0 0 10px rgba(255,255,255,.12);overflow:hidden;display:flex;flex-direction:column}
.ph-status{height:38px;padding:10px 24px 0;display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;color:#111;background:#ededed;flex:none;z-index:2}
.ph-nav{height:42px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e1e1e1;background:#ededed;flex:none;z-index:2;font-size:15px;font-weight:600;color:#111}
.ph-nav span.back{font-size:18px;font-weight:400;opacity:.75}
.ph-chat{flex:1;padding:16px 14px;overflow:hidden;display:flex;flex-direction:column;gap:14px;background:#ededed}
.msg-row{display:flex;align-items:flex-start;gap:9px}
.avatar{width:38px;height:38px;border-radius:7px;background:linear-gradient(135deg,#e25842,#a91f17);color:#ffe4b0;display:grid;place-items:center;font-weight:700;font-size:16px;flex:none;box-shadow:0 2px 6px rgba(0,0,0,.1)}
.txt-bubble{background:#fff;color:#191919;font-size:13.5px;line-height:1.45;padding:9px 12px;border-radius:8px;max-width:236px;box-shadow:0 1px 2px rgba(0,0,0,.04);position:relative}
.txt-bubble:before{content:"";position:absolute;left:-5px;top:12px;width:10px;height:10px;background:#fff;transform:rotate(45deg)}

/* WeChat Chat Red Packet Bubble */
.hb-msg-wrap{position:relative;width:248px;cursor:pointer;transition:transform .16s}
.hb-msg-wrap:hover{transform:scale(1.018)}
.hb-msg-wrap:active{transform:scale(.97)}
.hb-msg-wrap.claimed{opacity:.72}
.hb-msg-wrap .chat{width:100%;aspect-ratio:735/384;color:#fff;margin:0}
.hb-msg-wrap .chat .msg{position:absolute;left:2.04%;width:97.96%;top:15.625%;height:68.75%;background:#f79e41;overflow:hidden;border-radius:8px;box-shadow:0 2px 8px rgba(206,112,26,.2)}
.hb-msg-wrap .chat .strip{object-fit:cover;width:100%;height:100%;left:0;opacity:.76}
.hb-msg-wrap .chat .msg:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#f69b35 4%,#f69b35f0 36%,#f69b352a 78%,#f69b3508)}
.hb-msg-wrap .chat .extra{position:absolute;left:33.06%;width:65.31%;top:0;height:100%;pointer-events:none;z-index:3}
.hb-msg-wrap .chat .ct{position:absolute;font-size:13.5px;left:24%;top:31%;font-weight:500;text-align:left;max-width:66%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(120,45,0,.22);z-index:2}
.hb-msg-wrap .chat .cs{position:absolute;font-size:11px;left:24%;top:51%;opacity:.92;z-index:2;display:none}
.hb-msg-wrap.claimed .chat .cs{display:block}
.hb-msg-wrap .chat .cx{position:absolute;left:7.5%;top:29%;width:12.5%;height:30%;border-radius:4px;background:radial-gradient(circle at 50% 45%,#ffd280 0 18%,transparent 19%),radial-gradient(ellipse 90% 60% at 50% 0%,#ffdeac 0 77%,#fa6449 79%);z-index:2}
.hb-msg-wrap .chat .foot{display:flex;justify-content:space-between;position:absolute;left:6%;right:5%;bottom:18.5%;font-size:10.5px;color:#fff8eb;z-index:2}
.tap-cue{margin:4px 0 0 47px;font-size:11.5px;color:#8a7f74;display:inline-flex;align-items:center;gap:5px}
.tap-dot{width:7px;height:7px;border-radius:99px;background:#e64340;animation:pulseDot 1.3s infinite}
@keyframes pulseDot{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.6);opacity:.35}}

.ph-input{height:52px;padding:8px 12px;border-top:1px solid #dfdfdf;background:#f7f7f7;display:flex;align-items:center;gap:8px;flex:none}
.ph-input .bar{flex:1;height:34px;border-radius:6px;background:#fff}
.ph-input .ico{width:26px;height:26px;border-radius:99px;border:1.5px solid #555;display:grid;place-items:center;font-size:14px;color:#444}

/* Stage 2 & 3 Overlay: Pop-up Packet -> Coin Spin -> Split Flap! */
.wx-overlay{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,0);pointer-events:none;opacity:0;transition:background .28s ease,opacity .24s ease}
.phone.s-packet .wx-overlay,.phone.s-opening .wx-overlay,.phone.s-splitting .wx-overlay{opacity:1;pointer-events:auto;background:rgba(0,0,0,.68)}
.phone.s-splitting .wx-overlay{background:rgba(0,0,0,0);pointer-events:none}

.wx-pkt-box{width:min(274px,40vh,76vw);position:relative;transform:scale(.34) translateY(72px);opacity:0;transition:transform .36s cubic-bezier(.22,1.16,.36,1),opacity .22s ease}
.phone.s-packet .wx-pkt-box,.phone.s-opening .wx-pkt-box,.phone.s-splitting .wx-pkt-box{transform:scale(1) translateY(0);opacity:1}

/* Split-Flap Packet Architecture matching real WeChat red packet open choreography */
.wx-rp{position:relative;width:100%;aspect-ratio:1053/1746;container-type:inline-size;color:#ffedc9;text-align:center;user-select:none}
.wx-flap-bot{position:absolute;left:4.5584%;top:6.5292%;width:90.8832%;height:90.72165%;border-radius:3.2cqw;background:#f45644;box-shadow:0 10px 30px rgba(0,0,0,.42);transition:transform .48s cubic-bezier(.32,.72,0,1),opacity .42s ease}
.wx-flap-top{position:absolute;inset:0;z-index:2;transition:transform .48s cubic-bezier(.32,.72,0,1),opacity .42s ease}
.wx-flap-top .pocket-top{position:absolute;left:4.5584%;top:6.5292%;width:90.8832%;height:90.72165%;overflow:hidden;border-radius:3.2cqw;pointer-events:none}
.wx-flap-top .picture{position:absolute;width:100%;height:80.68182%;left:0;top:0;clip-path:ellipse(117% 100% at 50% 0);object-fit:cover;display:block}
.wx-flap-top .addon{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:2}
.wx-flap-top .sender,.wx-flap-top .wishes,.wx-flap-top .expired{position:absolute;z-index:4;width:90%;left:5%;text-shadow:0 .35cqw 1cqw rgba(40,12,0,.65);font-weight:500}
.wx-flap-top .sender{font-size:4.7cqw;top:21.2%;display:flex;justify-content:center;align-items:center;gap:1.5cqw}
.wx-flap-top .sender i{display:grid;place-items:center;background:#fbd291;color:#9f3721;border-radius:1.2cqw;font-size:4.6cqw;width:7.2cqw;height:7.2cqw;text-shadow:none;font-style:normal;font-weight:700}
.wx-flap-top .wishes{top:28.1%;font-size:6.4cqw}
.wx-flap-top .expired{display:none;left:12%;width:76%;top:28%;font-size:6cqw}
.wx-flap-bot .taken{display:none;position:absolute;bottom:6.5%;width:100%;font-size:4.2cqw;color:#ffedc9}

.wx-rp.long .wishes,.wx-rp.long .wx-coin-wrap{display:none}
.wx-rp.long .expired,.wx-rp.long .taken{display:block}

/* Interactive 3D Spinning Gold Coin ("开") */
.wx-coin-wrap{position:absolute;z-index:6;width:29.63%;left:35.185%;top:69.59%;aspect-ratio:1;perspective:600px;cursor:pointer}
.wx-coin{width:100%;height:100%;border-radius:100%;display:grid;place-items:center;color:#5c4228;font-size:12cqw;font-weight:600;background:linear-gradient(155deg,#ffe9be 0%,#ecc184 62%,#d79c52 100%);box-shadow:inset 0 -.9cqw .5cqw rgba(168,107,54,.55),0 1.4cqw 3cqw rgba(72,32,0,.38);transform-style:preserve-3d;position:relative;transition:transform .16s}
.wx-coin:hover{transform:scale(1.06)}
.wx-coin:after{content:"";position:absolute;inset:5%;border-radius:100%;border:1.5px solid rgba(255,244,214,.65);pointer-events:none}
.phone.s-packet .wx-coin{animation:coinBreathe 1.8s ease-in-out infinite}
@keyframes coinBreathe{0%,100%{box-shadow:inset 0 -.9cqw .5cqw rgba(168,107,54,.55),0 0 0 0 rgba(255,222,155,.55)}50%{box-shadow:inset 0 -.9cqw .5cqw rgba(168,107,54,.55),0 0 0 11px rgba(255,222,155,0)}}
.phone.s-opening .wx-coin{animation:coinSpin3D .72s cubic-bezier(.45,.05,.55,.95) forwards}
@keyframes coinSpin3D{
  0%{transform:rotateY(0deg) scale(1);filter:brightness(1)}
  45%{transform:rotateY(540deg) scale(1.1);filter:brightness(1.22)}
  100%{transform:rotateY(1080deg) scale(.92);filter:brightness(1.1)}
}
/* Split-Flap Open Motion */
.phone.s-splitting .wx-flap-top{transform:translateY(-118%);opacity:0}
.phone.s-splitting .wx-flap-bot{transform:translateY(118%);opacity:0}
.phone.s-splitting .wx-coin-wrap{transform:scale(0);opacity:0;transition:transform .2s,opacity .2s}

.wx-dismiss{margin-top:16px;width:36px;height:36px;border-radius:99px;border:1.5px solid rgba(255,237,201,.7);color:#ffedc9;font-size:17px;display:grid;place-items:center;transition:opacity .2s}
.phone.s-opening .wx-dismiss,.phone.s-splitting .wx-dismiss{opacity:0;pointer-events:none}

/* Stage 4: Authentic WeChat Opened Amount Detail Page */
.wx-detail{position:absolute;inset:0;z-index:8;background:#fff;display:flex;flex-direction:column;opacity:0;pointer-events:none;transform:scale(.96);transition:opacity .32s ease,transform .36s cubic-bezier(.22,1,.36,1)}
.phone.s-splitting .wx-detail,.phone.s-opened .wx-detail{opacity:1;pointer-events:auto;transform:scale(1)}
.dt-hero{position:relative;height:152px;background:#e04b3c;overflow:hidden;border-bottom-left-radius:50% 24px;border-bottom-right-radius:50% 24px;flex:none}
.dt-hero img{width:100%;height:100%;object-fit:cover;object-position:50% 50%;opacity:.92}
.dt-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.32),rgba(0,0,0,.05) 55%,rgba(195,46,34,.35))}
.dt-top{position:absolute;top:40px;left:14px;right:14px;z-index:2;display:flex;justify-content:space-between;color:#ffedc9;font-size:14px;font-weight:600}
.dt-body{padding:24px 20px 16px;text-align:center;flex:1;display:flex;flex-direction:column;align-items:center}
.dt-sender{display:flex;align-items:center;gap:7px;font-size:15px;font-weight:600;color:#1f1916}
.dt-sender i{width:22px;height:22px;border-radius:4px;background:#fbd291;color:#9f3721;display:grid;place-items:center;font-size:12px;font-style:normal;font-weight:700}
.dt-wish{font-size:12.5px;color:#8c847c;margin:6px 0 22px}
.dt-amt{font-size:48px;font-weight:700;color:#cf9d57;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1}
.dt-amt small{font-size:15px;font-weight:600;margin-left:4px}
.dt-link{margin-top:10px;font-size:12.5px;color:#cf9d57;font-weight:500}
.dt-divider{width:100%;height:8px;background:#f4f4f4;margin:28px 0 14px}
.dt-row{width:100%;display:flex;align-items:center;justify-content:space-between;padding:4px 4px;font-size:13px}
.dt-row-l{display:flex;align-items:center;gap:10px;text-align:left}
.dt-row-l .av2{width:36px;height:36px;border-radius:6px;background:#3a7bd5;color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px}
.dt-row-l .meta{font-size:11px;color:#999;margin-top:2px}
.dt-row-r{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
.dt-best{font-size:11px;color:#d69a3f;font-weight:600;margin-top:2px}
.dt-replay{margin-top:auto;width:100%;height:40px;border-radius:10px;background:var(--red-soft);color:var(--red);font-size:13px;font-weight:600}
.dt-replay:hover{background:#fae0dc}

/* Confetti Burst inside Phone */
.confetti{position:absolute;inset:0;pointer-events:none;z-index:12;overflow:hidden}
.cf{position:absolute;width:7px;height:7px;border-radius:2px;opacity:0}
@keyframes cfPop{
  0%{transform:translate(0,0) rotate(0deg) scale(.4);opacity:1}
  100%{transform:translate(var(--tx),var(--ty)) rotate(var(--rot)) scale(1);opacity:0}
}

/* Bottom Sim Controls */
.sim-bar{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sim-pill{height:32px;padding:0 13px;border-radius:99px;background:rgba(255,255,255,.14);color:#fff;font-size:12px;font-weight:600;transition:.15s}
.sim-pill:hover{background:rgba(255,255,255,.24)}
.sim-pill.on{background:#ffe1ab;color:#5c2810}

/* Subtle Toast */
.toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(14px);opacity:0;z-index:200;background:rgba(26,22,20,.92);color:#fff;padding:9px 16px;border-radius:99px;font-size:12.5px;font-weight:500;pointer-events:none;transition:.2s;white-space:nowrap}
.toast.show{opacity:1;transform:translateX(-50%) translateY(0)}

/* Guide & Sponsor Modals + Clean Minimalist Footer */
.guide-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:18px;background:var(--soft);padding:4px;border-radius:12px}
.guide-tabs button{min-height:38px;padding:8px 14px;border-radius:9px;background:transparent;font-size:13px;font-weight:600;color:var(--muted);line-height:1.35;transition:.15s}
.guide-tabs button.active{background:var(--ink);color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.12)}
.guide-pane{display:none}.guide-pane.on{display:block}
.prompt-box{border:1px solid var(--line);border-radius:14px;padding:16px 18px;background:#faf8f4;margin-bottom:16px}
.prompt-box:last-child{margin-bottom:0}
.prompt-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.prompt-hd strong{font-size:13.5px;line-height:1.4}
.prompt-pre{margin:0;white-space:pre-wrap;word-break:break-word;font-size:12.5px;line-height:1.78;color:#332b26;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px 16px}
.qr-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media(max-width:520px){.qr-grid{grid-template-columns:1fr}}
.qr-card{border:1px solid var(--line);border-radius:14px;padding:14px;text-align:center;background:#faf8f4}
.qr-card img{width:100%;max-width:260px;height:auto;border-radius:12px;display:block;margin:0 auto 12px;box-shadow:0 4px 16px rgba(0,0,0,.09)}
.qr-card h4{margin:0 0 4px;font-size:15px}
.qr-card p{margin:0;font-size:12px;color:var(--muted)}
.addr-row{display:flex;align-items:center;gap:6px;margin-top:10px;background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 10px}
.addr-row code{flex:1;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}

.site-foot{max-width:1440px;margin:0 auto;padding:32px 20px 68px;border-top:1px solid var(--line);display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center}
.foot-links{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 20px;font-size:13.5px;color:var(--muted)}
.foot-links a{color:var(--ink);font-weight:600;text-decoration:none}
.foot-links a:hover{color:var(--red);text-decoration:underline}
.foot-qrs{display:flex;gap:22px;flex-wrap:wrap;justify-content:center;width:100%}
.foot-qr{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:18px 18px 16px;width:300px;max-width:92vw;display:flex;flex-direction:column;align-items:center;gap:10px;box-shadow:0 6px 20px rgba(48,30,18,.05)}
.foot-qr img{width:260px;max-width:100%;height:auto;display:block;border-radius:12px}
.foot-qr span{font-size:15px;font-weight:700;color:var(--ink)}
.foot-qr small{font-size:12px;color:var(--muted)}
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-in">
    <div class="row-main">
      <div class="brand">
        <h1>微信红包封面画廊</h1>
        <span class="stat" id="cnt">100 款 · 200 套</span>
      </div>
      <div class="controls">
        <input class="search" id="q" placeholder="搜索风格或关键词...">
        <div class="seg" id="view-seg">
          <button type="button" class="active" data-v="both">双栏</button>
          <button type="button" data-v="fp">完整权限</button>
          <button type="button" data-v="si">普通用户</button>
        </div>
        <button type="button" class="btn-ghost" id="btn-rules">权限说明</button>
        <button type="button" class="btn-ghost" id="btn-guide">使用 Skill</button>
        <button type="button" class="btn-ghost btn-sponsor" id="btn-sponsor">☕ 赞赏</button>
        <a class="btn-ghost btn-gh" href="${GITHUB_URL}" target="_blank" rel="noopener" title="访问 GitHub 仓库">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
        </a>
      </div>
    </div>
    <nav class="tabs" id="cat-tabs">
      <button type="button" class="tab active" data-c="all">全部<em>100</em></button>
      <button type="button" class="tab v9-tab" data-c="v9">无框破边<em>12</em></button>
      <button type="button" class="tab" data-c="popmart">潮玩<em>${counts.popmart}</em></button>
      <button type="button" class="tab" data-c="kinetic">机关<em>${counts.kinetic}</em></button>
      <button type="button" class="tab" data-c="fantasy">奇观<em>${counts.fantasy}</em></button>
      <button type="button" class="tab" data-c="food">美食<em>${counts.food}</em></button>
      <button type="button" class="tab" data-c="fun">整活<em>${counts.fun}</em></button>
      <button type="button" class="tab" data-c="daily">萌宠<em>${counts.daily}</em></button>
      <button type="button" class="tab" data-c="heritage">国风高定<em>${counts.heritage}</em></button>
    </nav>
  </div>
</header>

<main class="grid" id="grid">${cardsHtml.join('\n')}</main>

<footer class="site-foot">
  <div class="foot-links">
    <span>开源仓库：<a href="${GITHUB_URL}" target="_blank" rel="noopener">mnbvcxzz1375/wechat-hongbao</a></span>
    <span>基于 <a href="${UPSTREAM_URL}" target="_blank" rel="noopener">Return7-T/wechat-hongbao</a>（MIT）深度二次开发</span>
    <a href="dist/wechat-hongbao.zip" download>下载 Skill 安装包</a>
  </div>
  <div class="foot-qrs">
    <div class="foot-qr">
      <img src="${wxQrUri}" alt="微信支付赞赏码">
      <span>微信赞赏</span>
      <small>如果作品帮到你，欢迎请喝咖啡</small>
    </div>
    <div class="foot-qr">
      <img src="${usdtQrUri}" alt="USDT TRC20 收款码">
      <span>USDT (TRON / TRC20)</span>
      <div class="addr-row" style="width:100%;margin-top:0">
        <code>${USDT_ADDR}</code>
        <button type="button" class="act" data-copy-text="${USDT_ADDR}">复制</button>
      </div>
    </div>
  </div>
</footer>

<!-- Modal 4: How to Use Skill with Agents OR Directly in Doubao / Qwen / ChatGPT -->
<div class="modal" id="m-guide" aria-hidden="true">
  <div class="sheet" style="width:min(660px,96vw)">
    <div class="sheet-hd">
      <h2>使用指南 · Skill 与对话出图</h2>
      <button type="button" class="xbtn" data-close="m-guide">✕</button>
    </div>
    <div class="sheet-bd" style="padding:20px 24px 24px">
      <div class="guide-tabs" id="guide-tabs">
        <button type="button" class="active" data-gp="agent">AI Agent 安装 Skill</button>
        <button type="button" data-gp="chat">豆包 / 千问 / GPT 出图</button>
      </div>

      <div class="guide-pane on" id="gp-agent">
        <div class="prompt-box">
          <div class="prompt-hd">
            <strong>1. 安装 Skill（支持 Antigravity / Codex / Claude Code / Cursor）</strong>
            <a class="act" href="dist/wechat-hongbao.zip" download style="text-decoration:none;display:inline-flex;align-items:center">下载 Skill ZIP</a>
          </div>
          <pre class="prompt-pre">git clone ${GITHUB_URL}.git
# 复制到对应 Agent 的 skills 目录（任选其一）：
cp -r wechat-hongbao/skills/wechat-hongbao ~/.gemini/antigravity/skills/
# 或 ~/.codex/skills/  |  ~/.claude/skills/  |  ~/.cursor/skills/
cd ~/.gemini/antigravity/skills/wechat-hongbao &amp;&amp; npm ci</pre>
        </div>
        <div class="prompt-box">
          <div class="prompt-hd">
            <strong>2. 直接对话出图与自动打包（可拖入宠物 / 照片 / 动漫图）</strong>
            <button type="button" class="act" data-copy-el="p-agent-cmd">复制指令</button>
          </div>
          <pre class="prompt-pre" id="p-agent-cmd">用 wechat-hongbao 帮我设计一款【完整权限 / 普通用户】微信红包封面：
主题是【把我家橘猫做成扒在红包顶部的立体破边，背景是深夜灯笼街与鲷鱼烧小摊】。
不要保守方框和空白纯黑底，做四边不对称有机破边 + 丰富景深主题背景，自动校验并输出三件套与 5 层 PSD。</pre>
        </div>
      </div>

      <div class="guide-pane" id="gp-chat">
        <div class="prompt-box">
          <div class="prompt-hd">
            <strong>📱 普通用户单图万能模板（豆包 / 通义千问 / ChatGPT / 即梦直接粘贴）</strong>
            <button type="button" class="act" data-copy-el="p-chat-si">复制提示词</button>
          </div>
          <pre class="prompt-pre" id="p-chat-si">请生成一张 3:4 竖版高清微信红包封面图（无任何文字、无水印、无系统按钮）：
1. 主体位置：画面中下部（高度 42%–82%）绘制【在此填入你的主题或参考上传的照片，如：一只戴红色贝雷帽的毛绒胖橘猫抱着金元宝】，立体精致、光影统一，主体下方贴近画面 80% 高度与微信金色「开」钮形成互动。
2. 丰富主题背景（严禁空白纯黑底）：背景铺满与主题契合的景深微缩世界（如暖光灯笼夜市、飘落樱花、星光 bokeh），但画面中上部 18%–36% 区域保持柔和深暗色调，确保微信浅金色祝福语清晰可读。
3. 内沿 3D 拟破边：在画面顶部与左右内沿叠加不对称的 3D 装饰元素（如猫耳、卷曲长尾、飘带、花瓣）并投下自然立体阴影，告别死板方框。
4. 底部融红：画面最底部 14% 自然过渡为暖朱红色光晕，无缝衔接微信底部红袋。
出图后直接保存相册，在微信聊天页「＋ → 红包 → 红包封面 → 制作我的封面」上传即可免费自用！</pre>
        </div>

        <div class="prompt-box">
          <div class="prompt-hd">
            <strong>🔓 完整权限破边挂件万能模板（两张图搭配本仓库脚本一键切三件套 + PSD）</strong>
            <button type="button" class="act" data-copy-el="p-chat-fp">复制提示词</button>
          </div>
          <pre class="prompt-pre" id="p-chat-fp">请分两次为我生成微信异形红包双层素材（均严禁出现任何文字与水印）：
【图 1 · 满幅底图（3:4 竖版）】绘制无边框全出血的【主题】丰富景深场景，主角位于中下部 42%–82%，上方 16%–36% 压暗衬托祝福语，底部 16% 过渡为朱红色。
【图 2 · 四边不对称破边层（9:16 竖版）】纯平 #FFFFFF 纯白背景，画面中央（宽 20%–80%、高 22%–84%）必须保持大片完全空白纯白镂空（不要直线矩形内框！），仅在四周外沿绘制极度夸张、左右不对称的 3D 破框元素（顶部占宽 90% 不对称探出，左右两侧各自独立攀爬/垂落元素，底部用浪花/云朵/尾巴/礼盒代替对称木脚），边缘锐利无白底投影。
拿到两张图后，用本仓库运行 node scripts/pack_wild_v9.mjs 图1 图2 输出目录，即可自动输出微信合规三件套 + 5 层 PSD。</pre>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Modal 5: Sponsor / Tip QR Modal -->
<div class="modal" id="m-sponsor" aria-hidden="true">
  <div class="sheet" style="width:min(640px,96vw)">
    <div class="sheet-hd">
      <h2>赞赏支持 · 请作者喝杯咖啡 ☕</h2>
      <button type="button" class="xbtn" data-close="m-sponsor">✕</button>
    </div>
    <div class="sheet-bd">
      <div class="qr-grid">
        <div class="qr-card">
          <img src="${wxQrUri}" alt="微信支付赞赏码">
          <h4>微信支付</h4>
          <p>微信扫一扫赞赏支持（Andrew）</p>
        </div>
        <div class="qr-card">
          <img src="${usdtQrUri}" alt="USDT TRC20 收款码">
          <h4>USDT (TRON / TRC20)</h4>
          <p>仅支持接收 TRON 网络资产</p>
          <div class="addr-row">
            <code>${USDT_ADDR}</code>
            <button type="button" class="act" data-copy-text="${USDT_ADDR}">复制</button>
          </div>
        </div>
      </div>
      <div class="rule-note" style="text-align:center">本项目完全开源免费（MIT），感谢你给 <a href="${GITHUB_URL}" target="_blank" rel="noopener" style="color:var(--red);font-weight:600">GitHub 仓库</a> 点个 Star 或随心赞赏，支持继续更新更多高脑洞红包封面与 AI Skill！</div>
    </div>
  </div>
</div>

<!-- Modal 1: Official WeChat Platform Eligibility Comparison -->
<div class="modal" id="m-rules" aria-hidden="true">
  <div class="sheet">
    <div class="sheet-hd">
      <h2>微信红包封面 · 完整权限 vs 普通用户条件</h2>
      <button type="button" class="xbtn" data-close="m-rules">✕</button>
    </div>
    <div class="sheet-bd">
      <div class="rule-grid">
        <div class="rule-box fp">
          <h3><span class="tag fp">完整权限</span> 开放平台定制</h3>
          <ul>
            <li><strong>个人创作者</strong>（满足其一）：公众号粉丝 ≥ 100、视频号粉丝 ≥ 100，或视频号绑定表情开放平台且专辑下载 ≥ 200 次</li>
            <li><strong>企业 / 组织主体</strong>：已完成企业认证的公众号或视频号（无粉丝门槛）</li>
            <li><strong>可上传三件套 + 分层证明</strong>：<code>upload/</code>（<code>封面图.jpg</code> + <code>封面挂件.png</code> + <code>气泡挂件.png</code>）+ 自动附带 <code>proof/分层源文件.psd</code>（5 层真 PSD 供 PS 编辑与提审证明）+ <code>optional/bubble-background.jpg</code></li>
            <li><strong>平台规则</strong>：登录 <code>cover.weixin.qq.com</code> 提审，1 元/个（自用买 1 个即可），可批量发放，领用有效期 3 个自然月</li>
          </ul>
        </div>
        <div class="rule-box si">
          <h3><span class="tag si">普通用户</span> 不达上述条件</h3>
          <ul>
            <li><strong>适用对象</strong>：未满足上述粉丝数 / 企业认证门槛的普通个人微信号</li>
            <li><strong>使用入口</strong>：微信聊天页 <code>＋ → 红包 → 红包封面 → 制作我的封面</code></li>
            <li><strong>素材限制</strong>：仅支持从相册上传<strong>单张封面图</strong>，<strong>不支持</strong>封面挂件与气泡挂件</li>
            <li><strong>平台规则</strong>：0 粉丝、0 认证、0 元免费自用（仅限自己发红包展示），有效期 3 个自然月</li>
          </ul>
        </div>
      </div>
      <div class="rule-note">提示：点击画廊中任意一款红包或「预览」按钮，即可在手机模拟器内直接体验从<strong>聊天气泡收包 → 点开变大展示 → 点击「开」字旋转拆开 → 展开金额页</strong>的完整微信动效，并可一键切换对比两种权限。</div>
    </div>
  </div>
</div>

<!-- Modal 2: Authentic WeChat Interactive Lifecycle Phone Simulator -->
<div class="modal" id="m-sim" aria-hidden="true">
  <div class="sim-shell">
    <div class="sim-top">
      <div class="seg" id="sim-mode-seg">
        <button type="button" data-m="fp">完整权限 · 三件套</button>
        <button type="button" data-m="si">普通用户 · 单图</button>
      </div>
      <button type="button" class="sim-close" data-close="m-sim">✕</button>
    </div>

    <div class="phone s-chat" id="sim-phone">
      <div class="ph-status"><span>15:08</span><span>5G · 100%</span></div>
      <div class="ph-nav"><span class="back">‹</span><span id="sim-title">小满</span><span style="opacity:.6">···</span></div>

      <!-- Stage 1: WeChat Chat Window -->
      <div class="ph-chat">
        <div class="msg-row">
          <div class="avatar">福</div>
          <div class="txt-bubble">送你一个专属定制红包，点开看看效果 ✨</div>
        </div>
        <div class="msg-row">
          <div class="avatar">福</div>
          <div class="hb-msg-wrap" id="sim-bubble" title="点击红包打开">
            <div class="chat">
              <div class="msg"><img class="strip" id="sim-chat-strip" alt=""></div>
              <img class="extra" id="sim-chat-extra" alt="">
              <div class="cx"></div>
              <div class="ct" id="sim-chat-wish">恭喜发财，大吉大利</div>
              <div class="cs">已领取</div>
              <div class="foot"><span>微信红包</span><span>小满</span></div>
            </div>
          </div>
        </div>
        <div class="tap-cue" id="sim-cue"><i class="tap-dot"></i>点击上方红包气泡，体验弹出与拆开动效</div>
      </div>

      <div class="ph-input"><div class="ico">)))</div><div class="bar"></div><div class="ico">☺</div><div class="ico">＋</div></div>

      <!-- Stage 4: Opened Detail Screen (Revealed smoothly behind split flaps) -->
      <div class="wx-detail" id="sim-detail">
        <div class="dt-hero">
          <img id="sim-dt-img" alt="">
          <div class="dt-top">
            <button type="button" style="color:#ffedc9;font-size:16px" id="dt-back">‹ 返回聊天</button>
            <span>红包记录</span>
          </div>
        </div>
        <div class="dt-body">
          <div class="dt-sender"><i>福</i>小满的红包</div>
          <div class="dt-wish" id="sim-dt-wish">恭喜发财，大吉大利</div>
          <div class="dt-amt"><span id="sim-amt">88.88</span><small>元</small></div>
          <div class="dt-link">已存入零钱，可直接消费 ›</div>
          <div class="dt-divider"></div>
          <div class="dt-row">
            <div class="dt-row-l">
              <div class="av2">我</div>
              <div><div>我</div><div class="meta">刚刚</div></div>
            </div>
            <div class="dt-row-r">
              <div id="sim-row-amt">88.88元</div>
              <div class="dt-best">手气最佳</div>
            </div>
          </div>
          <button type="button" class="dt-replay" id="sim-replay">再拆一次（回到聊天气泡）</button>
        </div>
      </div>

      <!-- Stage 2 & 3: Pop-up Packet + Spinning Coin + Split Flaps -->
      <div class="wx-overlay" id="sim-overlay">
        <div class="wx-pkt-box">
          <div class="wx-rp" id="sim-rp">
            <div class="wx-flap-bot"><div class="taken">查看领取详情 〉</div></div>
            <div class="wx-flap-top">
              <div class="pocket-top"><img class="picture" id="sim-pkt-img" alt=""></div>
              <img class="addon" id="sim-pkt-addon" alt="">
              <div class="sender"><i>福</i>小满的红包</div>
              <div class="wishes" id="sim-pkt-wish">恭喜发财，大吉大利</div>
              <div class="expired">该红包已超过24小时。如已领取，可在红包记录中查看</div>
            </div>
            <div class="wx-coin-wrap" id="sim-coin-btn" title="点击「开」拆红包">
              <div class="wx-coin">开</div>
            </div>
          </div>
        </div>
        <button type="button" class="wx-dismiss" id="sim-dismiss" title="收起红包">✕</button>
      </div>

      <div class="confetti" id="sim-confetti"></div>
    </div>

    <div class="sim-bar">
      <button type="button" class="sim-pill" id="sim-auto">▶ 自动演示</button>
      <button type="button" class="sim-pill" id="sim-reset">回到气泡</button>
      <button type="button" class="sim-pill" id="sim-long">24h 过期</button>
      <button type="button" class="sim-pill" id="sim-dl-now">↓ 导出</button>
    </div>
  </div>
</div>

<!-- Modal 3: 100%-Working Export / Download Sheet (Live JS ZIP + Local High-Res Path + Per-Asset Save) -->
<div class="modal" id="m-dl" aria-hidden="true">
  <div class="sheet">
    <div class="sheet-hd">
      <h2 id="dl-title">导出素材包</h2>
      <button type="button" class="xbtn" data-close="m-dl">✕</button>
    </div>
    <div class="sheet-bd">
      <div class="dl-actions">
        <button type="button" class="btn-primary btn-red" id="dl-zip-js">↓ 立即打包下载 ZIP</button>
        <button type="button" class="btn-soft" id="dl-psd-js" style="display:none">↓ 单独下载 5 层 PSD</button>
        <a class="btn-soft" id="dl-zip-disk" download>本地浏览器直下高清正式 ZIP</a>
      </div>
      <div class="path-bar">
        <code id="dl-path"></code>
        <button type="button" class="act" id="dl-copy">复制路径</button>
      </div>
      <div class="asset-grid" id="dl-assets"></div>
      <div class="rule-note" id="dl-tip"></div>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const META = ${safeMetaJson};
const WS_ROOT = ${safeWorkspace};

/* ---------- Toast & Clipboard ---------- */
const toastEl = document.getElementById('toast');
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
function copyText(text, okMsg = '已复制到剪贴板') {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
  } else { fallbackCopy(text, okMsg); }
}
function fallbackCopy(text, okMsg = '已复制到剪贴板') {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); showToast(okMsg); }
  catch { showToast('请手动选中复制'); }
  ta.remove();
}

/* ---------- Pure-JS Zero-Dependency CRC32 + Uncompressed ZIP Builder ---------- */
const CRC_TBL = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TBL[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dataUriToBytes(uri) {
  const b64 = uri.split(',')[1] || '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function buildZipBlob(files) {
  const enc = new TextEncoder();
  const locals = [], centrals = [];
  let offset = 0;
  for (const f of files) {
    const nameB = enc.encode(f.name);
    const data = f.bytes;
    const crc = crc32(data);
    const lh = new Uint8Array(30 + nameB.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true);      // STORE
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameB.length, true);
    lh.set(nameB, 30);
    locals.push(lh, data);

    const ch = new Uint8Array(46 + nameB.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameB.length, true);
    cv.setUint32(42, offset, true);
    ch.set(nameB, 46);
    centrals.push(ch);
    offset += lh.length + data.length;
  }
  const cdSize = centrals.reduce((s, a) => s + a.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...locals, ...centrals, eocd], { type: 'application/zip' });
}
function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- Fetch Asset URIs directly from DOM Card ---------- */
function getItemAssets(idx) {
  const card = document.querySelector(\`.card[data-idx="\${idx}"]\`);
  const m = META[idx];
  return {
    meta: m,
    fpCover: card.querySelector('.js-fp-cover')?.src || '',
    fpPendant: card.querySelector('.js-fp-pendant')?.src || '',
    fpBubble: card.querySelector('.js-fp-bubble')?.src || '',
    siCover: card.querySelector('.js-si-cover')?.src || ''
  };
}

/* ---------- Filtering & View Switch ---------- */
let curCat = 'all', curQ = '';
const cards = [...document.querySelectorAll('.card')];
const cntEl = document.getElementById('cnt');
function applyFilter() {
  let n = 0;
  for (const c of cards) {
    const catOk = curCat === 'all' || (curCat === 'v9' ? c.dataset.v9 === '1' : c.dataset.cat === curCat);
    const qOk = !curQ || c.dataset.q.includes(curQ);
    const show = catOk && qOk;
    c.classList.toggle('hidden', !show);
    if (show) n++;
  }
  cntEl.textContent = \`\${n} 款 · \${n * 2} 套\`;
}
document.getElementById('cat-tabs').addEventListener('click', e => {
  const b = e.target.closest('.tab'); if (!b) return;
  document.querySelectorAll('#cat-tabs .tab').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); curCat = b.dataset.c; applyFilter();
});
document.getElementById('q').addEventListener('input', e => { curQ = e.target.value.trim().toLowerCase(); applyFilter(); });
document.getElementById('view-seg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('#view-seg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  document.body.classList.remove('view-fp', 'view-si');
  if (b.dataset.v === 'fp') document.body.classList.add('view-fp');
  if (b.dataset.v === 'si') document.body.classList.add('view-si');
});

/* ---------- Modal Helpers ---------- */
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'm-sim') clearSimTimers();
}
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(m => closeModal(m.id)); });
document.getElementById('btn-rules').addEventListener('click', () => openModal('m-rules'));
document.getElementById('btn-guide').addEventListener('click', () => openModal('m-guide'));
document.getElementById('btn-sponsor').addEventListener('click', () => openModal('m-sponsor'));
document.getElementById('guide-tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('#guide-tabs button').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  document.querySelectorAll('.guide-pane').forEach(p => p.classList.toggle('on', p.id === 'gp-' + b.dataset.gp));
});
document.addEventListener('click', e => {
  const cEl = e.target.closest('[data-copy-el]');
  if (cEl) { const t = document.getElementById(cEl.dataset.copyEl)?.textContent || ''; copyText(t, '已复制提示词，可直接粘贴使用'); return; }
  const cTxt = e.target.closest('[data-copy-text]');
  if (cTxt) { copyText(cTxt.dataset.copyText, '已复制收款地址'); }
});

/* ---------- Authentic WeChat Lifecycle Simulator ---------- */
const simPhone = document.getElementById('sim-phone');
const simRp = document.getElementById('sim-rp');
const simBubble = document.getElementById('sim-bubble');
const simConfetti = document.getElementById('sim-confetti');
const simAmtEl = document.getElementById('sim-amt');
const simRowAmt = document.getElementById('sim-row-amt');
const LUCKY_AMOUNTS = [66.66, 88.88, 128.88, 168.00, 188.88, 200.00];
let simIdx = 0, simMode = 'fp', simTimers = [], simBusy = false;

function clearSimTimers() {
  simTimers.forEach(t => clearTimeout(t));
  simTimers = [];
  simBusy = false;
}
function setStage(stage) {
  simPhone.classList.remove('s-chat', 's-packet', 's-opening', 's-splitting', 's-opened');
  simPhone.classList.add('s-' + stage);
}
function renderSimAssets() {
  const a = getItemAssets(simIdx);
  const isFp = simMode === 'fp';
  document.getElementById('sim-title').textContent = a.meta.title;
  document.querySelectorAll('#sim-mode-seg button').forEach(b => b.classList.toggle('active', b.dataset.m === simMode));

  const coverSrc = isFp ? a.fpCover : a.siCover;
  const strip = document.getElementById('sim-chat-strip');
  strip.src = coverSrc;
  strip.style.objectPosition = \`50% \${isFp ? 42 : a.meta.siBubbleY}%\`;

  const extra = document.getElementById('sim-chat-extra');
  if (isFp && a.fpBubble) { extra.src = a.fpBubble; extra.style.display = 'block'; }
  else { extra.removeAttribute('src'); extra.style.display = 'none'; }

  document.getElementById('sim-pkt-img').src = coverSrc;
  const addon = document.getElementById('sim-pkt-addon');
  if (isFp && a.fpPendant) { addon.src = a.fpPendant; addon.style.display = 'block'; }
  else { addon.removeAttribute('src'); addon.style.display = 'none'; }

  document.getElementById('sim-dt-img').src = coverSrc;
  document.getElementById('sim-chat-wish').textContent = a.meta.wishes;
  document.getElementById('sim-pkt-wish').textContent = a.meta.wishes;
  document.getElementById('sim-dt-wish').textContent = a.meta.wishes;
}
function fireConfetti() {
  simConfetti.innerHTML = '';
  const colors = ['#ffd873', '#ff6352', '#ff9ecd', '#7cf0ff', '#fff0b8'];
  for (let i = 0; i < 26; i++) {
    const d = document.createElement('span');
    d.className = 'cf';
    const ang = (Math.PI * 2 * i / 26) + (Math.random() - .5) * .3;
    const dist = 70 + Math.random() * 110;
    d.style.left = '50%'; d.style.top = '38%';
    d.style.background = colors[i % colors.length];
    d.style.setProperty('--tx', (Math.cos(ang) * dist).toFixed(1) + 'px');
    d.style.setProperty('--ty', (Math.sin(ang) * dist - 20).toFixed(1) + 'px');
    d.style.setProperty('--rot', ((Math.random() - .5) * 540).toFixed(0) + 'deg');
    d.style.animation = \`cfPop \${(0.65 + Math.random() * 0.35).toFixed(2)}s cubic-bezier(.15,.85,.35,1) forwards\`;
    simConfetti.appendChild(d);
  }
}
function animateAmount(target) {
  const start = performance.now();
  const dur = 520;
  function tick(now) {
    const p = Math.min(1, (now - start) / dur);
    const val = (target * (1 - Math.pow(1 - p, 3))).toFixed(2);
    simAmtEl.textContent = val;
    if (p < 1) requestAnimationFrame(tick);
    else { simAmtEl.textContent = target.toFixed(2); simRowAmt.textContent = target.toFixed(2) + '元'; }
  }
  requestAnimationFrame(tick);
}

function openSimulator(idx, mode) {
  clearSimTimers();
  simIdx = idx; simMode = mode;
  simRp.classList.remove('long');
  document.getElementById('sim-long').classList.remove('on');
  simBubble.classList.remove('claimed');
  renderSimAssets();
  setStage('chat');
  openModal('m-sim');
}
function triggerOpenPacket() {
  if (simBusy) return;
  simRp.classList.remove('long');
  document.getElementById('sim-long').classList.remove('on');
  setStage('packet');
}
function triggerSpinAndSplit() {
  if (simBusy || !simPhone.classList.contains('s-packet')) return;
  simBusy = true;
  setStage('opening');
  const amt = LUCKY_AMOUNTS[Math.floor(Math.random() * LUCKY_AMOUNTS.length)];
  simTimers.push(setTimeout(() => {
    setStage('splitting');
    simBubble.classList.add('claimed');
    fireConfetti();
    animateAmount(amt);
  }, 700));
  simTimers.push(setTimeout(() => {
    setStage('opened');
    simBusy = false;
  }, 1180));
}
function runAutoDemo() {
  clearSimTimers();
  simBubble.classList.remove('claimed');
  simRp.classList.remove('long');
  document.getElementById('sim-long').classList.remove('on');
  setStage('chat');
  simTimers.push(setTimeout(() => setStage('packet'), 750));
  simTimers.push(setTimeout(() => triggerSpinAndSplit(), 2150));
}

simBubble.addEventListener('click', triggerOpenPacket);
document.getElementById('sim-coin-btn').addEventListener('click', triggerSpinAndSplit);
document.getElementById('sim-dismiss').addEventListener('click', () => { clearSimTimers(); setStage('chat'); });
document.getElementById('dt-back').addEventListener('click', () => { clearSimTimers(); setStage('chat'); });
document.getElementById('sim-replay').addEventListener('click', () => { clearSimTimers(); simBubble.classList.remove('claimed'); setStage('chat'); });
document.getElementById('sim-reset').addEventListener('click', () => { clearSimTimers(); simBubble.classList.remove('claimed'); setStage('chat'); });
document.getElementById('sim-auto').addEventListener('click', runAutoDemo);
document.getElementById('sim-long').addEventListener('click', e => {
  clearSimTimers();
  setStage('packet');
  const on = simRp.classList.toggle('long');
  e.currentTarget.classList.toggle('on', on);
});
document.getElementById('sim-mode-seg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.dataset.m === simMode) return;
  simMode = b.dataset.m;
  renderSimAssets();
});
document.getElementById('sim-dl-now').addEventListener('click', () => openDownload(simIdx, simMode));

/* ---------- Pure-JS Browser Adobe PSD v1 Multi-Layer Builder (5 Editable Layers, PackBits RLE, UTF-16BE Names) ---------- */
function packBitsRow(row) {
  const n = row.length, out = [];
  let i = 0;
  while (i < n) {
    let run = 1;
    while (i + run < n && run < 128 && row[i + run] === row[i]) run++;
    if (run >= 3) { out.push((257 - run) & 0xff, row[i]); i += run; }
    else {
      const st = i; let lit = 0;
      while (i < n && lit < 128) {
        if (i + 2 < n && row[i] === row[i + 1] && row[i] === row[i + 2]) break;
        i++; lit++;
      }
      out.push((lit - 1) & 0xff);
      for (let k = st; k < st + lit; k++) out.push(row[k]);
    }
  }
  return Uint8Array.from(out);
}
function encChanRLE(plane, w, h) {
  const rc = new Uint16Array(h), rows = []; let tot = 0;
  for (let y = 0; y < h; y++) {
    const e = packBitsRow(plane.subarray(y * w, (y + 1) * w));
    rc[y] = e.length; rows.push(e); tot += e.length;
  }
  const b = new Uint8Array(2 + h * 2 + tot), dv = new DataView(b.buffer);
  dv.setUint16(0, 1, false);
  for (let y = 0; y < h; y++) dv.setUint16(2 + y * 2, rc[y], false);
  let off = 2 + h * 2;
  for (const r of rows) { b.set(r, off); off += r.length; }
  return b;
}
function asciiB(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0x7f; return b; }
function concatB(arr) { const t = arr.reduce((s, a) => s + a.length, 0), o = new Uint8Array(t); let p = 0; for (const a of arr) { o.set(a, p); p += a.length; } return o; }
function buildLuni(name) {
  const chars = [...name], raw = 4 + chars.length * 2, pad = (raw + 3) & ~3;
  const o = new Uint8Array(12 + pad), dv = new DataView(o.buffer);
  o.set(asciiB('8BIMluni'), 0); dv.setUint32(8, pad, false); dv.setUint32(12, chars.length, false);
  chars.forEach((c, idx) => dv.setUint16(16 + idx * 2, c.charCodeAt(0), false));
  return o;
}
function loadImg(uri) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = uri; });
}
function rasterizeToRgba(im, w, h, drawFn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (drawFn) drawFn(ctx, im, w, h);
  else ctx.drawImage(im, 0, 0, w, h);
  return new Uint8Array(ctx.getImageData(0, 0, w, h).data.buffer);
}
async function makeBubbleBgBytes(coverUri) {
  const im = await loadImg(coverUri);
  const c = document.createElement('canvas'); c.width = 720; c.height = 264;
  const ctx = c.getContext('2d');
  const cropH = Math.round(im.width * (264 / 720));
  const sy = Math.max(0, Math.round((im.height - cropH) * 0.42));
  ctx.drawImage(im, 0, sy, im.width, cropH, 0, 0, 720, 264);
  return {
    jpgBytes: dataUriToBytes(c.toDataURL('image/jpeg', 0.9)),
    rgba: new Uint8Array(ctx.getImageData(0, 0, 720, 264).data.buffer)
  };
}
async function buildClientPsd(coverUri, pendantUri, bubbleUri) {
  const W = 1053, H = 1746;
  const [imCover, imPend, imBub, bgObj] = await Promise.all([
    loadImg(coverUri),
    pendantUri ? loadImg(pendantUri) : Promise.resolve(null),
    bubbleUri ? loadImg(bubbleUri) : Promise.resolve(null),
    makeBubbleBgBytes(coverUri)
  ]);
  const pocketRgba = rasterizeToRgba(null, 957, 1584, (ctx) => {
    ctx.fillStyle = '#f45644';
    ctx.beginPath(); ctx.roundRect(0, 0, 957, 1584, 32); ctx.fill();
  });
  const coverRgba = rasterizeToRgba(imCover, 957, 1278);
  const layers = [
    { name: '01_红包底袋参考', ascii: '01_RedPocket_Ref', left: 48, top: 114, w: 957, h: 1584, rgba: pocketRgba, vis: true },
    { name: '02_封面图_957x1278', ascii: '02_Cover_957x1278', left: 48, top: 114, w: 957, h: 1278, rgba: coverRgba, vis: true }
  ];
  if (imPend) layers.push({ name: '03_封面挂件_1053x1746', ascii: '03_Pendant_1053x1746', left: 0, top: 0, w: W, h: H, rgba: rasterizeToRgba(imPend, W, H), vis: true });
  layers.push({ name: '04_气泡底图_720x264', ascii: '04_BubbleBg_720x264', left: 166, top: 1410, w: 720, h: 264, rgba: bgObj.rgba, vis: false });
  if (imBub) layers.push({ name: '05_气泡挂件_480x384', ascii: '05_Bubble_480x384', left: 286, top: 1330, w: 480, h: 384, rgba: rasterizeToRgba(imBub, 480, 384), vis: false });

  // Build composite RGB preview
  const compRgba = rasterizeToRgba(null, W, H, (ctx) => {
    ctx.fillStyle = '#f8f5f0'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.roundRect(48, 114, 957, 1584, 32); ctx.clip();
    ctx.fillStyle = '#f45644'; ctx.fillRect(48, 114, 957, 1584);
    ctx.beginPath(); ctx.ellipse(48 + 478.5, 114, 1119.69, 1278, 0, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(imCover, 48, 114, 957, 1278);
    ctx.restore();
    if (imPend) ctx.drawImage(imPend, 0, 0, W, H);
  });

  const header = new Uint8Array(26), hdv = new DataView(header.buffer);
  header.set(asciiB('8BPS'), 0); hdv.setUint16(4, 1, false); hdv.setUint16(12, 3, false);
  hdv.setUint32(14, H, false); hdv.setUint32(18, W, false); hdv.setUint16(22, 8, false); hdv.setUint16(24, 3, false);
  const recs = [], chans = [];
  for (const l of layers) {
    const px = l.w * l.h, r = new Uint8Array(px), g = new Uint8Array(px), b = new Uint8Array(px), a = new Uint8Array(px);
    for (let i = 0; i < px; i++) { const o = i * 4; r[i] = l.rgba[o]; g[i] = l.rgba[o + 1]; b[i] = l.rgba[o + 2]; a[i] = l.rgba[o + 3]; }
    const chs = [[-1, encChanRLE(a, l.w, l.h)], [0, encChanRLE(r, l.w, l.h)], [1, encChanRLE(g, l.w, l.h)], [2, encChanRLE(b, l.w, l.h)]];
    const pLen = (1 + l.ascii.length + 3) & ~3, pascal = new Uint8Array(pLen);
    pascal[0] = l.ascii.length; pascal.set(asciiB(l.ascii), 1);
    const luni = buildLuni(l.name), xLen = 8 + pLen + luni.length;
    const rec = new Uint8Array(58 + xLen), rdv = new DataView(rec.buffer);
    rdv.setInt32(0, l.top, false); rdv.setInt32(4, l.left, false); rdv.setInt32(8, l.top + l.h, false); rdv.setInt32(12, l.left + l.w, false);
    rdv.setUint16(16, 4, false);
    let off = 18;
    for (const [cid, cbuf] of chs) { rdv.setInt16(off, cid, false); rdv.setUint32(off + 2, cbuf.length, false); off += 6; chans.push(cbuf); }
    rec.set(asciiB('8BIMnorm'), off); off += 8;
    rec[off++] = 255; rec[off++] = 0; rec[off++] = l.vis ? 0 : 2; rec[off++] = 0;
    rdv.setUint32(off, xLen, false); off += 12;
    rec.set(pascal, off); off += pLen; rec.set(luni, off);
    recs.push(rec);
  }
  const cBuf = new Uint8Array(2); new DataView(cBuf.buffer).setInt16(0, layers.length, false);
  let li = concatB([cBuf, ...recs, ...chans]); if (li.length % 2) li = concatB([li, new Uint8Array(1)]);
  const liLen = new Uint8Array(4); new DataView(liLen.buffer).setUint32(0, li.length, false);
  const lmi = concatB([liLen, li, new Uint8Array(4)]);
  const lmiLen = new Uint8Array(4); new DataView(lmiLen.buffer).setUint32(0, lmi.length, false);
  const px = W * H, pr = new Uint8Array(px), pg = new Uint8Array(px), pb = new Uint8Array(px);
  for (let i = 0; i < px; i++) { pr[i] = compRgba[i * 4]; pg[i] = compRgba[i * 4 + 1]; pb[i] = compRgba[i * 4 + 2]; }
  const cRows = [], cCnt = new Uint16Array(H * 3); let ci = 0;
  for (const pl of [pr, pg, pb]) for (let y = 0; y < H; y++) { const e = packBitsRow(pl.subarray(y * W, (y + 1) * W)); cCnt[ci++] = e.length; cRows.push(e); }
  const cHd = new Uint8Array(2 + cCnt.length * 2), cdv = new DataView(cHd.buffer);
  cdv.setUint16(0, 1, false); for (let i = 0; i < cCnt.length; i++) cdv.setUint16(2 + i * 2, cCnt[i], false);
  return {
    psdBytes: concatB([header, new Uint8Array(4), new Uint8Array(4), lmiLen, lmi, cHd, ...cRows]),
    bubbleBgBytes: bgObj.jpgBytes
  };
}

/* ---------- 100%-Working Export / Download Modal (Online Full-Res Fetch + Offline Fallback) ---------- */
let dlState = null;
const IS_ONLINE = location.protocol === 'http:' || location.protocol === 'https:';
function fmtSize(kbVal) { return kbVal >= 1024 ? (kbVal / 1024).toFixed(1) + ' MB' : kbVal + ' KB'; }

async function fetchFullResBytes(dir, fileName, fallbackUri) {
  if (IS_ONLINE) {
    try {
      const r = await fetch(\`assets/uploads/\${dir}/\${encodeURIComponent(fileName)}\`);
      if (r.ok) return { bytes: new Uint8Array(await r.arrayBuffer()), fullRes: true };
    } catch {}
  }
  return { bytes: dataUriToBytes(fallbackUri), fullRes: false };
}

async function fetchOptionalReport(dir) {
  if (!IS_ONLINE) return null;
  try {
    const r = await fetch(\`assets/uploads/\${dir}/report.json\`);
    if (r.ok) return new Uint8Array(await r.arrayBuffer());
  } catch {}
  return null;
}

function bytesToBlobUrl(bytes, mime) {
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

function openDownload(idx, mode) {
  const a = getItemAssets(idx);
  const isFp = mode === 'fp';
  const dir = isFp ? a.meta.fp : a.meta.si;
  const label = isFp ? '完整权限全套包' : '普通用户单图';
  const zipKB = isFp ? a.meta.fpZipKB : a.meta.siZipKB;
  const relZip = \`series/\${dir}/hongbao.zip\`;
  const absZip = \`\${WS_ROOT}/series/\${dir}/hongbao.zip\`;

  const files = isFp
    ? [
        { path: 'upload/封面图.jpg', name: '封面图.jpg', mime: 'image/jpeg', spec: '957×1278 · 必传主图', uri: a.fpCover },
        ...(a.fpPendant ? [{ path: 'upload/封面挂件.png', name: '封面挂件.png', mime: 'image/png', spec: '1053×1746 · 破框层', uri: a.fpPendant }] : []),
        ...(a.fpBubble ? [{ path: 'upload/气泡挂件.png', name: '气泡挂件.png', mime: 'image/png', spec: '480×384 · 气泡层', uri: a.fpBubble }] : [])
      ]
    : [{ path: 'upload/封面图.jpg', name: '封面图.jpg', mime: 'image/jpeg', spec: '957×1278 · 单图', uri: a.siCover }];

  dlState = { isFp, dir, label, title: a.meta.title, files, a, absZip, zipName: \`\${a.meta.num}-\${dir}-\${label}.zip\` };

  document.getElementById('dl-title').textContent = \`#\${a.meta.num} \${a.meta.title} · \${label}\`;
  document.getElementById('dl-zip-js').textContent = isFp ? '↓ 下载全套高清 ZIP（三件套 + 5 层 PSD）' : '↓ 下载高清单图 ZIP';
  const psdBtn = document.getElementById('dl-psd-js');
  psdBtn.style.display = isFp ? 'inline-flex' : 'none';
  const diskLink = document.getElementById('dl-zip-disk');
  const pathBar = document.getElementById('dl-path').parentElement;
  if (IS_ONLINE) {
    diskLink.style.display = 'none';
    pathBar.style.display = 'none';
  } else {
    diskLink.style.display = 'inline-flex';
    diskLink.href = relZip;
    diskLink.download = dlState.zipName;
    diskLink.textContent = \`本地直下正式高清 ZIP (\${fmtSize(zipKB)})\`;
    pathBar.style.display = 'flex';
    document.getElementById('dl-path').textContent = absZip;
  }

  const grid = document.getElementById('dl-assets');
  grid.innerHTML = '';
  for (const f of files) {
    const card = document.createElement('div');
    card.className = 'asset-card';
    card.innerHTML = \`<div class="asset-thumb"><img alt="\${f.name}" src="\${f.uri}"></div>
      <div class="asset-name">\${f.name}</div>
      <div class="asset-spec">\${f.spec}</div>
      <button type="button" class="act">保存高清单图</button>\`;
    card.querySelector('button').addEventListener('click', async () => {
      const { bytes } = await fetchFullResBytes(dir, f.name, f.uri);
      triggerBlobDownload(new Blob([bytes], { type: f.mime }), \`\${dir}-\${f.name}\`);
      showToast(\`已保存：\${f.name}\`);
    });
    grid.appendChild(card);
  }
  if (isFp) {
    const psdCard = document.createElement('div');
    psdCard.className = 'asset-card';
    psdCard.innerHTML = \`<div class="psd-badge"><strong>PSD</strong><span>5 层独立可编辑<br>底袋·主图·挂件·气泡</span></div>
      <div class="asset-name">分层源文件.psd</div>
      <div class="asset-spec">1053×1746 · 审核证明</div>
      <button type="button" class="act">下载 PSD</button>\`;
    psdCard.querySelector('button').addEventListener('click', () => downloadClientPsd());
    grid.appendChild(psdCard);
  }
  document.getElementById('dl-tip').innerHTML = isFp
    ? \`完整权限包已按微信开放平台规范自动封装：<code>upload/</code>（957×1278 / 1053×1746 / 480×384 直传三件套）+ <code>proof/分层源文件.psd</code>（5 层真 PSD，供 Photoshop / Photopea 微调及「证明材料」提审）+ <code>optional/bubble-background.jpg</code>（720×264）+ <code>report.json</code> + <code>说明.txt</code>。\`
    : \`普通用户只需在微信聊天页「＋ → 红包 → 红包封面 → 制作我的封面」直接上传 <code>封面图.jpg</code> 单图即可（0 粉丝、0 元免费自用）。\`;
  openModal('m-dl');
}

async function resolveFullResUrls(st) {
  const tmpUrls = [];
  const cObj = await fetchFullResBytes(st.dir, '封面图.jpg', st.isFp ? st.a.fpCover : st.a.siCover);
  const cUrl = bytesToBlobUrl(cObj.bytes, 'image/jpeg'); tmpUrls.push(cUrl);
  let pUrl = '', bUrl = '', pObj = null, bObj = null;
  if (st.isFp && st.a.fpPendant) {
    pObj = await fetchFullResBytes(st.dir, '封面挂件.png', st.a.fpPendant);
    pUrl = bytesToBlobUrl(pObj.bytes, 'image/png'); tmpUrls.push(pUrl);
  }
  if (st.isFp && st.a.fpBubble) {
    bObj = await fetchFullResBytes(st.dir, '气泡挂件.png', st.a.fpBubble);
    bUrl = bytesToBlobUrl(bObj.bytes, 'image/png'); tmpUrls.push(bUrl);
  }
  return { cObj, pObj, bObj, cUrl, pUrl, bUrl, cleanup: () => tmpUrls.forEach(u => URL.revokeObjectURL(u)) };
}

// A new modal selection must not change an export already in flight.
function captureDownloadState() {
  const st = dlState;
  if (!st) return null;
  const { dir, isFp, zipName, a } = st;
  const { fpCover, fpPendant, fpBubble, siCover } = a;
  return Object.freeze({ dir, isFp, zipName, a: Object.freeze({ fpCover, fpPendant, fpBubble, siCover }) });
}

async function downloadClientPsd() {
  const st = captureDownloadState();
  if (!st || !st.isFp) return;
  showToast('正在实时合成高清 5 层 Adobe PSD...');
  const r = await resolveFullResUrls(st);
  try {
    const { psdBytes } = await buildClientPsd(r.cUrl, r.pUrl, r.bUrl);
    triggerBlobDownload(new Blob([psdBytes], { type: 'image/vnd.adobe.photoshop' }), \`\${st.dir}-分层源文件.psd\`);
    showToast('已下载 1053×1746 五层真 PSD 源文件');
  } finally { r.cleanup(); }
}

document.getElementById('dl-psd-js').addEventListener('click', downloadClientPsd);

document.getElementById('dl-zip-js').addEventListener('click', async () => {
  const st = captureDownloadState();
  if (!st) return;
  showToast(st.isFp ? '正在拉取高清原图并打包三件套 + 5 层 PSD...' : '正在打包高清单图 ZIP...');
  const r = await resolveFullResUrls(st);
  try {
    const enc = new TextEncoder();
    const zipItems = [{ name: 'upload/封面图.jpg', bytes: r.cObj.bytes }];
    if (r.pObj) zipItems.push({ name: 'upload/封面挂件.png', bytes: r.pObj.bytes });
    if (r.bObj) zipItems.push({ name: 'upload/气泡挂件.png', bytes: r.bObj.bytes });
    const repBytes = await fetchOptionalReport(st.dir);
    if (repBytes) zipItems.push({ name: 'report.json', bytes: repBytes });
    if (st.isFp) {
      const { psdBytes, bubbleBgBytes } = await buildClientPsd(r.cUrl, r.pUrl, r.bUrl);
      zipItems.push({ name: 'optional/bubble-background.jpg', bytes: bubbleBgBytes });
      zipItems.push({ name: 'proof/分层源文件.psd', bytes: psdBytes });
      zipItems.push({ name: '说明.txt', bytes: enc.encode('打开 upload/ 上传封面图.jpg、封面挂件.png、气泡挂件.png 至微信红包封面开放平台（cover.weixin.qq.com）；proof/分层源文件.psd 为 5 层真 Adobe PSD 源文件，可供 Photoshop / Photopea 二次编辑或在开放平台「证明材料」栏辅助提审；optional/bubble-background.jpg 仅在支持更换气泡底图入口使用。\\n') });
    }
    triggerBlobDownload(buildZipBlob(zipItems), st.zipName);
    showToast(\`已下载：\${st.zipName}\`);
  } finally { r.cleanup(); }
});
document.getElementById('dl-copy').addEventListener('click', () => dlState && copyText(dlState.absZip, '已复制本地完整高清包路径'));

/* ---------- Delegated Click Handling on All 100 Cards ---------- */
document.getElementById('grid').addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const idx = Number(el.dataset.idx);
  const mode = el.dataset.mode;
  if (el.dataset.act === 'play') openSimulator(idx, mode);
  else if (el.dataset.act === 'dl') openDownload(idx, mode);
});
</script>
</body>
</html>`;

  writeFileSync('index.html', html);
  console.log(`Built v9.1 minimalist interactive index.html (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB): 100 styles x 2 permissions = 200 packs!`);
}
