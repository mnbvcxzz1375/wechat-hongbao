#!/usr/bin/env node
// Pure-JS Zero-Dependency Adobe Photoshop (.psd v1) Multi-Layer Writer (RGB 8-bit, PackBits RLE, Unicode Layer Names)
// Generates genuine multi-layer PSDs openable in Photoshop, Photopea, Affinity Photo, GIMP, and macOS Preview,
// tailored for WeChat Red Packet Open Platform ("证明材料" / layer editing).
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

// Standard Macintosh PackBits RLE encoder (used by Adobe PSD compression=1)
export function packBitsRow(row) {
  const n = row.length;
  const out = [];
  let i = 0;
  while (i < n) {
    // Check run of identical bytes (min length 3)
    let run = 1;
    while (i + run < n && run < 128 && row[i + run] === row[i]) run++;
    if (run >= 3) {
      out.push((257 - run) & 0xff, row[i]);
      i += run;
    } else {
      const start = i;
      let lit = 0;
      while (i < n && lit < 128) {
        if (i + 2 < n && row[i] === row[i + 1] && row[i] === row[i + 2]) break;
        i++;
        lit++;
      }
      out.push((lit - 1) & 0xff);
      for (let k = start; k < start + lit; k++) out.push(row[k]);
    }
  }
  return Uint8Array.from(out);
}

function encodeChannelRLE(plane, w, h) {
  const rowCounts = new Uint16Array(h);
  const rows = [];
  let total = 0;
  for (let y = 0; y < h; y++) {
    const enc = packBitsRow(plane.subarray(y * w, (y + 1) * w));
    rowCounts[y] = enc.length;
    rows.push(enc);
    total += enc.length;
  }
  // 2 bytes compression (=1) + h*2 bytes row lengths + compressed scanlines
  const buf = new Uint8Array(2 + h * 2 + total);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, 1, false);
  for (let y = 0; y < h; y++) dv.setUint16(2 + y * 2, rowCounts[y], false);
  let off = 2 + h * 2;
  for (const r of rows) { buf.set(r, off); off += r.length; }
  return buf;
}

function asciiBytes(str) {
  const b = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i) & 0x7f;
  return b;
}

function buildLuniBlock(unicodeName) {
  // Additional Layer Information: '8BIM' + 'luni' + len + uint32 charCount + UTF-16BE chars (padded to multiple of 4)
  const chars = [...unicodeName];
  const utf16Len = chars.length * 2;
  const rawBodyLen = 4 + utf16Len;
  const paddedBodyLen = (rawBodyLen + 3) & ~3;
  const out = new Uint8Array(12 + paddedBodyLen);
  const dv = new DataView(out.buffer);
  out.set(asciiBytes('8BIMluni'), 0);
  dv.setUint32(8, paddedBodyLen, false);
  dv.setUint32(12, chars.length, false);
  let off = 16;
  for (const ch of chars) {
    dv.setUint16(off, ch.charCodeAt(0), false);
    off += 2;
  }
  return out;
}

function buildPascalName4(name) {
  const clean = name.replace(/[^\x20-\x7e]/g, '_').slice(0, 31) || 'Layer';
  const rawLen = 1 + clean.length;
  const padLen = (rawLen + 3) & ~3;
  const out = new Uint8Array(padLen);
  out[0] = clean.length;
  out.set(asciiBytes(clean), 1);
  return out;
}

function buildResolutionResource(dpi = 72) {
  // Resource 0x03ED (1005) ResolutionInfo: 16 bytes
  const body = new Uint8Array(16);
  const dv = new DataView(body.buffer);
  dv.setUint32(0, dpi << 16, false); // hRes fixed 16.16
  dv.setUint16(4, 1, false);         // hResUnit = pixels per inch
  dv.setUint16(6, 1, false);         // widthUnit = inches
  dv.setUint32(8, dpi << 16, false); // vRes fixed 16.16
  dv.setUint16(12, 1, false);        // vResUnit = pixels per inch
  dv.setUint16(14, 1, false);        // heightUnit = inches
  // Header: '8BIM' (4) + id 0x03ED (2) + empty pascal name padded to even (2: 0x00,0x00) + size (4) + body (16) = 28 bytes
  const res = new Uint8Array(28);
  const rdv = new DataView(res.buffer);
  res.set(asciiBytes('8BIM'), 0);
  rdv.setUint16(4, 0x03ed, false);
  rdv.setUint16(6, 0, false);
  rdv.setUint32(8, 16, false);
  res.set(body, 12);
  return res;
}

