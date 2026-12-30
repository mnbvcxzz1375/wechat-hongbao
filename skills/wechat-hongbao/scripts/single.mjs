#!/usr/bin/env node
// v4.0 Single-Image Masterpiece Engine for ordinary WeChat users (uploads ONLY 1 image: 封面图.jpg, 957x1278, <=500KB, ZERO pendants).
// Supports two subcommands:
//   1) pack    <input> <outDir> [--position=centre] [--shift-down=0] [--text-shade=0] [--bottom-blend=0] [--bubble-y=auto]
//   2) compose <photo> <outDir> [--style=riso-pop|manga-ink|velvet-minimal|acid-chrome|woodblock|cyanotype|swiss-grid|vapor-vhs|ink-xuan|paper-cut|stained-glass|film-35mm|arch] [--theme=crimson|starlight|velvet|jade] [--subject-scale=1.04] [--subject-y=64]
import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { zipSync, strToU8 } from 'fflate';
import { inspect, uploadNames } from './pack.mjs';
import { normalized } from './auto.mjs';
import { preview } from './preview.mjs';
import { stylizeSubject } from './stylize.mjs';

const execFileAsync = promisify(execFile);
const __dir = dirname(fileURLToPath(import.meta.url));
const W = 957, H = 1278;

export const SINGLE_THEMES = {
  crimson: {
    name: '绯红鎏金破框',
    bgTop: '#1f0507', bgMid: '#591014', bgBot: '#cc2f26',
    innerTop: '#33080b', innerBot: '#7d181b',
    archGold1: '#fff4cc', archGold2: '#e8b351', archGold3: '#9c5c14',
    glow: '#ffba52', rim: '#ffe6ab', petal: '#ff7066'
  },
  starlight: {
    name: '星夜敦煌浮光',
    bgTop: '#091026', bgMid: '#182952', bgBot: '#992826',
    innerTop: '#101b3b', innerBot: '#293f6e',
    archGold1: '#fff5d1', archGold2: '#e6ba60', archGold3: '#99651c',
    glow: '#ffd67a', rim: '#fff0c4', petal: '#ffd88a'
  },
  velvet: {
    name: '绯樱丝绒梦境',
    bgTop: '#210817', bgMid: '#521536', bgBot: '#c93036',
    innerTop: '#360d24', innerBot: '#751f49',
    archGold1: '#fff0f6', archGold2: '#f2b8cf', archGold3: '#a65378',
    glow: '#ffbed6', rim: '#ffeef5', petal: '#ff9ec2'
  },
  jade: {
    name: '翡翠茶金雅境',
    bgTop: '#081f1c', bgMid: '#134239', bgBot: '#a62f26',
    innerTop: '#0e2e29', innerBot: '#1f5e52',
    archGold1: '#fff4d4', archGold2: '#e0b867', archGold3: '#8f631c',
    glow: '#f5cf7f', rim: '#fff2cf', petal: '#f7d994'
  }
};

export const SINGLE_STYLES = [
  'riso-pop', 'manga-ink', 'velvet-minimal', 'acid-chrome',
  'woodblock', 'cyanotype', 'swiss-grid', 'vapor-vhs',
  'ink-xuan', 'paper-cut', 'stained-glass', 'film-35mm',
  'arch'
];

async function encodeCoverJpg(bufOrSharp, limit = 500000) {
  const im = sharp(bufOrSharp).toColourspace('srgb');
  for (const quality of [95, 92, 89, 85, 80, 75, 70, 65, 60]) {
    const b = await im.clone().jpeg({ quality, mozjpeg: true }).toBuffer();
    if (b.length <= limit) return b;
  }
  throw new Error('单图封面仍超过 500 KB，请简化细碎纹理');
}

async function findBestBubbleY(coverJpgBuf) {
  const raw = await sharp(coverJpgBuf).toColourspace('srgb').raw().toBuffer();
  const stripH = Math.round(W * 264 / 720);
  let bestY = 60, bestScore = -1;
  for (let pct = 38; pct <= 78; pct += 4) {
    const top = Math.round((H - stripH) * pct / 100);
    let edgeSum = 0, satSum = 0, cnt = 0;
    for (let y = top + 12; y < top + stripH - 12; y += 6) {
      for (let x = Math.round(W * 0.42); x < W - 24; x += 6) {
        const o = (y * W + x) * 3;
        const r = raw[o], g = raw[o + 1], b = raw[o + 2];
        const oR = (y * W + (x + 6)) * 3;
        const oD = ((y + 6) * W + x) * 3;
        const grad = Math.abs(r - raw[oR]) + Math.abs(g - raw[oR + 1]) + Math.abs(b - raw[oR + 2])
                   + Math.abs(r - raw[oD]) + Math.abs(g - raw[oD + 1]) + Math.abs(b - raw[oD + 2]);
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        edgeSum += grad;
        satSum += sat;
        cnt++;
      }
    }
    const score = (edgeSum + satSum * 0.6) / Math.max(1, cnt);
    if (score > bestScore) { bestScore = score; bestY = pct; }
  }
  return bestY;
}

