#!/usr/bin/env node
// Clean reusable v5.0 whole-object 3-slot packer: white-bg cutout -> trim -> auto-detect wide roof cornice & base -> 0 corner leaks -> audit & verify!
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, rm, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { deliver } from '../wechat-hongbao/scripts/auto.mjs';
import { auditProject } from '../wechat-hongbao/scripts/audit.mjs';

const execFileAsync = promisify(execFile);

const [srcImg, outDir, matte = '#1c0b0b', wishes = '恭喜发财，大吉大利', clearHoles = '1', waistStartStr = '1245', textShadeStr = '0.16', topHStr = '112'] = process.argv.slice(2);
if (!srcImg || !outDir) {
  console.error('Usage: node scripts/pack_whole_v5.mjs <whiteBgImg> <outDir> [matte] [wishes] [clearHoles=1|0] [waistStart=1245] [textShade=0.16]');
  process.exit(1);
}

await mkdir(outDir, { recursive: true });
await rm(join(outDir, 'result'), { recursive: true, force: true });
await rm(join(outDir, 'hongbao.zip'), { force: true });

await execFileAsync('node', ['wechat-hongbao/scripts/cutout.mjs', srcImg, join(outDir, 'art.png'), `--clear-top-holes=${clearHoles}`, '--tol=34']);