function concatBytes(chunks) {
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  return out;
}

/**
 * Encode raw RGBA layers + flattened RGB composite into a standard Adobe PSD v1 buffer.
 * @param {object} opts
 * @param {number} opts.width Canvas width
 * @param {number} opts.height Canvas height
 * @param {Array<{name:string, asciiName?:string, left:number, top:number, width:number, height:number, rgba:Uint8Array, visible?:boolean, opacity?:number}>} opts.layers Bottom-to-top layer array
 * @param {Uint8Array} opts.compositeRgb Flattened width*height*3 RGB preview buffer
 */
export function encodePsdV1({ width, height, layers, compositeRgb }) {
  // 1. Header (26 bytes)
  const header = new Uint8Array(26);
  const hdv = new DataView(header.buffer);
  header.set(asciiBytes('8BPS'), 0);
  hdv.setUint16(4, 1, false);      // version 1
  hdv.setUint16(12, 3, false);     // 3 channels (RGB) in merged composite image
  hdv.setUint32(14, height, false);
  hdv.setUint32(18, width, false);
  hdv.setUint16(22, 8, false);     // 8-bit depth
  hdv.setUint16(24, 3, false);     // RGB color mode

  // 2. Color Mode Data (4 bytes = 0)
  const colorMode = new Uint8Array(4);

  // 3. Image Resources Section (ResolutionInfo 72 DPI)
  const resBody = buildResolutionResource(72);
  const resLen = new Uint8Array(4);
  new DataView(resLen.buffer).setUint32(0, resBody.length, false);

  // 4. Layer Records & Channel Image Data
  const recordChunks = [];
  const channelChunks = [];
  for (const layer of layers) {
    const lw = layer.width, lh = layer.height, px = lw * lh;
    const r = new Uint8Array(px), g = new Uint8Array(px), b = new Uint8Array(px), a = new Uint8Array(px);
    const src = layer.rgba;
    for (let i = 0; i < px; i++) {
      const o = i * 4;
      r[i] = src[o]; g[i] = src[o + 1]; b[i] = src[o + 2]; a[i] = src[o + 3];
    }
    const chOrder = [
      [-1, encodeChannelRLE(a, lw, lh)],
      [0,  encodeChannelRLE(r, lw, lh)],
      [1,  encodeChannelRLE(g, lw, lh)],
      [2,  encodeChannelRLE(b, lw, lh)]
    ];

    const pascal = buildPascalName4(layer.asciiName || layer.name);
    const luni = buildLuniBlock(layer.name);
    const extraLen = 4 + 4 + pascal.length + luni.length;

    // Fixed part before extra: 16 (rect) + 2 (chCount) + 4*6 (chInfo) + 12 (8BIM/norm/op/clip/flag/pad) + 4 (extraLen) = 58 bytes
    const rec = new Uint8Array(58 + extraLen);
    const rdv = new DataView(rec.buffer);
    rdv.setInt32(0, layer.top, false);
    rdv.setInt32(4, layer.left, false);
    rdv.setInt32(8, layer.top + lh, false);
    rdv.setInt32(12, layer.left + lw, false);
    rdv.setUint16(16, 4, false);
    let off = 18;
    for (const [chId, chBuf] of chOrder) {
      rdv.setInt16(off, chId, false);
      rdv.setUint32(off + 2, chBuf.length, false);
      off += 6;
      channelChunks.push(chBuf);
    }
    rec.set(asciiBytes('8BIMnorm'), off); off += 8;
    rec[off++] = layer.opacity ?? 255;
    rec[off++] = 0; // clipping
    rec[off++] = layer.visible === false ? 0x02 : 0x00; // bit 1 = hidden
    rec[off++] = 0; // filler
    rdv.setUint32(off, extraLen, false); off += 4;
    rdv.setUint32(off, 0, false); off += 4; // layer mask data = 0
    rdv.setUint32(off, 0, false); off += 4; // layer blending ranges = 0
    rec.set(pascal, off); off += pascal.length;
    rec.set(luni, off);
    recordChunks.push(rec);
  }

  const countBuf = new Uint8Array(2);
  new DataView(countBuf.buffer).setInt16(0, layers.length, false);
  let layerInfoBody = concatBytes([countBuf, ...recordChunks, ...channelChunks]);
  if (layerInfoBody.length % 2 === 1) layerInfoBody = concatBytes([layerInfoBody, new Uint8Array(1)]);

  const layerInfoLen = new Uint8Array(4);
  new DataView(layerInfoLen.buffer).setUint32(0, layerInfoBody.length, false);
  const globalMask = new Uint8Array(4); // length = 0

  let lmiBody = concatBytes([layerInfoLen, layerInfoBody, globalMask]);
  if (lmiBody.length % 2 === 1) lmiBody = concatBytes([lmiBody, new Uint8Array(1)]);
  const lmiLen = new Uint8Array(4);
  new DataView(lmiLen.buffer).setUint32(0, lmiBody.length, false);

  // 5. Merged Image Data (RGB planar PackBits RLE)
  const totalPx = width * height;
  const planes = [new Uint8Array(totalPx), new Uint8Array(totalPx), new Uint8Array(totalPx)];
  for (let i = 0; i < totalPx; i++) {
    planes[0][i] = compositeRgb[i * 3];
    planes[1][i] = compositeRgb[i * 3 + 1];
    planes[2][i] = compositeRgb[i * 3 + 2];
  }
  const compRows = [];
  const compCounts = new Uint16Array(height * 3);
  let ci = 0;
  for (let c = 0; c < 3; c++) {
    for (let y = 0; y < height; y++) {
      const enc = packBitsRow(planes[c].subarray(y * width, (y + 1) * width));
      compCounts[ci++] = enc.length;
      compRows.push(enc);
    }
  }
  const compHeader = new Uint8Array(2 + compCounts.length * 2);
  const cdv = new DataView(compHeader.buffer);
  cdv.setUint16(0, 1, false); // RLE
  for (let i = 0; i < compCounts.length; i++) cdv.setUint16(2 + i * 2, compCounts[i], false);

  return concatBytes([
    header, colorMode, resLen, resBody, lmiLen, lmiBody, compHeader, ...compRows
  ]);
}