async function applySingleFinishEffects(rgbPngBuf, { textShade = 0, bottomBlend = 0 } = {}) {
  const overlays = [];
  if (textShade > 0) {
    const support = Buffer.alloc(W * H * 4);
    for (let y = 110; y < 560; y++) {
      for (let x = 32; x < 925; x++) {
        const q = Math.pow((x - 478) / 446, 4) + Math.pow((y - 345) / 215, 4);
        const i = (W * y + x) * 4;
        support[i] = 28; support[i + 1] = 8; support[i + 2] = 6;
        support[i + 3] = Math.round(255 * Math.min(0.7, textShade) * Math.max(0, 1 - q) ** 2);
      }
    }
    overlays.push({ input: support, raw: { width: W, height: H, channels: 4 } });
  }
  if (bottomBlend > 0) {
    const grad = Buffer.alloc(W * H * 4);
    const startY = H - 130;
    for (let y = startY; y < H; y++) {
      const t = (y - startY) / (H - startY);
      const a = Math.round(255 * Math.min(0.85, bottomBlend) * t * t);
      for (let x = 0; x < W; x++) {
        const i = (W * y + x) * 4;
        grad[i] = 244; grad[i + 1] = 86; grad[i + 2] = 68; grad[i + 3] = a;
      }
    }
    overlays.push({ input: grad, raw: { width: W, height: H, channels: 4 } });
  }
  if (!overlays.length) return rgbPngBuf;
  return sharp(rgbPngBuf).composite(overlays).png().toBuffer();
}

async function finalizeSingleOutput(coverJpg, destDir, opts = {}) {
  const report = { cover: await inspect(coverJpg, 'cover') };
  const bubbleY = opts.bubbleY === undefined || opts.bubbleY === 'auto'
    ? await findBestBubbleY(coverJpg)
    : Number(opts.bubbleY);

  const resDir = join(destDir, 'result');
  const uploadDir = join(resDir, 'upload');
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(join(uploadDir, uploadNames.cover), coverJpg);

  const html = preview({ cover: coverJpg }, bubbleY);
  await fs.writeFile(join(resDir, 'preview.html'), html);
  await fs.writeFile(join(resDir, 'report.json'), JSON.stringify({ ...report, mode: 'single-image', recommendedBubbleY: bubbleY }, null, 2) + '\n');
  await fs.writeFile(join(destDir, 'plan.json'), JSON.stringify({ cover: 'single-source.png', singleImage: true, bubbleY }, null, 2) + '\n');

  const files = {
    ['upload/' + uploadNames.cover]: new Uint8Array(coverJpg),
    'preview.html': strToU8(html),
    'report.json': strToU8(JSON.stringify({ ...report, mode: 'single-image', recommendedBubbleY: bubbleY }, null, 2) + '\n'),
    '说明.txt': strToU8(`普通用户单图版：只需将 upload/${uploadNames.cover}（957×1278）上传至微信红包封面单图栏位。后台拖动聊天气泡取景框时，建议停在纵向约 ${bubbleY}% 处以获得最佳气泡效果。`)
  };
  await fs.writeFile(join(destDir, 'hongbao.zip'), zipSync(files, { level: 4 }));
  return { mode: 'single-image', recommendedBubbleY: bubbleY, report };
}

export async function packSingle(inputPath, destDir, opts = {}) {
  await fs.mkdir(destDir, { recursive: true });
  const shiftDown = Math.max(0, Math.min(180, Number(opts.shiftDown ?? 0)));
  let base;
  if (shiftDown > 0) {
    const rawCover = await sharp(inputPath, { limitInputPixels: 60000000 })
      .rotate().toColourspace('srgb')
      .resize(W, H, { fit: 'cover', position: opts.position || 'centre' })
      .flatten({ background: opts.matte || '#24080a' })
      .png().toBuffer();
    const topStrip = await sharp(rawCover)
      .extract({ left: 0, top: 0, width: W, height: Math.min(180, shiftDown + 16) })
      .flip().resize(W, shiftDown + 16, { fit: 'fill' }).png().toBuffer();
    const bodyCropped = await sharp(rawCover)
      .extract({ left: 0, top: 0, width: W, height: H - shiftDown }).png().toBuffer();
    const bRaw = await sharp(bodyCropped).ensureAlpha().raw().toBuffer();
    for (let y = 0; y < 14; y++) {
      const a = Math.round(255 * y / 14);
      for (let x = 0; x < W; x++) bRaw[(y * W + x) * 4 + 3] = a;
    }
    const bodySoft = await sharp(bRaw, { raw: { width: W, height: H - shiftDown, channels: 4 } }).png().toBuffer();
    base = await sharp({ create: { width: W, height: H, channels: 4, background: opts.matte || '#1c070a' } })
      .composite([
        { input: topStrip, left: 0, top: 0 },
        { input: bodySoft, left: 0, top: shiftDown }
      ])
      .flatten({ background: opts.matte || '#1c070a' })
      .png().toBuffer();
  } else {
    base = await sharp(inputPath, { limitInputPixels: 60000000 })
      .rotate().toColourspace('srgb')
      .resize(W, H, { fit: 'cover', position: opts.position || 'centre' })
      .flatten({ background: opts.matte || '#591014' })
      .png().toBuffer();
  }

  const finished = await applySingleFinishEffects(base, {
    textShade: Number(opts.textShade ?? 0),
    bottomBlend: Number(opts.bottomBlend ?? 0)
  });
  await fs.writeFile(join(destDir, 'single-source.png'), finished);
  const jpg = await encodeCoverJpg(finished);
  return finalizeSingleOutput(jpg, destDir, opts);
}