// Clean any faint pale-gray floor cast shadow clinging to the bottom outer corners (flood-fill from bottom/side border through near-neutral light gray > 205!)
{
  const aBuf = await sharp(join(outDir, 'art.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const aw = aBuf.info.width, ah = aBuf.info.height, ad = Buffer.from(aBuf.data);
  const visited = new Uint8Array(aw * ah);
  const q = [];
  const isPaleShadow = (idx) => {
    const a = ad[idx * 4 + 3];
    if (a === 0) return true;
    const r = ad[idx * 4], g = ad[idx * 4 + 1], b = ad[idx * 4 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    // Only eat neutral pale gray floor shadow in bottom 12% or outer 10% margins!
    const y = Math.floor(idx / aw), x = idx % aw;
    const inMargin = y >= ah * 0.88 || x < aw * 0.10 || x > aw * 0.90;
    return inMargin && mn > 195 && (mx - mn) < 18;
  };
  for (let x = 0; x < aw; x++) {
    for (const y of [0, ah - 1]) {
      const i = y * aw + x;
      if (!visited[i] && isPaleShadow(i)) { visited[i] = 1; q.push(i); }
    }
  }
  for (let y = 0; y < ah; y++) {
    for (const x of [0, aw - 1]) {
      const i = y * aw + x;
      if (!visited[i] && isPaleShadow(i)) { visited[i] = 1; q.push(i); }
    }
  }
  let head = 0;
  while (head < q.length) {
    const i = q[head++];
    ad[i * 4] = 0; ad[i * 4 + 1] = 0; ad[i * 4 + 2] = 0; ad[i * 4 + 3] = 0;
    const x = i % aw, y = (i - x) / aw;
    if (x > 0 && !visited[i - 1] && isPaleShadow(i - 1)) { visited[i - 1] = 1; q.push(i - 1); }
    if (x + 1 < aw && !visited[i + 1] && isPaleShadow(i + 1)) { visited[i + 1] = 1; q.push(i + 1); }
    if (y > 0 && !visited[i - aw] && isPaleShadow(i - aw)) { visited[i - aw] = 1; q.push(i - aw); }
    if (y + 1 < ah && !visited[i + aw] && isPaleShadow(i + aw)) { visited[i + aw] = 1; q.push(i + aw); }
  }
  await sharp(ad, { raw: { width: aw, height: ah, channels: 4 } }).png().toFile(join(outDir, 'art.png'));
}

const trimmed = await sharp(join(outDir, 'art.png')).trim({ background: '#00000000', threshold: 8 }).png().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = trimmed.info;
const raw = await sharp(trimmed.data).ensureAlpha().raw().toBuffer();

// Measure pillar body horizontal span in middle 42%..82% (ignoring narrow roof eaves or hanging tassels)
function rowSpan(y) {
  let l = w, r = -1;
  for (let x = 0; x < w; x++) if (raw[(y * w + x) * 4 + 3] > 40) { if (x < l) l = x; if (x > r) r = x; }
  return [l, r];
}
// Measure solid core pillar span (at y = 55%..78%, avoiding hanging tassels by finding the longest contiguous opaque run)
function coreSpan(y) {
  let bestL = 0, bestR = -1, curL = -1;
  for (let x = 0; x < w; x++) {
    const on = raw[(y * w + x) * 4 + 3] > 40;
    if (on && curL === -1) curL = x;
    if ((!on || x === w - 1) && curL !== -1) {
      const r = on ? x : x - 1;
      if (r - curL > bestR - bestL) { bestL = curL; bestR = r; }
      curL = -1;
    }
  }
  return [bestL, bestR];
}

const coreSpans = [];
for (let y = Math.round(h * 0.50); y <= Math.round(h * 0.80); y += 4) {
  const [l, r] = coreSpan(y);
  if (r > l) coreSpans.push([l, r, r - l + 1]);
}
coreSpans.sort((a, b) => a[2] - b[2]);
const med = coreSpans[Math.floor(coreSpans.length * 0.5)] || [0, w - 1, w];
const bodyL = med[0], bodyR = med[1], bodyW = med[2];

// Detect roof cornice bottom / shoulder row (first row in top 32% where the contiguous core reaches >= 94% of bodyW)
let roofY = Math.round(h * 0.14);
for (let y = Math.round(h * 0.05); y < Math.round(h * 0.34); y++) {
  const [l, r] = coreSpan(y);
  if (r - l + 1 >= bodyW * 0.96) { roofY = y; break; }
}
// If roof eaves protrude wider than bodyW right around roofY, walk down past eaves until contiguous core stabilizes near bodyW, or keep roofY where full cover starts
let eavesEndY = roofY;
for (let y = roofY; y < Math.round(h * 0.36); y++) {
  const [l, r] = coreSpan(y);
  if (r - l + 1 <= bodyW * 1.04) { eavesEndY = y; break; }
}
// Detect wide bottom base row (lowest row in bottom 16% where core reaches >= 94% of bodyW)
let baseY = h;
for (let y = h - 1; y >= Math.round(h * 0.84); y--) {
  const [l, r] = coreSpan(y);
  if (r - l + 1 >= bodyW * 0.94) { baseY = y + 1; break; }
}

// Compute horizontal scale so the pillar body [bodyL..bodyR] covers at least 964px (pocket is x=48..1005 => 957px)
const scaleX = Math.max(1053 / w, 968 / bodyW);
const scaledW = Math.round(w * scaleX);
const targetBodyCx = 526.5;
const srcBodyCx = (bodyL + bodyR) / 2;
const bodyOffsetX = Math.round(targetBodyCx - srcBodyCx * scaleX);

const topH = Number(topHStr); // pocket starts at y=114; roof cornice at y=126 guarantees 0 top corner leak even under slightly arched eaves!
const hasFeet = baseY < h - 8;
const botH = hasFeet ? 46 : 0; // pocket ends at y=1698 (1746-48); feet sit y=1700..1746
const midH = 1746 - topH - botH;

// Helper to scale a vertical slice horizontally by scaleX and center into 1053px canvas (clamping neatly if wider than 1053)
async function fitSlice(srcY, srcH, dstH, forceFitFull = false) {
  if (forceFitFull || scaledW <= 1053) {
    const outW = forceFitFull ? 1053 : Math.min(1053, scaledW);
    const buf = await sharp(trimmed.data).extract({ left: 0, top: srcY, width: w, height: srcH }).resize(outW, dstH, { fit: 'fill' }).png().toBuffer();
    const dx = forceFitFull ? 0 : Math.max(0, Math.min(1053 - outW, bodyOffsetX));
    return { input: buf, left: dx, top: 0 };
  }
  // scaledW > 1053 (wide overhanging roof eaves): scale entire slice to scaledW x dstH, then extract centered 1053px window around bodyCx!
  const resized = await sharp(trimmed.data).extract({ left: 0, top: srcY, width: w, height: srcH }).resize(scaledW, dstH, { fit: 'fill' }).png().toBuffer();
  const cropLeft = Math.max(0, Math.min(scaledW - 1053, Math.round(srcBodyCx * scaleX - 526.5)));
  const cropped = await sharp(resized).extract({ left: cropLeft, top: 0, width: 1053, height: dstH }).png().toBuffer();
  return { input: cropped, left: 0, top: 0 };
}

// Preserve aspect ratio for tall finials (roofY > 125) so crowns/kittens/bears/moons/lanterns never squish horizontally!
let topSlice;
if (roofY > 125) {
  const fBuf = await sharp(trimmed.data).extract({ left: 0, top: 0, width: w, height: roofY })
    .resize(1053, topH + 4, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  topSlice = {
    input: fBuf.data,
    left: Math.round((1053 - fBuf.info.width) / 2),
    top: (topH + 4) - fBuf.info.height
  };
} else {
  topSlice = await fitSlice(0, roofY, topH, true);
  topSlice.top = 0;
}
const midSlice = await fitSlice(roofY, baseY - roofY, midH, false);
midSlice.top = topH;
const layers = [midSlice, topSlice];
if (hasFeet) {
  const botSlice = await fitSlice(baseY, h - baseY, botH, false);
  botSlice.top = topH + midH;
  layers.push(botSlice);
}

const outRaw = await sharp({ create: { width: 1053, height: 1746, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(layers).ensureAlpha().raw().toBuffer();
// Clean stray low-alpha white halo (<20 -> 0) so pendant PNG always retains crisp pure transparent regions!
for (let i = 3; i < outRaw.length; i += 4) if (outRaw[i] < 20) { outRaw[i - 3] = 0; outRaw[i - 2] = 0; outRaw[i - 1] = 0; outRaw[i] = 0; }
await sharp(outRaw, { raw: { width: 1053, height: 1746, channels: 4 } }).png().toFile(join(outDir, 'master-fitted.png'));

await writeFile(join(outDir, 'plan.json'), JSON.stringify({
  master: 'master-fitted.png',
  box: [0, 0, 1053, 1746],
  matte,
  subjectBand: [36, 70, 54],
  waistStart: Number(waistStartStr),
  textShade: Number(textShadeStr)
}, null, 2) + '\n');

await deliver(outDir);
const a = await auditProject(outDir, { wishes });
console.log(JSON.stringify({
  outDir, roofY, baseY, h,
  passed: a.passed,
  senderBgLuma: a.metrics.senderBgLuma,
  wishesBgLuma: a.metrics.wishesBgLuma,
  topCornerLeakPixels: a.metrics.topCornerLeakPixels,
  bottomCornerLeakPixels: a.metrics.bottomCornerLeakPixels,
  suggestions: a.suggestions
}, null, 2));
