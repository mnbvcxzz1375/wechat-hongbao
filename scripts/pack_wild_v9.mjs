#!/usr/bin/env node
// v9.0 ZERO-BOX WILD ASYMMETRICAL 4-EDGE BREAKOUT ENGINE!
// Breaks free from conservative symmetrical rectangular cabinets & twin bottom feet!
// Pipeline:
//   Input 1: Full-bleed 3:4 immersive scene (ZERO box walls -> natural 0 corner leaks!)
//   Input 2: 9:16 pure-#FFFFFF white-bg WILD ASYMMETRICAL 4-edge organic breakout frame with HOLLOW white center!
//   Outputs BOTH:
//     [Full-Permission 3-Slot]: Full-bleed cover + wildly asymmetrical 4-edge transparent pendant (0 UI collision!)
//                               + bespoke organic NON-BOX chat bubble topper!
//     [Ordinary-User Single-Image]: Same wild asymmetrical 4-edge 3D elements casting real depth shadows INSIDE 957x1278 (0 pendants!)
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { run as packRun } from '../wechat-hongbao/scripts/pack.mjs';
import { packageFullPermission } from '../wechat-hongbao/scripts/bundle.mjs';
import { packSingle } from '../wechat-hongbao/scripts/single.mjs';
import { auditProject } from '../wechat-hongbao/scripts/audit.mjs';
import { zipSync } from '../wechat-hongbao/node_modules/fflate/esm/browser.js';
import { readFile } from 'node:fs/promises';

// Flood-fill pure/near-white background from BOTH outer edges AND the hollow interior center!
async function cutoutHollowWild(srcPath, { tol = 36, feather = 18 } = {}) {
  const { data, info } = await sharp(srcPath).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const buf = Buffer.from(data);

  // Sample outer corner white
  const bgR = 255, bgG = 255, bgB = 255;
  const distToWhite = (i) => {
    const r = buf[i * 4], g = buf[i * 4 + 1], b = buf[i * 4 + 2];
    const d = Math.max(bgR - r, bgG - g, bgB - b);
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return d + sat * 0.65;
  };

  const bgMask = new Uint8Array(w * h);
  const q = [];
  const tryPush = (idx, maxD) => {
    if (bgMask[idx]) return;
    if (distToWhite(idx) <= maxD) { bgMask[idx] = 1; q.push(idx); }
  };

  // Seed outer perimeter
  for (let x = 0; x < w; x++) { tryPush(x, tol); tryPush((h - 1) * w + x, tol); }
  for (let y = 0; y < h; y++) { tryPush(y * w, tol); tryPush(y * w + (w - 1), tol); }

  // Seed interior hollow center grid (x=28%..72%, y=28%..74%) ONLY on pixels that are crisp pure white (dist <= 22)
  for (let y = Math.round(h * 0.28); y <= Math.round(h * 0.74); y += 8) {
    for (let x = Math.round(w * 0.28); x <= Math.round(w * 0.72); x += 8) {
      tryPush(y * w + x, 24);
    }
  }

  let head = 0;
  while (head < q.length) {
    const i = q[head++];
    const x = i % w, y = (i - x) / w;
    if (x > 0) tryPush(i - 1, tol);
    if (x + 1 < w) tryPush(i + 1, tol);
    if (y > 0) tryPush(i - w, tol);
    if (y + 1 < h) tryPush(i + w, tol);
  }

  // Smooth anti-aliased alpha & white-fringe de-contamination around border of bgMask
  for (let i = 0; i < w * h; i++) {
    if (bgMask[i]) {
      buf[i * 4] = 0; buf[i * 4 + 1] = 0; buf[i * 4 + 2] = 0; buf[i * 4 + 3] = 0;
    }
  }
  // 2-pixel fringe cleanup on surviving pixels touching bgMask
  const origMask = bgMask;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (buf[i * 4 + 3] === 0) continue;
        const touchesBg = origMask[i - 1] || origMask[i + 1] || origMask[i - w] || origMask[i + w];
        if (!touchesBg) continue;
        const d = distToWhite(i);
        if (d < tol + feather) {
          const alpha = Math.max(0, Math.min(255, Math.round(((d - tol * 0.5) / (tol * 0.5 + feather)) * 255)));
          buf[i * 4 + 3] = Math.min(buf[i * 4 + 3], alpha);
          if (alpha > 0 && alpha < 255) {
            const a = alpha / 255;
            buf[i * 4]     = Math.max(0, Math.min(255, Math.round((buf[i * 4]     - 255 * (1 - a)) / a)));
            buf[i * 4 + 1] = Math.max(0, Math.min(255, Math.round((buf[i * 4 + 1] - 255 * (1 - a)) / a)));
            buf[i * 4 + 2] = Math.max(0, Math.min(255, Math.round((buf[i * 4 + 2] - 255 * (1 - a)) / a)));
          }
        }
      }
    }
  }

  return await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

