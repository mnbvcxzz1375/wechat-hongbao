#!/usr/bin/env node
// Renders pixel-accurate PNG previews (open packet + chat bubble) for visual inspection and contact sheets.
// Matches wechat-hongbao/scripts/preview.mjs 2026-11-30 PSD geometry.
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function renderPacketPng(dir, { sender = '小满的红包', wishes = '恭喜发财，大吉大利', longMode = false } = {}) {
  const W = 1053, H = 1746;
  const upload = join(dir, 'result', 'upload');
  const coverBuf = await readFile(join(upload, '封面图.jpg'));
  let pendantBuf = null;
  try { pendantBuf = await readFile(join(upload, '封面挂件.png')); } catch {}

  // Pocket box: left 48, top 114, width 957, height 1584, rx 31.6
  // Inside pocket: picture 957x1278 clipped by ellipse(117% 100% at 50% 0) -> rx=1120, ry=1278, cx=478.5, cy=0
  const clipMaskSvg = Buffer.from(`<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="478.5" cy="0" rx="1120" ry="1278" fill="#fff"/>
  </svg>`);
  const clippedCover = await sharp(coverBuf)
    .ensureAlpha()
    .composite([{ input: clipMaskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer();

  // Pocket rounded rect container (957 x 1584, bg #f45644)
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

  // UI overlay SVG (sender, wishes/expired, golden coin)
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
    <!-- Sender badge + label at top 21.2% (~370) -->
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

export async function renderChatPng(dir, bubbleY = 50) {
  const W = 735, H = 384;
  const upload = join(dir, 'result', 'upload');
  let stripBuf = null;
  let isOptionalStrip = false;
  try {
    stripBuf = await readFile(join(dir, 'result', 'optional', 'bubble-background.jpg'));
    isOptionalStrip = true;
  } catch {
    stripBuf = await readFile(join(upload, '封面图.jpg'));
  }
  let bubbleBuf = null;
  try { bubbleBuf = await readFile(join(upload, '气泡挂件.png')); } catch {}

  // Bubble msg box: left 15, top 60, width 720, height 264
  let bgCropped;
  if (isOptionalStrip) {
    bgCropped = await sharp(stripBuf).resize(720, 264, { fit: 'fill' }).png().toBuffer();
  } else {
    // Scale cover to width=720 (height = 720 * 1278 / 957 = 961.5 -> 962), crop 264 at bubbleY%
    const scaledH = Math.round(720 * 1278 / 957);
    const maxTop = scaledH - 264;
    const cropTop = Math.round(maxTop * Math.max(0, Math.min(100, bubbleY)) / 100);
    bgCropped = await sharp(stripBuf)
      .resize(720, scaledH, { fit: 'fill' })
      .extract({ left: 0, top: cropTop, width: 720, height: 264 })
      .png()
      .toBuffer();
  }

  // Blend bgCropped at 0.72 opacity onto #f79e41, then overlay left-to-right orange fade + round corners
  const bgData = await sharp(bgCropped).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < bgData.length; i += 4) {
    bgData[i + 3] = Math.round(bgData[i + 3] * 0.72);
  }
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

  const msgBox = await sharp({
    create: { width: 720, height: 264, channels: 4, background: '#f79e41' }
  })
    .composite([
      { input: bgFaded, left: 0, top: 0 },
      { input: overlayGradSvg, left: 0, top: 0 },
      { input: roundMask, blend: 'dest-in' }
    ])
    .png()
    .toBuffer();

  const chatUiSvg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <!-- Red packet mini icon at x=59, y=115, w=88, h=111 -->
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

export async function buildShowcase(items, outPath, { header, subtitle } = {}) {
  const colW = 540;
  const gap = 36;
  const pad = 44;
  const packetH = Math.round(colW * 1746 / 1053); // 895
  const chatH = Math.round(colW * 384 / 735);     // 282
  const headerH = 96;
  const labelH = 74;
  const totalW = pad * 2 + items.length * colW + (items.length - 1) * gap;
  const totalH = pad + headerH + packetH + 28 + chatH + labelH + pad;

  const hText = header || '微信异形红包系列试装预览（Nano Banana 3 + wechat-hongbao）';
  const sText = subtitle || '上排：拆红包页（封面图 + 封面挂件）  ·  下排：聊天气泡（气泡挂件）  ·  全部通过 pack.mjs verify 像素与体积校验';
  const composites = [];
  const headerSvg = Buffer.from(`<svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#f5f0e8"/>
    <text x="${totalW / 2}" y="72" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="42" font-weight="600" fill="#2e2721">${hText}</text>
    <text x="${totalW / 2}" y="114" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="22" fill="#746b62">${sText}</text>
  </svg>`);
  composites.push({ input: headerSvg, left: 0, top: 0 });

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x = pad + i * (colW + gap);
    const pkt = await renderPacketPng(it.dir, { wishes: it.wishes });
    const pktSmall = await sharp(pkt).resize(colW, packetH).png().toBuffer();
    const cht = await renderChatPng(it.dir, it.bubbleY ?? 50);
    const chtSmall = await sharp(cht).resize(colW, chatH).png().toBuffer();

    // Save individual preview PNGs too
    await writeFile(join(it.dir, 'preview-packet.png'), pkt);
    await writeFile(join(it.dir, 'preview-chat.png'), cht);

    composites.push({ input: pktSmall, left: x, top: pad + headerH });
    composites.push({ input: chtSmall, left: x, top: pad + headerH + packetH + 28 });

    const lblSvg = Buffer.from(`<svg width="${colW}" height="${labelH}" xmlns="http://www.w3.org/2000/svg">
      <text x="${colW / 2}" y="36" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="28" font-weight="600" fill="#2e2721">${it.title}</text>
      <text x="${colW / 2}" y="66" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="19" fill="#7c6c5c">${it.subtitle}</text>
    </svg>`);
    composites.push({ input: lblSvg, left: x, top: pad + headerH + packetH + 28 + chatH });
  }

  await sharp({ create: { width: totalW, height: totalH, channels: 4, background: '#f5f0e8' } })
    .composite(composites)
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(outPath);
  console.log('Saved showcase:', outPath, `${totalW}x${totalH}`);
}

if (process.argv[1] && process.argv[1].endsWith('render_showcase.mjs') && process.argv[2]) {
  const cfg = JSON.parse(await readFile(process.argv[2], 'utf8'));
  await buildShowcase(cfg.items, cfg.out, { header: cfg.header, subtitle: cfg.subtitle });
}