/**
 * Generate a full-resolution WeChat Red Packet multi-layer PSD (1053x1746) from upload assets.
 * Layers (bottom -> top):
 *   1. 01_红包底袋参考 (957x1584 @ 48,114 — official #f45644 vermilion rounded pocket)
 *   2. 02_封面图_957x1278 (957x1278 @ 48,114 — Cover image clipped with official lower ellipse curve)
 *   3. 03_封面挂件_1053x1746 (1053x1746 @ 0,0 — Transparent breakout pendant layer, if provided)
 *   4. 04_气泡底图_720x264 (720x264 @ 166,1410 — Optional chat strip layer, hidden by default)
 *   5. 05_气泡挂件_480x384 (480x384 @ 286,1330 — Transparent chat bubble pendant layer, hidden by default)
 */
export async function buildWeChatPsd({ coverBuf, pendantBuf = null, bubbleBuf = null, bubbleBgBuf = null }) {
  const W = 1053, H = 1746;

  // Layer 1: Official WeChat rounded red pocket reference (957x1584 at 48,114)
  const pocketSvg = Buffer.from(`<svg width="957" height="1584" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="957" height="1584" rx="32" ry="32" fill="#f45644"/>
  </svg>`);
  const pocketRgba = await sharp(pocketSvg).ensureAlpha().raw().toBuffer();

  // Layer 2: Cover image (957x1278 at 48,114) — kept FULL rectangular 957x1278 in the layer for clean editing!
  const coverRgba = await sharp(coverBuf).resize(957, 1278, { fit: 'cover' }).toColourspace('srgb').ensureAlpha().raw().toBuffer();

  const layers = [
    { name: '01_红包底袋参考', asciiName: '01_RedPocket_Ref', left: 48, top: 114, width: 957, height: 1584, rgba: new Uint8Array(pocketRgba), visible: true },
    { name: '02_封面图_957x1278', asciiName: '02_Cover_957x1278', left: 48, top: 114, width: 957, height: 1278, rgba: new Uint8Array(coverRgba), visible: true }
  ];

  // Build visible composite preview (white backdrop + rounded red pocket + arc-clipped cover + pendant)
  const coverMaskSvg = Buffer.from(`<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="c"><rect x="0" y="0" width="957" height="1584" rx="32" ry="32"/></clipPath></defs>
    <g clip-path="url(#c)"><ellipse cx="478.5" cy="0" rx="1119.69" ry="1278" fill="#fff"/></g>
  </svg>`);
  const clippedCoverPng = await sharp(coverBuf)
    .resize(957, 1278, { fit: 'cover' }).ensureAlpha()
    .composite([{ input: coverMaskSvg, blend: 'dest-in' }])
    .png().toBuffer();

  const compOps = [
    { input: pocketSvg, left: 48, top: 114 },
    { input: clippedCoverPng, left: 48, top: 114 }
  ];

  if (pendantBuf) {
    const pendRgba = await sharp(pendantBuf).resize(W, H, { fit: 'fill' }).toColourspace('srgb').ensureAlpha().raw().toBuffer();
    layers.push({ name: '03_封面挂件_1053x1746', asciiName: '03_Pendant_1053x1746', left: 0, top: 0, width: W, height: H, rgba: new Uint8Array(pendRgba), visible: true });
    compOps.push({ input: await sharp(pendantBuf).resize(W, H, { fit: 'fill' }).png().toBuffer(), left: 0, top: 0 });
  }

  if (bubbleBgBuf) {
    const bgRgba = await sharp(bubbleBgBuf).resize(720, 264, { fit: 'cover' }).toColourspace('srgb').ensureAlpha().raw().toBuffer();
    layers.push({ name: '04_气泡底图_720x264', asciiName: '04_BubbleBg_720x264', left: 166, top: 1410, width: 720, height: 264, rgba: new Uint8Array(bgRgba), visible: false });
  }

  if (bubbleBuf) {
    const bubRgba = await sharp(bubbleBuf).resize(480, 384, { fit: 'fill' }).toColourspace('srgb').ensureAlpha().raw().toBuffer();
    layers.push({ name: '05_气泡挂件_480x384', asciiName: '05_Bubble_480x384', left: 286, top: 1330, width: 480, height: 384, rgba: new Uint8Array(bubRgba), visible: false });
  }

  const compositeRgb = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 248, g: 245, b: 240 } } })
    .composite(compOps)
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer();

  return encodePsdV1({ width: W, height: H, layers, compositeRgb: new Uint8Array(compositeRgb) });
}