// Signed distance to a rounded rectangle (negative = inside, positive = outside)
function sdRoundedBox(x, y, x0, y0, x1, y1, r) {
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5;
  const hx = (x1 - x0) * 0.5 - r, hy = (y1 - y0) * 0.5 - r;
  const qx = Math.abs(x - cx) - hx;
  const qy = Math.abs(y - cy) - hy;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Smoothly clear ONLY the exact WeChat forbidden UI zones on the 1053x1746 pendant so pack.mjs verify has 0 nearUiPixels & 0 waistBoxPixels!
async function applyWeChatSafeClear(pendantPng) {
  const W = 1053, H = 1746;
  const raw = await sharp(pendantPng).resize(W, H, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
  const out = Buffer.from(raw);

  // Use organic rounded-pill feathers (NO hard rectangular knife cuts!) while strictly zeroing WeChat's forbidden UI & waist zones.
  const feather = 34;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      if (out[idx + 3] === 0) continue;

      let kill = 0;
      // 1. Exact WeChat text forbidden box (x=189..863, y=363..602) guaranteed 0 pixels + soft rounded outer feather!
      if (x >= 189 && x < 863 && y >= 363 && y < 602) kill = 1;
      const dText = sdRoundedBox(x, y, 189, 363, 863, 602, 54);
      if (dText <= 0) kill = 1;
      else if (dText < feather) kill = Math.max(kill, 1 - dText / feather);

      // 2. Central viewing window (rounded organic oval-pill x=215..838, y=580..1330, r=150) so hero shines cleanly
      const dWin = sdRoundedBox(x, y, 218, 582, 835, 1328, 150);
      if (dWin <= 0) kill = 1;
      else if (dWin < 44) kill = Math.max(kill, 1 - dWin / 44);

      // 3. Exact WeChat waistBox (x=144..909, y=1326..1626) & open coin circle (527, 1371, r=156) guaranteed 0 pixels + soft feather!
      if (x >= 144 && x < 909 && y >= 1326 && y < 1626) kill = 1;
      const dWaist = sdRoundedBox(x, y, 144, 1326, 909, 1626, 40);
      if (dWaist <= 0) kill = 1;
      else if (dWaist < feather) kill = Math.max(kill, 1 - dWaist / feather);

      const distCoin = Math.hypot(x - 527, y - 1371);
      if (distCoin <= 158) kill = 1;
      else if (distCoin < 158 + feather) kill = Math.max(kill, 1 - (distCoin - 158) / feather);

      if (kill > 0) {
        const a = Math.round(out[idx + 3] * (1 - kill));
        out[idx + 3] = a < 22 ? 0 : a;
        if (out[idx + 3] === 0) { out[idx] = 0; out[idx + 1] = 0; out[idx + 2] = 0; }
      } else if (out[idx + 3] < 22) {
        out[idx] = 0; out[idx + 1] = 0; out[idx + 2] = 0; out[idx + 3] = 0;
      }
    }
  }
  return await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

// Build Ordinary-User Single-Image wild overlay mapped cleanly inside 957x1278 with SI-aligned text & hero clear!
async function buildSingleWildOverlay(trimmedCut) {
  const W = 957, H = 1278;
  // Take top 80% of the wild 9:16 silhouette (so top breakout + wild left/right flanks drape gloriously inside 957x1278!)
  const meta = await sharp(trimmedCut).metadata();
  const cropH = Math.min(meta.height, Math.round(meta.height * 0.84));
  const raw = await sharp(trimmedCut)
    .extract({ left: 0, top: 0, width: meta.width, height: cropH })
    .resize(W, H, { fit: 'fill' })
    .ensureAlpha().raw().toBuffer();
  const out = Buffer.from(raw);

  // Clear WeChat SI sender + wishes zone (x=165..792, y=254..468) and central hero window (x=182..775, y=455..1140)
  // AND gently fade bottom 11% into the vermilion waist!
  const feather = 26;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      if (out[idx + 3] === 0) continue;
      let kill = 0;
      const dText = sdRoundedBox(x, y, 165, 254, 792, 468, 52);
      if (dText <= 0) kill = 1;
      else if (dText < feather) kill = Math.max(kill, 1 - dText / feather);

      const dWin = sdRoundedBox(x, y, 180, 455, 777, 1140, 140);
      if (dWin <= 0) kill = 1;
      else if (dWin < 40) kill = Math.max(kill, 1 - dWin / 40);

      if (y > H - 145) {
        kill = Math.max(kill, Math.min(1, (y - (H - 145)) / 120));
      }
      if (kill > 0) {
        const a = Math.round(out[idx + 3] * (1 - kill));
        out[idx + 3] = a < 18 ? 0 : a;
        if (out[idx + 3] === 0) { out[idx] = 0; out[idx + 1] = 0; out[idx + 2] = 0; }
      }
    }
  }
  return await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

