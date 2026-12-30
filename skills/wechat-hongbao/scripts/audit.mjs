#!/usr/bin/env node
// Visual renderer + automated quality auditor for built WeChat red packet covers.
// Renders audit-packet.png, audit-packet-long.png, and audit-chat.png (no browser required)
// and detects corner leaks, low text contrast, white halo remnants, and duplicate bubble heads.
// Usage: node scripts/audit.mjs <workDir> [--wishes="恭喜发财，大吉大利"] [--sender="小满的红包"]
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function renderPacketPng(resultDir, { sender = '小满的红包', wishes = '恭喜发财，大吉大利', longMode = false } = {}) {
  const W = 1053, H = 1746;
  const upload = join(resultDir, 'upload');
  const coverBuf = await readFile(join(upload, '封面图.jpg'));
  let pendantBuf = null;
  try { pendantBuf = await readFile(join(upload, '封面挂件.png')); } catch {}

  const clipMaskSvg = Buffer.from(`<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="478.5" cy="0" rx="1120" ry="1278" fill="#fff"/>
  </svg>`);
  const clippedCover = await sharp(coverBuf)
    .ensureAlpha()
    .composite([{ input: clipMaskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const pocketRoundedMask = Buffer.from(`<svg width="957" height="1584" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="957" height="1584" rx="32" ry="32" fill="#fff"/>
  </svg>`);
  const pocketBase = await sharp({
    create: { width: 957, height: 1584, channels: 4, background: '#f45644' }
  })
    .composite([
      { input: clippedCover, left: 0, top: 0 },
      { input: pocketRoundedMask, blend: 'dest-in' }
    ])
    .png()
    .toBuffer();

  const uiSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="coinGrad" x1="0%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stop-color="#ffe1ab"/>
        <stop offset="100%" stop-color="#edc58d"/>
      </linearGradient>
      <filter id="txtShadow" x="-10%" y="-10%" width="120%" height="130%">
        <feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#341300" flood-opacity="0.65"/>
      </filter>
      <filter id="coinShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#482000" flood-opacity="0.28"/>
      </filter>
    </defs>
    <g filter="url(#txtShadow)">
      <rect x="315" y="366" width="76" height="76" rx="13" fill="#fbd291"/>
      <text x="353" y="422" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="48" font-weight="600" fill="#9f3721">福</text>
      <text x="410" y="423" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="50" font-weight="500" fill="#ffedc9">${sender}</text>
    </g>
    ${longMode ? `
      <g filter="url(#txtShadow)">
        <text x="526" y="555" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="60" font-weight="500" fill="#ffedc9">该红包已超过24小时。如已</text>
        <text x="526" y="638" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="60" font-weight="500" fill="#ffedc9">领取，可在红包记录中查看</text>
        <text x="526" y="1615" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="44" font-weight="400" fill="#ffedc9">查看领取详情 〉</text>
      </g>
    ` : `
      <text x="526" y="560" text-anchor="middle" filter="url(#txtShadow)" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="69" font-weight="500" fill="#ffedc9">${wishes}</text>
      <g filter="url(#coinShadow)">
        <circle cx="526.5" cy="1371" r="156" fill="url(#coinGrad)"/>
        <circle cx="526.5" cy="1371" r="152" fill="none" stroke="#a86b36" stroke-opacity="0.35" stroke-width="5"/>
        <text x="526.5" y="1416" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="126" font-weight="500" fill="#5c4228">开</text>
      </g>
    `}
  </svg>`);

  const layers = [{ input: pocketBase, left: 48, top: 114 }];
  if (pendantBuf) layers.push({ input: pendantBuf, left: 0, top: 0 });
  layers.push({ input: uiSvg, left: 0, top: 0 });

  return sharp({ create: { width: W, height: H, channels: 4, background: { r: 245, g: 240, b: 232, alpha: 1 } } })
    .composite(layers)
    .png()
    .toBuffer();
}

export async function renderChatPng(resultDir, bubbleY = 50) {
  const W = 735, H = 384;
  const upload = join(resultDir, 'upload');
  let stripBuf = null, isOptionalStrip = false;
  try {
    stripBuf = await readFile(join(resultDir, 'optional', 'bubble-background.jpg'));
    isOptionalStrip = true;
  } catch {
    stripBuf = await readFile(join(upload, '封面图.jpg'));
  }
  let bubbleBuf = null;
  try { bubbleBuf = await readFile(join(upload, '气泡挂件.png')); } catch {}

  let bgCropped;
  if (isOptionalStrip) {
    bgCropped = await sharp(stripBuf).resize(720, 264, { fit: 'fill' }).png().toBuffer();
  } else {
    const scaledH = Math.round(720 * 1278 / 957);
    const cropTop = Math.round((scaledH - 264) * Math.max(0, Math.min(100, bubbleY)) / 100);
    bgCropped = await sharp(stripBuf)
      .resize(720, scaledH, { fit: 'fill' })
      .extract({ left: 0, top: cropTop, width: 720, height: 264 })
      .png()
      .toBuffer();
  }

  const bgData = await sharp(bgCropped).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < bgData.length; i += 4) bgData[i + 3] = Math.round(bgData[i + 3] * 0.72);
  const bgFaded = await sharp(bgData, { raw: { width: 720, height: 264, channels: 4 } }).png().toBuffer();

  const overlayGradSvg = Buffer.from(`<svg width="720" height="264" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="3%" stop-color="#f69b35" stop-opacity="1"/>
        <stop offset="35%" stop-color="#f69b35" stop-opacity="0.94"/>
        <stop offset="78%" stop-color="#f69b35" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#f69b35" stop-opacity="0.03"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="720" height="264" fill="url(#g)"/>
  </svg>`);
  const roundMask = Buffer.from(`<svg width="720" height="264" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="720" height="264" rx="15" ry="15" fill="#fff"/>
  </svg>`);

  const msgBox = await sharp({ create: { width: 720, height: 264, channels: 4, background: '#f79e41' } })
    .composite([
      { input: bgFaded, left: 0, top: 0 },
      { input: overlayGradSvg, left: 0, top: 0 },
      { input: roundMask, blend: 'dest-in' }
    ])
    .png()
    .toBuffer();

  const chatUiSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="59" y="115" width="88" height="111" rx="8" fill="#fa6449"/>
    <path d="M59,123 Q59,115 67,115 L139,115 Q147,115 147,123 L147,145 Q103,172 59,145 Z" fill="#ffdeac"/>
    <circle cx="103" cy="160" r="14" fill="#ffd280"/>
    <text x="176" y="176" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="41" font-weight="500" fill="#ffffff">新年快乐</text>
    <text x="44" y="302" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="31" fill="#fff8eb">微信红包</text>
    <text x="702" y="302" text-anchor="end" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="31" fill="#fff8eb">小满</text>
  </svg>`);

  const layers = [{ input: msgBox, left: 15, top: 60 }];
  if (bubbleBuf) layers.push({ input: bubbleBuf, left: 243, top: 0 });
  layers.push({ input: chatUiSvg, left: 0, top: 0 });

  return sharp({ create: { width: W, height: H, channels: 4, background: { r: 245, g: 240, b: 232, alpha: 1 } } })
    .composite(layers)
    .png()
    .toBuffer();
}

export async function auditProject(workDir, opts = {}) {
  let plan = {};
  try { plan = JSON.parse(await readFile(join(workDir, 'plan.json'), 'utf8')); } catch {}
  const resultDir = opts.resultDir ?? join(workDir, 'result');
  const upload = join(resultDir, 'upload');
  const auditDir = join(workDir, 'audit');
  await mkdir(auditDir, { recursive: true });

  const bubbleY = opts.bubbleY ?? plan.bubbleY ?? 50;
  const pkt = await renderPacketPng(resultDir, { sender: opts.sender, wishes: opts.wishes, longMode: false });
  const pktLong = await renderPacketPng(resultDir, { sender: opts.sender, wishes: opts.wishes, longMode: true });
  const chat = await renderChatPng(resultDir, bubbleY);

  await writeFile(join(auditDir, 'audit-packet.png'), pkt);
  await writeFile(join(auditDir, 'audit-packet-long.png'), pktLong);
  await writeFile(join(auditDir, 'audit-chat.png'), chat);

  // 1. Measure text backing luminance on 封面图.jpg (mapped from 1053x1746 by offset (48, 114))
  const coverRaw = (await sharp(join(upload, '封面图.jpg')).toColourspace('srgb').raw().toBuffer());
  const avgLuma = (x0, y0, x1, y1) => {
    let sum = 0, cnt = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const o = (y * 957 + x) * 3;
        sum += 0.2126 * coverRaw[o] + 0.7152 * coverRaw[o + 1] + 0.0722 * coverRaw[o + 2];
        cnt++;
      }
    }
    return Number((sum / Math.max(1, cnt)).toFixed(1));
  };
  // Sender region in pendant coords: y=366..442 -> cover y=252..328, x=267..690
  // Wishes region in pendant coords: y=490..580 -> cover y=376..466, x=140..817
  const senderBgLuma = avgLuma(267, 252, 690, 328);
  const wishesBgLuma = avgLuma(140, 376, 817, 466);

  // 2. Analyze pendant corner leaks (master mode) and white halo remnants
  let topCornerLeakPixels = 0, bottomCornerLeakPixels = 0, whiteFringePixels = 0, edgePixels = 0;
  try {
    const pData = await sharp(join(upload, '封面挂件.png')).ensureAlpha().raw().toBuffer();
    const W = 1053, H = 1746;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        const a = pData[o + 3];
        if (a > 20 && a < 215) {
          edgePixels++;
          const r = pData[o], g = pData[o + 1], b = pData[o + 2];
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          if (luma > 235 && chroma < 14) whiteFringePixels++;
        }
        // In master mode, check if the visible rounded corners of WeChat's pocket (48..1005, 114..1698, r=32)
        // have transparent pendant pixels (meaning the rounded/narrow silhouette doesn't cover pocket corners!)
        if (plan.master) {
          const inPocket = (px, py) => {
            if (px < 48 || px >= 1005 || py < 114 || py >= 1698) return false;
            const dx = px < 80 ? 80 - px : px >= 973 ? px - 972 : 0;
            const dy = py < 146 ? 146 - py : py >= 1666 ? py - 1665 : 0;
            return dx * dx + dy * dy <= 32 * 32;
          };
          if (y >= 116 && y <= 156 && ((x >= 50 && x <= 80) || (x >= 973 && x <= 1003)) && inPocket(x, y) && a < 40) {
            topCornerLeakPixels++;
          }
          if (y >= 1654 && y <= 1696 && ((x >= 50 && x <= 80) || (x >= 973 && x <= 1003)) && inPocket(x, y) && a < 40) {
            bottomCornerLeakPixels++;
          }
        }
      }
    }
  } catch {}

  const whiteFringeRatio = Number((whiteFringePixels / Math.max(1, edgePixels)).toFixed(4));

  // 3. Check bubble duplicate risk: independent bubble pendant while bubbleY falls inside subjectBand
  let bubbleDuplicateRisk = false;
  if (Array.isArray(plan.bubble) && plan.bubble.length > 0 && Array.isArray(plan.subjectBand)) {
    // Approximate where bubbleY% of cover falls in master height (cover starts at y=114/1746=6.5%, height 1278/1746=73.2%)
    const bubbleCenterInMaster = 6.5 + (0.14 + 0.72 * (bubbleY / 100)) * 73.2;
    const [lo, hi] = plan.subjectBand;
    if (bubbleCenterInMaster >= lo + 3 && bubbleCenterInMaster <= hi - 3) {
      bubbleDuplicateRisk = true;
    }
  }

  const suggestions = [];
  if (topCornerLeakPixels > 120) suggestions.push(`顶部矩形底袋四角疑似露底 (${topCornerLeakPixels}px)：建议用 guides 把宽肩拉到 y≈114，或改用模式 B 满铺底图`);
  if (bottomCornerLeakPixels > 120) suggestions.push(`底部矩形底袋四角疑似露底 (${bottomCornerLeakPixels}px)：建议拓宽底座或微调 box/guides 覆盖至 y≈1698`);
  if (wishesBgLuma > 155) suggestions.push(`祝福语背景偏亮 (luma=${wishesBgLuma})：建议提高 textShade 至 0.25~0.45 增强浅金字可读性`);
  if (senderBgLuma > 165) suggestions.push(`昵称区背景偏亮 (luma=${senderBgLuma})：建议提高 textShade 或下移亮色屋檐`);
  if (whiteFringeRatio > 0.08) suggestions.push(`挂件外沿疑似有白边残留 (${(whiteFringeRatio * 100).toFixed(1)}%)：建议提高 cutout.mjs --aa-dist 至 95~110`);
  if (bubbleDuplicateRisk) suggestions.push(`独立气泡挂件的 bubbleY=${bubbleY} 落在主体人物区间内，可能出现双重人脸重影：建议改取顶部天空 (5~20) 或底部红底 (78~92)`);

  const summary = {
    workDir,
    mode: plan.master ? 'master' : 'layers',
    previews: {
      packet: join(auditDir, 'audit-packet.png'),
      packetLong: join(auditDir, 'audit-packet-long.png'),
      chat: join(auditDir, 'audit-chat.png')
    },
    metrics: {
      senderBgLuma,
      wishesBgLuma,
      topCornerLeakPixels,
      bottomCornerLeakPixels,
      whiteFringePixels,
      whiteFringeRatio,
      bubbleY,
      bubbleDuplicateRisk
    },
    passed: suggestions.length === 0,
    suggestions
  };
  await writeFile(join(auditDir, 'audit-report.json'), JSON.stringify(summary, null, 2) + '\n');
  return summary;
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
  if (!pos[0]) {
    console.error('用法: node scripts/audit.mjs <作品目录> [--wishes=祝福语] [--sender=昵称]');
    process.exit(1);
  }
  auditProject(pos[0], { wishes: flags.wishes, sender: flags.sender })
    .then(r => console.log(JSON.stringify(r, null, 2)))
    .catch(e => { console.error(e.message); process.exitCode = 1; });
}