/**
 * Generate the official optional 720x264 chat bubble background JPEG from Cover + preferred vertical framing (bubbleY: 0..100).
 */
export async function buildBubbleBackground(coverBuf, bubbleY = 44) {
  const meta = await sharp(coverBuf).metadata();
  const cw = meta.width || 957, ch = meta.height || 1278;
  const cropH = Math.min(ch, Math.round(cw * (264 / 720))); // ~351px high strip matching 720:264 aspect
  const pct = Math.max(0, Math.min(100, Number.isFinite(bubbleY) ? bubbleY : 44));
  const top = Math.max(0, Math.min(ch - cropH, Math.round((ch - cropH) * (pct / 100))));
  return await sharp(coverBuf)
    .extract({ left: 0, top, width: cw, height: cropH })
    .resize(720, 264, { fit: 'fill' })
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
}

// CLI: node scripts/psd.mjs <uploadDir> <outPsdPath> [bubbleY]
if (process.argv[1] && process.argv[1].endsWith('psd.mjs') && process.argv[2]) {
  const [uploadDir, outPsd, bubbleYArg] = process.argv.slice(2);
  const readOpt = async (p) => { try { return await readFile(p); } catch { return null; } };
  const coverBuf = await readFile(`${uploadDir}/封面图.jpg`);
  const pendantBuf = await readOpt(`${uploadDir}/封面挂件.png`);
  const bubbleBuf = await readOpt(`${uploadDir}/气泡挂件.png`);
  const bubbleBgBuf = await buildBubbleBackground(coverBuf, Number(bubbleYArg ?? 44));
  const psdBytes = await buildWeChatPsd({ coverBuf, pendantBuf, bubbleBuf, bubbleBgBuf });
  await mkdir(dirname(outPsd), { recursive: true });
  await writeFile(outPsd, psdBytes);
  console.log(JSON.stringify({ outPsd, bytes: psdBytes.length, layers: 2 + (pendantBuf ? 1 : 0) + (bubbleBgBuf ? 1 : 0) + (bubbleBuf ? 1 : 0) }));
}