async function ensureSubjectCutout(inputPath, workDir) {
  const norm = await normalized(inputPath);
  if (norm.clear > 0.08) {
    const p = join(workDir, 'subject-raw.png');
    await fs.writeFile(p, norm.data);
    return { path: p, source: 'alpha' };
  }
  const normPath = join(workDir, 'input-norm.png');
  const cutPath = join(workDir, 'subject-raw.png');
  await fs.writeFile(normPath, norm.data);
  const binPath = join(__dir, 'vision-cutout');
  try { await fs.access(binPath); } catch {
    await execFileAsync('swiftc', ['-O', join(__dir, 'vision-cutout.swift'), '-o', binPath]);
  }
  await execFileAsync(binPath, [normPath, cutPath]);
  return { path: cutPath, source: 'apple-vision' };
}

async function alphaBbox(pngPath, threshold = 40) {
  const { data, info } = await sharp(pngPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: iw, height: ih } = info;
  let minX = iw, minY = ih, maxX = -1, maxY = -1;
  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      if (data[(y * iw + x) * 4 + 3] >= threshold) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) throw new Error('未能检测到前景主体，请改用 pack 模式或 AI 单图重构');
  return { minX, minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function build3DShadowAndRim(subjectBuf, rimHex, shadowOpacity = 0.62, { hardShadow = false } = {}) {
  const { data, info } = await sharp(subjectBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: sw, height: sh } = info;
  const rRgb = [parseInt(rimHex.slice(1, 3), 16), parseInt(rimHex.slice(3, 5), 16), parseInt(rimHex.slice(5, 7), 16)];
  const shRaw = Buffer.alloc(sw * sh * 4);
  const rmRaw = Buffer.alloc(sw * sh * 4);
  for (let i = 0; i < sw * sh; i++) {
    const a = data[i * 4 + 3];
    if (!a) continue;
    shRaw[i * 4] = 12; shRaw[i * 4 + 1] = 4; shRaw[i * 4 + 2] = 8; shRaw[i * 4 + 3] = Math.round(a * shadowOpacity);
    rmRaw[i * 4] = rRgb[0]; rmRaw[i * 4 + 1] = rRgb[1]; rmRaw[i * 4 + 2] = rRgb[2]; rmRaw[i * 4 + 3] = a;
  }
  const pad = 32;
  const shPipe = sharp(shRaw, { raw: { width: sw, height: sh, channels: 4 } })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const shadow = await (hardShadow ? shPipe.blur(2.5) : shPipe.blur(18)).png().toBuffer();

  const rimBlur = await sharp(rmRaw, { raw: { width: sw, height: sh, channels: 4 } })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(hardShadow ? 4 : 8).ensureAlpha().raw().toBuffer();
  for (let i = 3; i < rimBlur.length; i += 4) rimBlur[i] = Math.min(242, Math.round(rimBlur[i] * (hardShadow ? 2.1 : 1.55)));
  const rim = await sharp(rimBlur, { raw: { width: sw + pad * 2, height: sh + pad * 2, channels: 4 } }).png().toBuffer();
  return { shadow, rim, pad };
}

function buildInCanvas3DBackSvg(t) {
  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="outerBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${t.bgTop}"/>
        <stop offset="38%" stop-color="${t.bgMid}"/>
        <stop offset="82%" stop-color="${t.bgBot}"/>
        <stop offset="100%" stop-color="#f45644"/>
      </linearGradient>
      <radialGradient id="portalGlow" cx="50%" cy="62%" r="46%">
        <stop offset="0%" stop-color="${t.glow}" stop-opacity="0.72"/>
        <stop offset="52%" stop-color="${t.glow}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${t.glow}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="innerDepth" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${t.innerTop}"/>
        <stop offset="100%" stop-color="${t.innerBot}"/>
      </linearGradient>
      <linearGradient id="archGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${t.archGold1}"/>
        <stop offset="50%" stop-color="${t.archGold2}"/>
        <stop offset="100%" stop-color="${t.archGold3}"/>
      </linearGradient>
      <filter id="portalShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#0a0204" flood-opacity="0.58"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#outerBg)"/>
    <g filter="url(#portalShadow)">
      <path d="M118,1085 L118,745 A360,225 0 0,1 839,745 L839,1085 Z" fill="url(#innerDepth)" stroke="url(#archGold)" stroke-width="10"/>
    </g>
    <ellipse cx="478" cy="820" rx="340" ry="300" fill="url(#portalGlow)"/>
  </svg>`);
}

function buildRadicalBackSvg(style, t) {
  if (style === 'riso-pop') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="9" cy="9" r="3" fill="#ffffff" fill-opacity="0.11"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="#142d6e"/>
      <rect width="${W}" height="${H}" fill="url(#dots)"/>
      <polygon points="-20,610 980,490 980,960 -20,1080" fill="#ffd43b"/>
      <polygon points="-20,632 980,514 980,930 -20,1048" fill="#fff3c4" opacity="0.65"/>
      <polygon points="0,565 240,540 190,610 0,630" fill="#ff473a"/>
      <polygon points="730,495 957,472 957,535 780,552" fill="#111111"/>
      <polygon points="822,520 864,520 838,576 876,576 810,658 830,594 794,594" fill="#ff3b30" stroke="#111" stroke-width="5"/>
      <circle cx="88" cy="542" r="24" fill="#ffd43b" stroke="#111" stroke-width="5"/>
      <path d="M0,1075 L120,1048 L240,1072 L370,1042 L510,1068 L650,1044 L790,1070 L957,1040 L957,1278 L0,1278 Z" fill="#f04a3a"/>
    </svg>`);
  }
  if (style === 'manga-ink') {
    const rays = [];
    for (let a = 0; a < 360; a += 9) {
      const rad = a * Math.PI / 180;
      const x1 = 478 + Math.cos(rad) * 230, y1 = 800 + Math.sin(rad) * 230;
      const x2 = 478 + Math.cos(rad) * 900, y2 = 800 + Math.sin(rad) * 900;
      rays.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#111111" stroke-width="${(a % 18 === 0 ? 7 : 3)}"/>`);
    }
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#f7f5f0"/>
      <g opacity="0.88">${rays.join('')}</g>
      <polygon points="0,0 957,0 957,498 710,468 490,512 220,472 0,508" fill="#0d0d10"/>
      <polygon points="0,1048 260,1010 520,1055 780,1005 957,1042 957,1278 0,1278" fill="#f04738"/>
      <polygon points="0,1048 260,1010 520,1055 780,1005 957,1042 957,1060 780,1022 520,1072 260,1028 0,1066" fill="#0d0d10"/>
    </svg>`);
  }
  if (style === 'velvet-minimal') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="studioKey" cx="38%" cy="56%" r="58%">
          <stop offset="0%" stop-color="#8c1f24"/>
          <stop offset="52%" stop-color="#4d0d12"/>
          <stop offset="100%" stop-color="#240508"/>
        </radialGradient>
        <linearGradient id="velvetBot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f45644" stop-opacity="0"/>
          <stop offset="100%" stop-color="#f45644" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#studioKey)"/>
      <rect x="0" y="1060" width="${W}" height="218" fill="url(#velvetBot)"/>
    </svg>`);
  }
  if (style === 'acid-chrome') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="acidGlow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff1e42" stop-opacity="0.1"/>
          <stop offset="50%" stop-color="#ff3838" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#ff1e42" stop-opacity="0.1"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="#0a0b0e"/>
      <line x1="64" y1="48" x2="64" y2="1230" stroke="#c8d0dc" stroke-width="1" opacity="0.22"/>
      <line x1="893" y1="48" x2="893" y2="1230" stroke="#c8d0dc" stroke-width="1" opacity="0.22"/>
      <line x1="48" y1="502" x2="909" y2="502" stroke="#c8d0dc" stroke-width="1.5" opacity="0.35"/>
      <polygon points="478,510 855,795 478,1080 101,795" fill="none" stroke="#dde4ef" stroke-width="3" opacity="0.72"/>
      <polygon points="478,545 815,795 478,1045 141,795" fill="#181b24" fill-opacity="0.7" stroke="#ff3838" stroke-width="2"/>
      <path d="M54,48 L74,48 M64,38 L64,58 M883,48 L903,48 M893,38 L893,58" stroke="#e4ebf5" stroke-width="2"/>
      <rect x="0" y="1090" width="${W}" height="8" fill="url(#acidGlow)"/>
      <rect x="0" y="1115" width="${W}" height="163" fill="#eb4538"/>
    </svg>`);
  }
  if (style === 'woodblock') {
    // Neo-Chinese 2-color carved woodblock print (ebony charcoal + aged rice paper + hand-carved cinnabar sun & waves)
    const hatch = [];
    for (let y = 24; y < 485; y += 14) {
      hatch.push(`<line x1="36" y1="${y}" x2="921" y2="${y + (y % 28 === 0 ? 4 : -4)}" stroke="#f4ead6" stroke-width="1.2" opacity="0.09"/>`);
    }
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#171412"/>
      ${hatch.join('')}
      <!-- Hand-carved aged ivory woodblock panel below wishes -->
      <rect x="34" y="492" width="889" height="635" fill="#f2e6cf" stroke="#d43f2c" stroke-width="8"/>
      <rect x="48" y="506" width="861" height="607" fill="none" stroke="#171412" stroke-width="3"/>
      <!-- Bold carved cinnabar sun disc behind hero -->
      <circle cx="478" cy="790" r="245" fill="#d93b29"/>
      <circle cx="478" cy="790" r="222" fill="none" stroke="#f2e6cf" stroke-width="4" stroke-dasharray="14 10"/>
      <!-- Carved woodblock mountain/wave bands merging into red pocket -->
      <path d="M0,1045 Q160,985 320,1045 T640,1045 T957,1045 L957,1278 L0,1278 Z" fill="#171412"/>
      <path d="M0,1072 Q160,1018 320,1072 T640,1072 T957,1072 L957,1278 L0,1278 Z" fill="#ec4938"/>
    </svg>`);
  }
  if (style === 'cyanotype') {
    // 19th-century Prussian Blue Cyanotype Blueprint + single vermilion cinnabar stamp bar
    const grid = [];
    for (let x = 60; x < W; x += 60) grid.push(`<line x1="${x}" y1="0" x2="${x}" y2="1120" stroke="#e8f0ff" stroke-width="1" opacity="0.1"/>`);
    for (let y = 60; y < 1120; y += 60) grid.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#e8f0ff" stroke-width="1" opacity="0.1"/>`);
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="cyGlow" cx="50%" cy="62%" r="48%">
          <stop offset="0%" stop-color="#2a68ad"/>
          <stop offset="60%" stop-color="#113266"/>
          <stop offset="100%" stop-color="#071a3b"/>
        </radialGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#cyGlow)"/>
      ${grid.join('')}
      <!-- Scientific blueprint orbital rings behind hero -->
      <circle cx="478" cy="805" r="325" fill="none" stroke="#eef4ff" stroke-width="2.5" opacity="0.62"/>
      <circle cx="478" cy="805" r="355" fill="none" stroke="#eef4ff" stroke-width="1.5" stroke-dasharray="6 12" opacity="0.45"/>
      <line x1="72" y1="805" x2="885" y2="805" stroke="#eef4ff" stroke-width="1.2" opacity="0.35"/>
      <line x1="478" y1="490" x2="478" y2="1115" stroke="#eef4ff" stroke-width="1.2" opacity="0.35"/>
      <!-- Bold vermilion stamp strip at bottom blending into WeChat pocket -->
      <rect x="0" y="1095" width="${W}" height="183" fill="#eb493b"/>
      <line x1="0" y1="1095" x2="${W}" y2="1095" stroke="#f5efe2" stroke-width="5"/>
    </svg>`);
  }
  if (style === 'swiss-grid') {
    // International Typographic / Swiss Brutalist Editorial Poster (asymmetric color planes + crisp rules)
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#141414"/>
      <!-- Asymmetric warm off-white Bauhaus editorial block -->
      <rect x="44" y="498" width="869" height="590" fill="#f3efe6"/>
      <!-- Signal Red asymmetric vertical pillar -->
      <rect x="44" y="498" width="235" height="590" fill="#e83f31"/>
      <!-- Bauhaus stark black disc intersecting grid -->
      <circle cx="655" cy="792" r="215" fill="#141414"/>
      <circle cx="655" cy="792" r="190" fill="none" stroke="#f3efe6" stroke-width="2" opacity="0.35"/>
      <!-- Editorial hairline grid ticks -->
      <line x1="44" y1="498" x2="913" y2="498" stroke="#f3efe6" stroke-width="4"/>
      <line x1="44" y1="48" x2="913" y2="48" stroke="#f3efe6" stroke-width="1.5" opacity="0.4"/>
      <rect x="0" y="1088" width="${W}" height="190" fill="#f14e3d"/>
    </svg>`);
  }
  if (style === 'vapor-vhs') {
    // 80s Synthwave VHS Neon Horizon Grid + CRT Scanlines
    const lines = [];
    for (let y = 0; y < H; y += 8) lines.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#000" stroke-width="2" opacity="0.22"/>`);
    const grid = [];
    for (let i = -5; i <= 5; i++) {
      grid.push(`<line x1="${478 + i * 55}" y1="900" x2="${478 + i * 240}" y2="1278" stroke="#ff42a1" stroke-width="2.5" opacity="0.58"/>`);
    }
    for (let y = 920; y < 1260; y += 34) {
      grid.push(`<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#39e6ff" stroke-width="2" opacity="0.42"/>`);
    }
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="vpBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b0524"/>
          <stop offset="44%" stop-color="#240b4c"/>
          <stop offset="78%" stop-color="#87195c"/>
          <stop offset="100%" stop-color="#f24b41"/>
        </linearGradient>
        <linearGradient id="vpSun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe266"/>
          <stop offset="50%" stop-color="#ff497d"/>
          <stop offset="100%" stop-color="#ff2e55"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#vpBg)"/>
      <!-- Striped outrun sunset disc behind subject -->
      <circle cx="478" cy="765" r="245" fill="url(#vpSun)"/>
      <rect x="210" y="790" width="536" height="12" fill="#240b4c"/>
      <rect x="210" y="822" width="536" height="16" fill="#240b4c"/>
      <rect x="210" y="858" width="536" height="22" fill="#240b4c"/>
      ${grid.join('')}
      ${lines.join('')}
      <rect x="0" y="1140" width="${W}" height="138" fill="#f45644" opacity="0.72"/>
    </svg>`);
  }
  if (style === 'ink-xuan') {
    // Contemporary Obsidian Xuan-Paper + Violent Sweeping Cinnabar Brushstroke
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="xuanBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#17191c"/>
          <stop offset="68%" stop-color="#222529"/>
          <stop offset="100%" stop-color="#191616"/>
        </linearGradient>
        <linearGradient id="inkRed" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#f24938"/>
          <stop offset="50%" stop-color="#d42b22"/>
          <stop offset="100%" stop-color="#ff6247"/>
        </linearGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#xuanBg)"/>
      <!-- Sweeping diagonal dry-brush cinnabar stroke behind hero -->
      <path d="M-40,980 Q320,910 540,730 T1010,585 L1010,725 Q620,840 420,985 T-40,1080 Z" fill="url(#inkRed)"/>
      <!-- Silver feibai speed streaks -->
      <path d="M-20,960 Q320,890 545,715 T990,565" fill="none" stroke="#e5e1d8" stroke-width="6" opacity="0.55" stroke-dasharray="140 24 60 18"/>
      <path d="M20,1045 Q380,960 580,795 T990,675" fill="none" stroke="#e5e1d8" stroke-width="4" opacity="0.45" stroke-dasharray="90 30"/>
      <!-- Organic cinnabar ink wash bottom merging into WeChat pocket -->
      <path d="M0,1115 Q240,1075 480,1110 T957,1085 L957,1278 L0,1278 Z" fill="#f04d3c"/>
    </svg>`);
  }
  if (style === 'paper-cut') {
    // Physical Multi-Layer Chinese Paper-Cut Lightbox (stacked shadow depth rings)
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="pCut" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#140406" flood-opacity="0.65"/>
        </filter>
      </defs>
      <!-- Deep dark plum-crimson outer cut-paper frame -->
      <rect width="${W}" height="${H}" fill="#2b070c"/>
      <!-- Layer 1: Warm glowing lantern back chamber -->
      <circle cx="478" cy="805" r="365" fill="#fff0cc"/>
      <!-- Layer 2: Sculpted crimson cut-paper aperture casting real shadow -->
      <path d="M0,490 L957,490 L957,1278 L0,1278 Z M478,510 A295,295 0 1,0 478,1100 A295,295 0 1,0 478,510 Z" fill-rule="evenodd" fill="#8f1820" filter="url(#pCut)"/>
      <!-- Layer 3: Inner warm cream cut-paper scalloped ring -->
      <circle cx="478" cy="805" r="295" fill="none" stroke="#f7deb0" stroke-width="14" filter="url(#pCut)"/>
      <circle cx="478" cy="805" r="268" fill="none" stroke="#c72826" stroke-width="4" stroke-dasharray="16 10"/>
      <!-- Layer 4: Outer vermilion lower paper-cut wave merging seamlessly into WeChat pocket -->
      <path d="M0,1070 Q150,1018 310,1070 T650,1070 T957,1045 L957,1278 L0,1278 Z" fill="#f04d3c" filter="url(#pCut)"/>
    </svg>`);
  }
  if (style === 'stained-glass') {
    // Gothic Cathedral Jewel-Toned Stained Glass Rose Window (lead-camed radial facets)
    const wedges = [];
    const palette = ['#17428c', '#c72638', '#e69924', '#166e5c', '#5e2378', '#d94c26'];
    for (let i = 0; i < 12; i++) {
      const a1 = (i * 30) * Math.PI / 180;
      const a2 = ((i + 1) * 30) * Math.PI / 180;
      const x1 = 478 + Math.cos(a1) * 370, y1 = 805 + Math.sin(a1) * 370;
      const x2 = 478 + Math.cos(a2) * 370, y2 = 805 + Math.sin(a2) * 370;
      wedges.push(`<path d="M478,805 L${x1.toFixed(1)},${y1.toFixed(1)} A370,370 0 0,1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${palette[i % palette.length]}" stroke="#0e0c14" stroke-width="10"/>`);
    }
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#0f0d18"/>
      <!-- Gothic stained glass rose facets behind hero -->
      <g opacity="0.9">${wedges.join('')}</g>
      <circle cx="478" cy="805" r="235" fill="none" stroke="#0e0c14" stroke-width="12"/>
      <circle cx="478" cy="805" r="370" fill="none" stroke="#0e0c14" stroke-width="16"/>
      <!-- Dark gothic upper arch masonry ensuring crisp gold WeChat text -->
      <path d="M0,0 L957,0 L957,510 Q478,430 0,510 Z" fill="#0f0d18"/>
      <!-- Glowing ruby stained-glass base merging into WeChat pocket -->
      <path d="M0,1085 Q478,1040 957,1085 L957,1278 L0,1278 Z" fill="#ec483a"/>
    </svg>`);
  }
  if (style === 'film-35mm') {
    // Wong Kar-wai 35mm Neon Midnight Rain (emerald top shadow + amber/crimson neon street bokeh)
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="wkwBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#051411"/>
          <stop offset="45%" stop-color="#0a241d"/>
          <stop offset="82%" stop-color="#3d0f12"/>
          <stop offset="100%" stop-color="#e84336"/>
        </linearGradient>
        <radialGradient id="neonR" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ff3d36" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#ff3d36" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="neonG" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#22d99b" stop-opacity="0.52"/>
          <stop offset="100%" stop-color="#22d99b" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#wkwBg)"/>
      <circle cx="195" cy="710" r="220" fill="url(#neonG)"/>
      <circle cx="785" cy="790" r="245" fill="url(#neonR)"/>
      <circle cx="740" cy="640" r="72" fill="#ff9e44" opacity="0.28"/>
      <!-- Subtle horizontal anamorphic neon lens flare -->
      <rect x="0" y="785" width="${W}" height="6" fill="#ff5447" opacity="0.28"/>
    </svg>`);
  }
  return buildInCanvas3DBackSvg(t);
}

function buildRadicalForeSvg(style) {
  if (style === 'riso-pop') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <polygon points="48,965 68,985 48,1005 28,985" fill="#ffd43b" stroke="#111" stroke-width="4"/>
      <circle cx="912" cy="962" r="14" fill="#142d6e" stroke="#ffd43b" stroke-width="5"/>
    </svg>`);
  }
  if (style === 'manga-ink') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <polygon points="24,580 72,605 32,638" fill="#f04738" stroke="#111" stroke-width="4"/>
      <polygon points="933,620 882,648 925,680" fill="#111"/>
      <polygon points="920,940 874,968 926,994" fill="#f04738" stroke="#111" stroke-width="4"/>
    </svg>`);
  }
  if (style === 'acid-chrome') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <path d="M56,548 L56,518 L86,518 M901,548 L901,518 L871,518 M56,1022 L56,1052 L86,1052 M901,1022 L901,1052 L871,1052" fill="none" stroke="#eef4ff" stroke-width="4"/>
      <rect x="886" y="542" width="14" height="14" fill="#ff3838"/>
    </svg>`);
  }
  if (style === 'swiss-grid') {
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <path d="M36,526 L56,526 M46,516 L46,536 M901,526 L921,526 M911,516 L911,536" stroke="#141414" stroke-width="2.5"/>
      <rect x="884" y="1032" width="24" height="24" fill="#e83f31"/>
    </svg>`);
  }
  if (style === 'woodblock' || style === 'cyanotype') {
    // Tiny classic vermilion square seal accent in outer lower-left margin (never touching center!)
    return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect x="44" y="998" width="32" height="52" rx="4" fill="#d93b29" stroke="#f5efe2" stroke-width="2.5"/>
      <line x1="52" y1="1012" x2="68" y2="1012" stroke="#f5efe2" stroke-width="3"/>
      <line x1="60" y1="1012" x2="60" y2="1038" stroke="#f5efe2" stroke-width="3"/>
      <line x1="51" y1="1036" x2="69" y2="1036" stroke="#f5efe2" stroke-width="3"/>
    </svg>`);
  }
  return Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"></svg>`);
}

