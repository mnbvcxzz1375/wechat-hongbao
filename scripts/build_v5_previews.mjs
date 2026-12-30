#!/usr/bin/env node
// Renders side-by-side Input -> Output showcase contact sheets (showing real input source badge + packet + chat bubble).
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';
import { readFile } from 'node:fs/promises';
import { renderPacketPng, renderChatPng } from './render_showcase.mjs';

export async function buildIOShowcase(items, outPath, { header, subtitle } = {}) {
  const colW = 540, gap = 36, pad = 44;
  const ioBarH = 112;
  const packetH = Math.round(colW * 1746 / 1053); // 895
  const chatH = Math.round(colW * 384 / 735);     // 282
  const headerH = 104, labelH = 76;
  const totalW = pad * 2 + items.length * colW + (items.length - 1) * gap;
  const totalH = pad + headerH + ioBarH + 16 + packetH + 24 + chatH + labelH + pad;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
  const composites = [];
  composites.push({
    input: Buffer.from(`<svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#f4efe6"/>
      <text x="${totalW / 2}" y="70" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="40" font-weight="600" fill="#2b231d">${esc(header || '微信红包封面 v5.0 输入→输出对比')}</text>
      <text x="${totalW / 2}" y="114" text-anchor="middle" font-family="PingFang SC, Hiragino Sans GB, sans-serif" font-size="21" fill="#70655b">${esc(subtitle || '100% AI 深度新春艺术融合 · 零贴纸 · 严格区分普通用户单图与完整权限三件套')}</text>
    </svg>`),
    left: 0, top: 0
  });

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x = pad + i * (colW + gap);
    const y0 = pad + headerH;

    // Input bar card
    const barSvg = Buffer.from(`<svg width="${colW}" height="${ioBarH}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${colW}" height="${ioBarH}" rx="18" fill="#fdfaf5" stroke="#dfd3c2" stroke-width="2"/>
      <text x="${it.input ? 120 : 28}" y="44" font-family="PingFang SC, sans-serif" font-size="18" fill="#8b7b6b">${it.input ? '输入实拍 / 名画原图' : '原创主题创意驱动'}</text>
      <text x="${it.input ? 120 : 28}" y="78" font-family="PingFang SC, sans-serif" font-size="24" font-weight="600" fill="#2e241d">${esc(it.inputLabel || '')}</text>
      <text x="${colW - 28}" y="68" text-anchor="end" font-family="PingFang SC, sans-serif" font-size="28" font-weight="700" fill="#c4452b">→</text>
    </svg>`);
    composites.push({ input: barSvg, left: x, top: y0 });

    if (it.input) {
      const thumb = await sharp(it.input).rotate().resize(88, 88, { fit: 'cover' }).flatten({ background: '#fff' }).png().toBuffer();
      const roundM = Buffer.from(`<svg width="88" height="88"><rect width="88" height="88" rx="12" fill="#fff"/></svg>`);
      const thumbR = await sharp(thumb).ensureAlpha().composite([{ input: roundM, blend: 'dest-in' }]).png().toBuffer();
      composites.push({ input: thumbR, left: x + 14, top: y0 + 12 });
    }

    const pkt = await renderPacketPng(it.dir, { wishes: it.wishes });
    const pktSmall = await sharp(pkt).resize(colW, packetH).png().toBuffer();
    const cht = await renderChatPng(it.dir, it.bubbleY ?? 55);
    const chtSmall = await sharp(cht).resize(colW, chatH).png().toBuffer();

    composites.push({ input: pktSmall, left: x, top: y0 + ioBarH + 16 });
    composites.push({ input: chtSmall, left: x, top: y0 + ioBarH + 16 + packetH + 24 });

    const lblSvg = Buffer.from(`<svg width="${colW}" height="${labelH}" xmlns="http://www.w3.org/2000/svg">
      <text x="${colW / 2}" y="34" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="27" font-weight="600" fill="#2b231d">${esc(it.title)}</text>
      <text x="${colW / 2}" y="64" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="19" fill="#7c6c5c">${esc(it.subtitle)}</text>
    </svg>`);
    composites.push({ input: lblSvg, left: x, top: y0 + ioBarH + 16 + packetH + 24 + chatH });
  }

  await sharp({ create: { width: totalW, height: totalH, channels: 4, background: '#f4efe6' } })
    .composite(composites)
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(outPath);
  console.log('Saved IO showcase:', outPath, `${totalW}x${totalH}`);
}

if (process.argv[1] && process.argv[1].endsWith('build_v5_previews.mjs') && process.argv[2]) {
  const cfg = JSON.parse(await readFile(process.argv[2], 'utf8'));
  await buildIOShowcase(cfg.items, cfg.out, { header: cfg.header, subtitle: cfg.subtitle });
}