// Extract the wildest top asymmetrical ornament to perch directly atop the chat bubble (480x384, y=96..311 strictly transparent!)
async function buildOrganicBubbleTopper(cleanPendantPng) {
  // Crop top hero strip y=0..335 of the 1053x1746 wild pendant, trim, and fit cleanly into 440x92 atop y=4..95!
  const topCrop = await sharp(cleanPendantPng).extract({ left: 0, top: 0, width: 1053, height: 345 }).png().toBuffer();
  let trimmedTop;
  try {
    trimmedTop = await sharp(topCrop).trim({ background: '#00000000', threshold: 10 }).png().toBuffer({ resolveWithObject: true });
  } catch {
    trimmedTop = { data: topCrop, info: { width: 1053, height: 345 } };
  }
  const topFit = await sharp(trimmedTop.data).resize(420, 92, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });

  // Also grab a small bottom flourish (y=1628..1746) to sit cleanly at y=314..382 beneath the chat bubble!
  const botCrop = await sharp(cleanPendantPng).extract({ left: 0, top: 1626, width: 1053, height: 120 }).png().toBuffer();
  let botLayer = null;
  try {
    const trBot = await sharp(botCrop).trim({ background: '#00000000', threshold: 10 }).png().toBuffer({ resolveWithObject: true });
    if (trBot.info.width > 40 && trBot.info.height > 12) {
      const bf = await sharp(trBot.data).resize(410, 64, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
      botLayer = { input: bf.data, left: Math.round((480 - bf.info.width) / 2), top: 314 };
    }
  } catch {}

  const layers = [
    { input: topFit.data, left: Math.round((480 - topFit.info.width) / 2), top: Math.max(2, 95 - topFit.info.height) }
  ];
  if (botLayer) layers.push(botLayer);

  // Enforce strict zero alpha on forbidden chat bubble band y=96..311!
  const bRaw = await sharp({ create: { width: 480, height: 384, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).ensureAlpha().raw().toBuffer();
  for (let y = 96; y < 312; y++) {
    for (let x = 0; x < 480; x++) {
      const i = (y * 480 + x) * 4;
      bRaw[i] = 0; bRaw[i + 1] = 0; bRaw[i + 2] = 0; bRaw[i + 3] = 0;
    }
  }
  return await sharp(bRaw, { raw: { width: 480, height: 384, channels: 4 } }).png().toBuffer();
}

export async function packWildV9(baseScenePath, wildOverlayPath, fpOutDir, siOutDir, {
  wishes = '恭喜发财，大吉大利',
  bottomBlend = 0.20,
  tol = 36
} = {}) {
  await mkdir(fpOutDir, { recursive: true });
  await rm(join(fpOutDir, 'result'), { recursive: true, force: true });
  await rm(join(fpOutDir, 'hongbao.zip'), { force: true });

  // 1. Build Full-Bleed 957x1278 Base Cover with seamless vermilion bottom blend + adaptive gentle twilight text-readability shade!
  const W = 957, H = 1278;
  const baseResized = await sharp(baseScenePath).rotate().resize(W, H, { fit: 'cover' }).ensureAlpha().raw().toBuffer();
  // Measure sender/wishes luma (y=245..465, x=210..747)
  let sL = 0, sC = 0;
  for (let y = 245; y < 465; y += 4) for (let x = 210; x < 747; x += 4) {
    const i = (y * W + x) * 4;
    sL += 0.299 * baseResized[i] + 0.587 * baseResized[i + 1] + 0.114 * baseResized[i + 2];
    sC++;
  }
  const topLuma = sL / Math.max(1, sC);
  const shadeOp = topLuma > 125 ? Math.min(0.68, (topLuma - 65) / 145) : (topLuma > 105 ? Math.min(0.48, (topLuma - 75) / 170) : 0.08);

  const blendH = Math.round(H * bottomBlend);
  const overlayGrad = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="ts" cx="50%" cy="28%" rx="46%" ry="14%">
        <stop offset="0%" stop-color="#0b060d" stop-opacity="${shadeOp.toFixed(2)}"/>
        <stop offset="70%" stop-color="#0b060d" stop-opacity="${(shadeOp * 0.4).toFixed(2)}"/>
        <stop offset="100%" stop-color="#0b060d" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ef4c3e" stop-opacity="0"/>
        <stop offset="55%" stop-color="#ef4c3e" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#f25243" stop-opacity="0.95"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#ts)"/>
    <rect x="0" y="${H - blendH}" width="${W}" height="${blendH}" fill="url(#g)"/>
  </svg>`);
  const coverJpgPath = join(fpOutDir, 'cover-base.jpg');
  await sharp(baseResized, { raw: { width: W, height: H, channels: 4 } })
    .composite([{ input: overlayGrad, left: 0, top: 0 }])
    .jpeg({ quality: 92, mozjpeg: true }).toFile(coverJpgPath);

  // 2. Cutout Wild 4-Edge Hollow Overlay & trim cleanly
  const rawCut = await cutoutHollowWild(wildOverlayPath, { tol });
  await sharp(rawCut).png().toFile(join(fpOutDir, 'wild-cutout.png'));
  const trimmedCut = await sharp(rawCut).trim({ background: '#00000000', threshold: 10 }).png().toBuffer();

  // Map trimmed wild 4-edge frame across the FULL 1053x1746 canvas & clear WeChat forbidden UI windows!
  const pendantPng = await applyWeChatSafeClear(trimmedCut);
  const pendantPath = join(fpOutDir, 'pendant.png');
  await sharp(pendantPng).png({ compressionLevel: 9 }).toFile(pendantPath);

  // 3. Build bespoke NON-BOX organic chat bubble topper!
  const bubblePng = await buildOrganicBubbleTopper(pendantPng);
  const bubblePath = join(fpOutDir, 'bubble.png');
  await sharp(bubblePng).png({ compressionLevel: 9 }).toFile(bubblePath);

  // 4. Pack Full-Permission 3-Slot using official pack.mjs run(['build', plan.json, result]) + ZIP!
  const planPath = join(fpOutDir, 'plan.json');
  await writeFile(planPath, JSON.stringify({
    cover: 'cover-base.jpg',
    pendant: [{ image: 'pendant.png', box: [0, 0, 1053, 1746], trim: false }],
    bubble: [{ image: 'bubble.png', box: [0, 0, 480, 384], trim: false }],
    wishes
  }, null, 2) + '\n');
  await packRun(['build', planPath, join(fpOutDir, 'result')]);
  await packageFullPermission(fpOutDir, { bubbleY: 42 });
  const aFp = await auditProject(fpOutDir, { wishes });

  // 5. Build Ordinary-User Single-Image Twin (-si) by compositing the SAME wild asymmetrical 4-edge 3D elements
  //    INSIDE 957x1278 with realistic 3D drop shadow onto the full-bleed base scene (0 pendants, ZERO boxy cabinet walls!)
  await mkdir(siOutDir, { recursive: true });
  await rm(join(siOutDir, 'result'), { recursive: true, force: true });
  await rm(join(siOutDir, 'hongbao.zip'), { force: true });

  // Extract SI-aligned wild asymmetrical 3D elements inside 957x1278 with SI-safe WeChat text zone!
  const siOverlay = await buildSingleWildOverlay(trimmedCut);

  // Build soft 3D shadow cast by the wild asymmetrical elements onto the base scene
  const ovRaw = await sharp(siOverlay).ensureAlpha().raw().toBuffer();
  const shRaw = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) shRaw[i * 4 + 3] = Math.round(ovRaw[i * 4 + 3] * 0.58);
  const shBuf = await sharp(shRaw, { raw: { width: W, height: H, channels: 4 } }).blur(16).png().toBuffer();

  const siPrePath = join(siOutDir, 'si-pre.jpg');
  await sharp(coverJpgPath)
    .composite([
      { input: shBuf, left: 0, top: 10 },
      { input: siOverlay, left: 0, top: 0 }
    ])
    .jpeg({ quality: 93, mozjpeg: true })
    .toFile(siPrePath);

  await packSingle(siPrePath, siOutDir, { bottomBlend: 0.14 });
  const aSi = await auditProject(siOutDir, { wishes });
  await rm(siPrePath, { force: true });

  return {
    fp: { passed: aFp.passed, topLeak: aFp.metrics.topCornerLeakPixels, botLeak: aFp.metrics.bottomCornerLeakPixels, luma: [aFp.metrics.senderBgLuma, aFp.metrics.wishesBgLuma] },
    si: { passed: aSi.passed, luma: [aSi.metrics.senderBgLuma, aSi.metrics.wishesBgLuma] }
  };
}

if (process.argv[1] && process.argv[1].endsWith('pack_wild_v9.mjs') && process.argv[2]) {
  const [baseImg, wildImg, fpDir, siDir, wishes = '恭喜发财，大吉大利'] = process.argv.slice(2);
  const res = await packWildV9(baseImg, wildImg, fpDir, siDir, { wishes });
  console.log(JSON.stringify(res, null, 2));
}
