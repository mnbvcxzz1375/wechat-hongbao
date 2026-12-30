#!/usr/bin/env node
// Border-seeded alpha cutout + anti-aliased edge color decontamination for solid-backdrop art.
// Usage: node scripts/cutout.mjs <input> <output.png> [--bg-color=#ffffff] [--bg-dist=26] [--aa-dist=82] [--clear-top-holes=0] [--max-hole-area=240]
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function parseHexColor(hex = '#ffffff') {
  const h = hex.replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error('无效背景色: ' + hex);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export async function extractAlpha(inputPath, outputPath, opts = {}) {
  const bgRgb = parseHexColor(opts.bgColor ?? '#ffffff');
  const isWhiteBg = bgRgb[0] >= 245 && bgRgb[1] >= 245 && bgRgb[2] >= 245;
  const bgDist = Number(opts.bgDist ?? 26);
  const aaDist = Number(opts.aaDist ?? 84);
  const topHoleRatio = Number(opts.clearTopHoles ?? 0);
  const maxHoleArea = Number(opts.maxHoleArea ?? 240);

  const { data, info } = await sharp(inputPath, { limitInputPixels: 60000000 })
    .rotate()
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width: W, height: H } = info;
  const N = W * H;

  const distBg = (idx) => {
    const o = idx * 4;
    return Math.hypot(data[o] - bgRgb[0], data[o + 1] - bgRgb[1], data[o + 2] - bgRgb[2]);
  };
  const chroma = (idx) => {
    const o = idx * 4;
    return Math.max(data[o], data[o + 1], data[o + 2]) - Math.min(data[o], data[o + 1], data[o + 2]);
  };

  // 1. Border-seeded BFS for exterior backdrop
  const bg = new Uint8Array(N);
  const queue = new Int32Array(N);
  let head = 0, tail = 0;

  const trySeed = (x, y) => {
    const idx = y * W + x;
    if (!bg[idx] && distBg(idx) <= bgDist) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < W; x++) { trySeed(x, 0); trySeed(x, H - 1); }
  for (let y = 0; y < H; y++) { trySeed(0, y); trySeed(W - 1, y); }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % W, y = (cur - x) / W;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < W) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < H) trySeed(x, y + 1);
  }

  // 2. Safe top-hole cleanup (e.g., inside red Chinese knot loops without punching cream steam puffs!)
  let clearedHoles = 0;
  if (topHoleRatio > 0) {
    const maxY = Math.round(H * topHoleRatio);
    const holeDist = bgDist * 0.72;
    const visited = new Uint8Array(N);
    for (let y = 0; y < maxY; y++) {
      for (let x = 0; x < W; x++) {
        const start = y * W + x;
        if (bg[start] || visited[start] || distBg(start) > holeDist) continue;
        if (isWhiteBg && chroma(start) > 10) continue; // ignore warm cream highlights
        const comp = [];
        let qh = 0, touchesBelow = false, borderSum = 0, borderCnt = 0;
        visited[start] = 1;
        comp.push(start);
        while (qh < comp.length) {
          const c = comp[qh++];
          const cx = c % W, cy = (c - cx) / W;
          if (cy >= maxY) touchesBelow = true;
          const nbrs = [];
          if (cx > 0) nbrs.push(c - 1);
          if (cx + 1 < W) nbrs.push(c + 1);
          if (cy > 0) nbrs.push(c - W);
          if (cy + 1 < H) nbrs.push(c + W);
          for (const nb of nbrs) {
            if (bg[nb]) continue;
            const d = distBg(nb);
            if (!visited[nb] && d <= holeDist && (!isWhiteBg || chroma(nb) <= 10)) {
              visited[nb] = 1;
              comp.push(nb);
            } else if (d > holeDist) {
              borderSum += d;
              borderCnt++;
            }
          }
        }
        // Measure foreground contrast 3px outside the enclosed white region to distinguish true holes (e.g. red knot) from cream steam highlights
        let hMinX = W, hMaxX = 0, hMinY = H, hMaxY = 0;
        const inComp = new Set(comp);
        for (const c of comp) {
          const cx = c % W, cy = (c - cx) / W;
          if (cx < hMinX) hMinX = cx; if (cx > hMaxX) hMaxX = cx;
          if (cy < hMinY) hMinY = cy; if (cy > hMaxY) hMaxY = cy;
        }
        let ringSum = 0, ringCnt = 0;
        for (let ry = Math.max(0, hMinY - 4); ry <= Math.min(H - 1, hMaxY + 4); ry++) {
          for (let rx = Math.max(0, hMinX - 4); rx <= Math.min(W - 1, hMaxX + 4); rx++) {
            const ri = ry * W + rx;
            if (inComp.has(ri) || bg[ri]) continue;
            // Only sample outer shell ~2..4px outside bounding edges
            if (rx >= hMinX - 1 && rx <= hMaxX + 1 && ry >= hMinY - 1 && ry <= hMaxY + 1) continue;
            ringSum += distBg(ri);
            ringCnt++;
          }
        }
        const meanOuterDist = ringCnt ? ringSum / ringCnt : 0;
        if (!touchesBelow && comp.length <= maxHoleArea && meanOuterDist >= 110) {
          for (const c of comp) bg[c] = 1;
          clearedHoles++;
        }
      }
    }
  }

  // 3. Two-ring boundary identification for anti-aliasing + color decontamination
  const distToBg = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (bg[idx]) continue;
      let adj = false;
      for (let dy = -1; dy <= 1 && !adj; dy++) {
        for (let dx = -1; dx <= 1 && !adj; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < W && ny >= 0 && ny < H && bg[ny * W + nx]) adj = true;
        }
      }
      if (adj) distToBg[idx] = 1;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (bg[idx] || distToBg[idx]) continue;
      let adj = false;
      for (let dy = -1; dy <= 1 && !adj; dy++) {
        for (let dx = -1; dx <= 1 && !adj; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < W && ny >= 0 && ny < H && distToBg[ny * W + nx] === 1) adj = true;
        }
      }
      if (adj) distToBg[idx] = 2;
    }
  }

  // 4. Write alpha & un-blend backdrop color from boundary pixels
  const out = Buffer.from(data);
  for (let idx = 0; idx < N; idx++) {
    const o = idx * 4;
    if (bg[idx]) {
      out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; out[o + 3] = 0;
      continue;
    }
    const ring = distToBg[idx];
    if (ring > 0) {
      const d = distBg(idx);
      const limit = ring === 1 ? aaDist : aaDist * 0.55;
      if (d < limit) {
        const a = Math.max(0, Math.min(1, (d - bgDist * 0.45) / (limit - bgDist * 0.45)));
        if (a <= 0.03) {
          out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; out[o + 3] = 0;
        } else {
          const safeA = Math.max(0.25, a);
          for (let c = 0; c < 3; c++) {
            const fg = (data[o + c] - (1 - a) * bgRgb[c]) / safeA;
            out[o + c] = Math.max(0, Math.min(255, Math.round(fg)));
          }
          out[o + 3] = Math.round(a * 255);
        }
      }
    }
  }

  const buf = await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
  if (outputPath) await writeFile(outputPath, buf);

  let minX = W, minY = H, maxX = -1, maxY = -1, clearPx = 0;
  for (let idx = 0; idx < N; idx++) {
    const a = out[idx * 4 + 3];
    if (a === 0) clearPx++;
    if (a >= 40) {
      const x = idx % W, y = (idx - x) / W;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  return {
    buffer: buf,
    size: [W, H],
    bbox: [minX, minY, bw, bh],
    aspectRatio: Number((bw / bh).toFixed(4)),
    clearRatio: Number((clearPx / N).toFixed(4)),
    clearedHoles
  };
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
  if (pos.length < 2) {
    console.error('用法: node scripts/cutout.mjs <输入图> <输出.png> [--bg-color=#ffffff] [--bg-dist=26] [--aa-dist=84] [--clear-top-holes=0] [--max-hole-area=240]');
    process.exit(1);
  }
  extractAlpha(pos[0], pos[1], {
    bgColor: flags['bg-color'],
    bgDist: flags['bg-dist'],
    aaDist: flags['aa-dist'],
    clearTopHoles: flags['clear-top-holes'],
    maxHoleArea: flags['max-hole-area']
  }).then(({ buffer, ...meta }) => console.log(JSON.stringify(meta, null, 2)))
    .catch(e => { console.error(e.message); process.exitCode = 1; });
}