export async function composeSingle3D(inputPath, destDir, opts = {}) {
  const style = opts.style ?? 'riso-pop';
  if (!SINGLE_STYLES.includes(style)) throw new Error(`未知单图风格 "${style}"，可用: ${SINGLE_STYLES.join(', ')}`);
  const themeKey = opts.theme ?? 'crimson';
  const theme = SINGLE_THEMES[themeKey];
  if (!theme) throw new Error(`未知单图配色 "${themeKey}"，可用: ${Object.keys(SINGLE_THEMES).join(', ')}`);

  await fs.mkdir(destDir, { recursive: true });
  const { path: cutPath, source } = await ensureSubjectCutout(inputPath, destDir);
  const box = await alphaBbox(cutPath);
  const cropped = await sharp(cutPath)
    .extract({ left: box.minX, top: box.minY, width: box.width, height: box.height })
    .png()
    .toBuffer();

  const scaleMul = Number(opts.subjectScale ?? 1.04);
  const maxW = Math.round(830 * scaleMul);
  const maxH = Math.round(610 * scaleMul);
  const fit = Math.min(maxW / box.width, maxH / box.height);
  const sw = Math.min(875, Math.max(180, Math.round(box.width * fit)));
  const sh = Math.min(640, Math.max(180, Math.round(box.height * fit)));

  const heroResized = await sharp(cropped).resize(sw, sh, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  // Apply v4.0 pixel-level artistic medium grading so subject unifies organically with the style!
  const heroStyled = await stylizeSubject(heroResized.data, style);
  const rw = heroResized.info.width, rh = heroResized.info.height;
  const heroLeft = Math.round((W - rw) / 2);
  const targetCenterY = Math.round(H * Number(opts.subjectY ?? 64) / 100);
  const heroTop = Math.max(490, Math.min(1135 - rh, Math.round(targetCenterY - rh / 2)));

  const rimMap = {
    'manga-ink': '#ffffff',
    'riso-pop': '#fff6e0',
    'acid-chrome': '#d8e4ff',
    'cyanotype': '#f4efe2',
    'woodblock': '#f2e6cf',
    'swiss-grid': '#141414',
    'vapor-vhs': '#39e6ff',
    'ink-xuan': '#f24938',
    'paper-cut': '#fff0cc',
    'stained-glass': '#0e0c14',
    'film-35mm': '#ff9e44'
  };
  const rimColor = rimMap[style] || theme.rim;
  const hardShadow = style === 'riso-pop' || style === 'swiss-grid' || style === 'woodblock';
  const { shadow, rim, pad } = await build3DShadowAndRim(heroStyled, rimColor, style === 'velvet-minimal' ? 0.72 : 0.64, { hardShadow });

  const layerW = rw + pad * 2, layerH = rh + pad * 2;
  const shadowDx = hardShadow ? 18 : style === 'velvet-minimal' ? 24 : 14;
  const shadowDy = hardShadow ? 18 : style === 'velvet-minimal' ? 30 : 24;
  const shLeft = Math.max(0, Math.min(W - layerW, heroLeft - pad + shadowDx));
  const shTop  = Math.max(0, Math.min(H - layerH, heroTop - pad + shadowDy));
  const rmLeft = Math.max(0, Math.min(W - layerW, heroLeft - pad));
  const rmTop  = Math.max(0, Math.min(H - layerH, heroTop - pad));

  const layers = [
    { input: buildRadicalBackSvg(style, theme), left: 0, top: 0 },
    { input: shadow, left: shLeft, top: shTop }
  ];
  if (style !== 'velvet-minimal' && style !== 'film-35mm') {
    layers.push({ input: rim, left: rmLeft, top: rmTop });
  }
  layers.push({ input: heroStyled, left: heroLeft, top: heroTop });
  layers.push({ input: buildRadicalForeSvg(style), left: 0, top: 0 });

  const composed = await sharp({ create: { width: W, height: H, channels: 4, background: theme.bgMid } })
    .composite(layers)
    .flatten({ background: '#f45644' })
    .png()
    .toBuffer();

  await fs.writeFile(join(destDir, 'single-source.png'), composed);
  const jpg = await encodeCoverJpg(composed);
  const res = await finalizeSingleOutput(jpg, destDir, opts);
  return { ...res, cutoutSource: source, style, theme: themeKey };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const pos = args.filter(a => !a.startsWith('--'));
  const flags = Object.fromEntries(
    args.filter(a => a.startsWith('--')).map(a => {
      const [k, v] = a.slice(2).split('=');
      return [k, v === undefined ? true : v];
    })
  );
  const [op, src, dest] = pos;
  if (op === 'pack' && src && dest) {
    packSingle(src, dest, {
      position: flags.position,
      matte: flags.matte,
      shiftDown: flags['shift-down'],
      textShade: flags['text-shade'],
      bottomBlend: flags['bottom-blend'],
      bubbleY: flags['bubble-y']
    }).then(r => console.log(JSON.stringify(r, null, 2))).catch(e => { console.error(e.message); process.exitCode = 1; });
  } else if (op === 'compose' && src && dest) {
    composeSingle3D(src, dest, {
      style: flags.style,
      theme: flags.theme,
      subjectScale: flags['subject-scale'],
      subjectY: flags['subject-y'],
      bubbleY: flags['bubble-y']
    }).then(r => console.log(JSON.stringify(r, null, 2))).catch(e => { console.error(e.message); process.exitCode = 1; });
  } else {
    console.error(`用法:\n  node scripts/single.mjs pack <AI单图> <输出目录> [--shift-down=0] [--text-shade=0.12] [--bottom-blend=0.25] [--bubble-y=auto]\n  node scripts/single.mjs compose <实拍图> <输出目录> [--style=${SINGLE_STYLES.join('|')}] [--subject-scale=1.04]`);
    process.exit(1);
  }
}
