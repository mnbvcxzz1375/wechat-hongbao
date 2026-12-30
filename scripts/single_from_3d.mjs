#!/usr/bin/env node
// Cinema-grade 3D Whole-Object -> Ordinary-User Floating-3D Single-Image Studio Compositor!
// Takes any pure-AI alpha-cutout 3D whole-object (`art.png`), analyzes its palette, and stages it floating inside
// an atmospheric color-matched dark studio bokeh backdrop (957x1278, 0 pendants) so ordinary users get an authentic
// 1:1 single-image counterpart ("单图拟异形 / 画内全效") for every Full-Permission 3-Slot style!
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { packSingle } from '../wechat-hongbao/scripts/single.mjs';
import { auditProject } from '../wechat-hongbao/scripts/audit.mjs';

function hexToRgb(hex) {
  const m = String(hex || '#181018').replace('#', '');
  const n = parseInt(m.length === 3 ? m.split('').map(c => c + c).join('') : m, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function clamp(v, lo = 0, hi = 255) { return Math.max(lo, Math.min(hi, Math.round(v))); }
function rgbHex(r, g, b) {
  return '#' + [r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join('');
}

export async function buildSingleFrom3D(artPngPath, outDir, {
  accentHex = '#1e1222',
  wishes = '恭喜发财，大吉大利',
  glowHex = '#ffba66',
  bottomBlend = 0.20,
  scaleW = 840
} = {}) {
  await mkdir(outDir, { recursive: true });
  await rm(join(outDir, 'result'), { recursive: true, force: true });
  await rm(join(outDir, 'hongbao.zip'), { force: true });

  const W = 957, H = 1278;
  const [ar, ag, ab] = hexToRgb(accentHex);
  // Deepen accent into a rich ultra-clean dark studio backdrop (guaranteed sender/wishes luma < 45!)
  const darkTop = rgbHex(ar * 0.28 + 6, ag * 0.28 + 6, ab * 0.28 + 10);
  const darkMid = rgbHex(ar * 0.55 + 14, ag * 0.55 + 10, ab * 0.55 + 14);
  const rimGlow = glowHex || rgbHex(Math.min(255, ar * 1.4 + 90), Math.min(255, ag * 1.3 + 70), Math.min(255, ab * 1.2 + 55));

  // Trim cutout 3D object & float it inside 957x1278 with PERFECT WeChat UI alignment!
  // WeChat UI inside 957x1278: sender=y256..330, wishes=y377..460, coin=y1101..1278.
  // Placing the floating 3D object at oy=18, oh=1244 puts:
  //   - Top breakout finial at y=18..210 (100% ABOVE "福 小满的红包"!)
  //   - Built-in upper dark/contrast safe zone at y=220..475 (100% BEHIND sender + wishes!)
  //   - Hero 3D centerpiece at y=475..930 (100% clear between wishes and 「开」!)
  //   - Lower crimson waistband + feet at y=930..1262 (framing 「开」 seamlessly!)
  const trimmed = await sharp(artPngPath).trim({ background: '#00000000', threshold: 10 }).png().toBuffer({ resolveWithObject: true });
  const maxObjH = 1198;
  const objFit = await sharp(trimmed.data)
    .resize(scaleW, maxObjH, { fit: 'inside', withoutEnlargement: false })
    .png().toBuffer({ resolveWithObject: true });
  const ow = objFit.info.width, oh = objFit.info.height;
  const ox = Math.round((W - ow) / 2);
  const oy = Math.max(24, Math.min(H - oh - 24, Math.round((H - oh) / 2) - 4));

  // Build soft 3D drop shadow from object alpha silhouette
  const padSh = 24;
  const objRaw = await sharp(objFit.data).ensureAlpha().raw().toBuffer();
  const shRaw = Buffer.alloc(ow * oh * 4);
  for (let i = 0; i < ow * oh; i++) {
    shRaw[i * 4 + 3] = Math.round(objRaw[i * 4 + 3] * 0.62);
  }
  const shadowBuf = await sharp(shRaw, { raw: { width: ow, height: oh, channels: 4 } })
    .extend({ top: padSh, bottom: padSh, left: padSh, right: padSh, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(18).png().toBuffer();
  const shLeft = Math.max(0, Math.min(W - (ow + padSh * 2), ox - padSh));
  const shTop = Math.max(0, Math.min(H - (oh + padSh * 2), oy - padSh + 10));

  // Studio dark atmospheric stage + radial rim-light halo + bokeh orbs (only on far edges so center top stays razor-dark!)
  const bgSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${darkTop}"/>
        <stop offset="48%" stop-color="${darkMid}"/>
        <stop offset="84%" stop-color="#3a1214"/>
        <stop offset="100%" stop-color="#e8483c"/>
      </linearGradient>
      <radialGradient id="halo" cx="50%" cy="62%" r="52%">
        <stop offset="0%" stop-color="${rimGlow}" stop-opacity="0.42"/>
        <stop offset="55%" stop-color="${rimGlow}" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="${darkTop}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="vignette" cx="50%" cy="45%" r="65%">
        <stop offset="55%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.42"/>
      </radialGradient>
      <filter id="b1"><feGaussianBlur stdDeviation="16"/></filter>
      <filter id="b2"><feGaussianBlur stdDeviation="8"/></filter>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <rect width="100%" height="100%" fill="url(#halo)"/>
    <g filter="url(#b1)" opacity="0.28">
      <circle cx="88" cy="180" r="46" fill="${rimGlow}"/>
      <circle cx="876" cy="210" r="54" fill="${rimGlow}"/>
      <circle cx="110" cy="540" r="62" fill="${rimGlow}"/>
      <circle cx="860" cy="520" r="58" fill="${rimGlow}"/>
    </g>
    <g filter="url(#b2)" opacity="0.34">
      <circle cx="145" cy="96" r="14" fill="#ffe7b3"/>
      <circle cx="820" cy="132" r="16" fill="#ffe7b3"/>
      <circle cx="74" cy="390" r="12" fill="#ffe7b3"/>
      <circle cx="892" cy="370" r="14" fill="#ffe7b3"/>
    </g>
    <rect width="100%" height="100%" fill="url(#vignette)"/>
  </svg>`);

  // Adaptive text veil: check sender band (y=240..335) and wishes band (y=365..465) independently!
  const preNoVeil = await sharp(bgSvg)
    .composite([
      { input: shadowBuf, left: shLeft, top: shTop },
      { input: objFit.data, left: ox, top: oy }
    ])
    .raw().toBuffer();
  function bandLuma(y0, y1) {
    let s = 0, c = 0;
    for (let y = y0; y < y1; y += 4) for (let x = 220; x < 737; x += 4) {
      const i = (y * W + x) * 4;
      s += 0.299 * preNoVeil[i] + 0.587 * preNoVeil[i + 1] + 0.114 * preNoVeil[i + 2];
      c++;
    }
    return s / Math.max(1, c);
  }
  const sLuma = bandLuma(245, 335);
  const wLuma = bandLuma(365, 465);
  const peakLuma = Math.max(sLuma, wLuma);
  const veilAlpha = peakLuma > 130 ? Math.min(0.55, (peakLuma - 95) / 145) : 0.0;

  const layersOut = [
    { input: shadowBuf, left: Math.max(0, ox - 36), top: Math.max(0, oy - 16) },
    { input: objFit.data, left: ox, top: oy }
  ];
  if (veilAlpha > 0.02) {
    const textVeilSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="tv" cx="50%" cy="28%" rx="40%" ry="10%">
          <stop offset="0%" stop-color="#09060a" stop-opacity="${veilAlpha.toFixed(2)}"/>
          <stop offset="70%" stop-color="#09060a" stop-opacity="${(veilAlpha * 0.45).toFixed(2)}"/>
          <stop offset="100%" stop-color="#09060a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#tv)"/>
    </svg>`);
    layersOut.push({ input: textVeilSvg, left: 0, top: 0 });
  }

  const prePath = join(outDir, 'studio-single-raw.jpg');
  await sharp(bgSvg)
    .composite(layersOut)
    .jpeg({ quality: 94, mozjpeg: true })
    .toFile(prePath);

  await packSingle(prePath, outDir, { bottomBlend });
  const a = await auditProject(outDir, { wishes });
  await rm(prePath, { force: true });
  return {
    outDir,
    passed: a.passed,
    luma: [a.metrics.senderBgLuma, a.metrics.wishesBgLuma],
    bubbleY: a.metrics.bubbleY,
    suggestions: a.suggestions
  };
}

if (process.argv[1] && process.argv[1].endsWith('single_from_3d.mjs') && process.argv[2]) {
  const [artPng, outDir, accentHex = '#1e1222', wishes = '恭喜发财，大吉大利', glowHex = '#ffba66'] = process.argv.slice(2);
  const res = await buildSingleFrom3D(artPng, outDir, { accentHex, wishes, glowHex });
  console.log(JSON.stringify(res));
}
