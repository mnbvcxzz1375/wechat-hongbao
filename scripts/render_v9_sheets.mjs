#!/usr/bin/env node
// Renders 3 crisp showcase sheets for the 12 v9.0 Zero-Box Wild Asymmetrical + Rich-Background styles:
//   1. series/showcase-v9-wild1.jpg  (6 Full-Permission v9-01..v9-06)
//   2. series/showcase-v9-wild2.jpg  (6 Full-Permission v9-07..v9-12)
//   3. series/showcase-v9-dual-wild.jpg (4 iconic styles side-by-side: FP packet + organic chat bubble + Ordinary-User SI!)
import { readFileSync } from 'node:fs';
import sharp from '../wechat-hongbao/node_modules/sharp/lib/index.js';

const V9 = JSON.parse(readFileSync('scripts/styles_v9_12.json', 'utf8'));

async function makeRowSheet(items, outPath, headerText) {
  const cols = items.length;
  const cw = 330, ch = 547, pad = 22, topH = 82, lblH = 54;
  const W = pad + cols * (cw + pad);
  const H = topH + ch + lblH + pad;
  const layers = [];
  const labelSvgParts = [
    `<rect width="${W}" height="${H}" fill="#f6f1e9"/>`,
    `<text x="${W / 2}" y="50" text-anchor="middle" font-size="30" font-weight="700" fill="#7c1d13" font-family="PingFang SC, Microsoft YaHei, sans-serif">${headerText}</text>`
  ];
  for (let i = 0; i < cols; i++) {
    const it = items[i];
    const x = pad + i * (cw + pad);
    const pkt = await sharp(`series/${it.id}/audit/audit-packet.png`).resize(cw, ch, { fit: 'contain', background: '#f6f1e9' }).png().toBuffer();
    layers.push({ input: pkt, left: x, top: topH });
    labelSvgParts.push(
      `<text x="${x + cw / 2}" y="${topH + ch + 28}" text-anchor="middle" font-size="18" font-weight="700" fill="#2c2119" font-family="PingFang SC, Microsoft YaHei, sans-serif">${it.title}</text>`,
      `<text x="${x + cw / 2}" y="${topH + ch + 48}" text-anchor="middle" font-size="13" fill="#7b6859" font-family="PingFang SC, Microsoft YaHei, sans-serif">${it.style}</text>`
    );
  }
  const bg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${labelSvgParts.join('')}</svg>`);
  await sharp(bg).composite(layers).jpeg({ quality: 90, mozjpeg: true }).toFile(outPath);
  console.log('Wrote', outPath);
}

async function makeDualSheet(ids, outPath) {
  const map = new Map(V9.map(x => [x.id, x]));
  const items = ids.map(id => map.get(id)).filter(Boolean);
  const cols = items.length;
  const pktW = 240, pktH = 398, gap = 12, cardW = pktW * 2 + gap + 28, cardH = pktH + 178, pad = 20, topH = 82;
  const W = pad + cols * (cardW + pad);
  const H = topH + cardH + pad;
  const layers = [];
  const svgParts = [
    `<rect width="${W}" height="${H}" fill="#f4efe6"/>`,
    `<text x="${W / 2}" y="50" text-anchor="middle" font-size="28" font-weight="700" fill="#7c1d13" font-family="PingFang SC, Microsoft YaHei, sans-serif">v9.0 无框狂野破边 · 双权限 1:1 对照 + 非盒子有机气泡挂件实拍</text>`
  ];
  for (let i = 0; i < cols; i++) {
    const it = items[i];
    const cx = pad + i * (cardW + pad);
    const cy = topH;
    svgParts.push(
      `<rect x="${cx}" y="${cy}" width="${cardW}" height="${cardH}" rx="18" fill="#fdfaf5" stroke="#e4c7b0" stroke-width="2"/>`,
      `<text x="${cx + cardW / 2}" y="${cy + 30}" text-anchor="middle" font-size="18" font-weight="700" fill="#2c2119" font-family="PingFang SC, sans-serif">${it.title}</text>`,
      `<text x="${cx + 14 + pktW / 2}" y="${cy + 52}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#8f2618" font-family="PingFang SC, sans-serif">🔓 完整权限 · 无框真破边</text>`,
      `<text x="${cx + 14 + pktW + gap + pktW / 2}" y="${cy + 52}" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1c3d6e" font-family="PingFang SC, sans-serif">📱 普通用户 · 单图拟破边</text>`
    );
    const fpPkt = await sharp(`series/${it.id}/audit/audit-packet.png`).resize(pktW, pktH, { fit: 'contain', background: '#fdfaf5' }).png().toBuffer();
    const siPkt = await sharp(`series/${it.id}-si/audit/audit-packet.png`).resize(pktW, pktH, { fit: 'contain', background: '#fdfaf5' }).png().toBuffer();
    const chatH = 104, chatW = Math.round(chatH * 735 / 384);
    const fpChat = await sharp(`series/${it.id}/audit/audit-chat.png`).resize(chatW, chatH, { fit: 'contain', background: '#fdfaf5' }).png().toBuffer();
    const siChat = await sharp(`series/${it.id}-si/audit/audit-chat.png`).resize(chatW, chatH, { fit: 'contain', background: '#fdfaf5' }).png().toBuffer();
    layers.push(
      { input: fpPkt, left: cx + 14, top: cy + 62 },
      { input: siPkt, left: cx + 14 + pktW + gap, top: cy + 62 },
      { input: fpChat, left: cx + 14 + Math.round((pktW - chatW) / 2), top: cy + 62 + pktH + 8 },
      { input: siChat, left: cx + 14 + pktW + gap + Math.round((pktW - chatW) / 2), top: cy + 62 + pktH + 8 }
    );
  }
  const bg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${svgParts.join('')}</svg>`);
  await sharp(bg).composite(layers).jpeg({ quality: 90, mozjpeg: true }).toFile(outPath);
  console.log('Wrote', outPath);
}

await makeRowSheet(V9.slice(0, 6), 'series/showcase-v9-wild1.jpg', 'v9.0 无框狂野破边 + 丰富主题背景（第 1 组 · 01–06 完整权限三件套）');
await makeRowSheet(V9.slice(6, 12), 'series/showcase-v9-wild2.jpg', 'v9.0 无框狂野破边 + 丰富主题背景（第 2 组 · 07–12 完整权限三件套）');
await makeDualSheet(['v9-02-melting-gelato', 'v9-03-dragon-coil', 'v9-07-cat-climbing', 'v9-10-wave-koi-splash'], 'series/showcase-v9-dual-wild.jpg');
