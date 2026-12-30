#!/usr/bin/env node
// v4.0 Zero-Frame 3D Floating Subject Pop-Out Engine for Full-Permission 3-Slot Covers (封面图 + 封面挂件 + 气泡挂件).
// Supports 4 classic themes + 8 radically divergent anti-cliché art universes (riso-pop, ink-xuan, woodblock, cyanotype, paper-cut, swiss-grid, vapor-vhs, velvet-luxury).
// Usage: node scripts/popout.mjs <inputImage> <outputDir> [--style=riso-pop|ink-xuan|woodblock|cyanotype|paper-cut|swiss-grid|vapor-vhs|velvet-luxury] [--theme=crimson|starlight|jade|velvet] [--bubble=peek|standee] [--peek-crop=0.56] [--subject-scale=1.08] [--subject-y=55]
import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { deliver, normalized } from './auto.mjs';
import { stylizeSubject } from './stylize.mjs';

const execFileAsync = promisify(execFile);
const __dir = dirname(fileURLToPath(import.meta.url));

export const THEMES = {
  crimson: {
    name: '绯红流金剧场', skyTop: '#240709', skyMid: '#5c1114', skyBot: '#c92920',
    glow: '#ffba52', rim: '#ffe4a3', matte: '#5c1114', cloudDark: '#7a1518', cloudLight: '#d93829'
  },
  starlight: {
    name: '星夜靛蓝浮光', skyTop: '#0c132b', skyMid: '#182852', skyBot: '#8f2529',
    glow: '#ffd67a', rim: '#fff0c2', matte: '#182852', cloudDark: '#1d3266', cloudLight: '#335291'
  },
  jade: {
    name: '青岚茶金雅境', skyTop: '#0b2421', skyMid: '#16453d', skyBot: '#992d26',
    glow: '#f5cb78', rim: '#fff2cf', matte: '#16453d', cloudDark: '#1c544a', cloudLight: '#2e7567'
  },
  velvet: {
    name: '绯樱梦境丝绒', skyTop: '#260b1c', skyMid: '#541736', skyBot: '#c92c34',
    glow: '#ffcadc', rim: '#ffeef4', matte: '#541736', cloudDark: '#6b1d42', cloudLight: '#a63258'
  }
};

export const POPOUT_STYLES = [
  'classic', 'riso-pop', 'ink-xuan', 'woodblock', 'cyanotype',
  'paper-cut', 'swiss-grid', 'vapor-vhs', 'velvet-luxury'
];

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
  const { width: W, height: H } = info;
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] >= threshold) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) throw new Error('未能提取出有效前景主体');
  return { minX, minY, width: maxX - minX + 1, height: maxY - minY + 1, imgW: W, imgH: H };
}

async function make3DLayers(subjectBuf, { rimColor = '#ffe4a3', rimWidth = 6, shadowOpacity = 0.52, hardShadow = false } = {}) {
  const { data, info } = await sharp(subjectBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const shadowRaw = Buffer.alloc(W * H * 4);
  const rimRgb = [parseInt(rimColor.slice(1, 3), 16), parseInt(rimColor.slice(3, 5), 16), parseInt(rimColor.slice(5, 7), 16)];
  const rimRaw = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const a = data[i * 4 + 3];
    if (!a) continue;
    shadowRaw[i * 4] = 16; shadowRaw[i * 4 + 1] = 5; shadowRaw[i * 4 + 2] = 8;
    shadowRaw[i * 4 + 3] = Math.round(a * shadowOpacity);
    rimRaw[i * 4] = rimRgb[0]; rimRaw[i * 4 + 1] = rimRgb[1]; rimRaw[i * 4 + 2] = rimRgb[2];
    rimRaw[i * 4 + 3] = a;
  }
  const pad = Math.max(24, rimWidth * 3);
  const shBase = sharp(shadowRaw, { raw: { width: W, height: H, channels: 4 } })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const shadow = await (hardShadow ? shBase.blur(2.5) : shBase.blur(14)).png().toBuffer();

  const rim = await sharp(rimRaw, { raw: { width: W, height: H, channels: 4 } })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(rimWidth).png().toBuffer();
  const rData = await sharp(rim).ensureAlpha().raw().toBuffer();
  for (let i = 3; i < rData.length; i += 4) rData[i] = Math.min(242, Math.round(rData[i] * (hardShadow ? 2.1 : 1.55)));
  const rimBoosted = await sharp(rData, { raw: { width: W + pad * 2, height: H + pad * 2, channels: 4 } }).png().toBuffer();
  return { shadow, rim: rimBoosted, pad, width: W, height: H };
}

function buildStageSvg(style, theme) {
  // Coordinates inside 1053x1746: pocket starts at (48, 114), size 957x1584 (cover is 957x1278 -> y=114..1392)
  if (style === 'riso-pop') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="rdots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="3" fill="#fff" fill-opacity="0.12"/></pattern></defs>
      <rect x="48" y="114" width="957" height="1584" fill="#142d6e"/>
      <rect x="48" y="114" width="957" height="1584" fill="url(#rdots)"/>
      <polygon points="48,720 1005,605 1005,1095 48,1200" fill="#ffd43b"/>
      <polygon points="48,748 1005,632 1005,1065 48,1170" fill="#fff5cc" opacity="0.62"/>
      <polygon points="48,680 280,655 230,722 48,745" fill="#ff473a"/>
      <polygon points="790,610 1005,585 1005,650 830,670" fill="#111"/>
      <path d="M48,1215 L170,1185 L310,1212 L460,1180 L620,1208 L780,1182 L1005,1208 L1005,1698 L48,1698 Z" fill="#f04a3a"/>
    </svg>`);
  }
  if (style === 'ink-xuan') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ixRed" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#f24938"/><stop offset="55%" stop-color="#c9241e"/><stop offset="100%" stop-color="#ff5e42"/>
        </linearGradient>
      </defs>
      <rect x="48" y="114" width="957" height="1584" fill="#181a1d"/>
      <path d="M48,1095 Q380,1010 610,835 T1005,695 L1005,835 Q680,955 470,1105 T48,1210 Z" fill="url(#ixRed)"/>
      <path d="M48,1075 Q390,990 615,820 T1005,680" fill="none" stroke="#e8e4dc" stroke-width="6" opacity="0.55" stroke-dasharray="140 28 50 20"/>
      <path d="M48,1235 Q310,1190 560,1225 T1005,1200 L1005,1698 L48,1698 Z" fill="#f04c3b"/>
    </svg>`);
  }
  if (style === 'woodblock') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <rect x="48" y="114" width="957" height="1584" fill="#171412"/>
      <rect x="82" y="610" width="889" height="635" fill="#f2e6cf" stroke="#d93b29" stroke-width="8"/>
      <circle cx="526" cy="915" r="245" fill="#d93b29"/>
      <circle cx="526" cy="915" r="220" fill="none" stroke="#f2e6cf" stroke-width="4" stroke-dasharray="14 10"/>
      <path d="M48,1180 Q220,1125 380,1180 T700,1180 T1005,1180 L1005,1698 L48,1698 Z" fill="#ec4938"/>
    </svg>`);
  }
  if (style === 'cyanotype') {
    const grid = [];
    for (let x = 108; x < 1005; x += 64) grid.push(`<line x1="${x}" y1="114" x2="${x}" y2="1320" stroke="#e8f0ff" stroke-width="1" opacity="0.1"/>`);
    for (let y = 178; y < 1320; y += 64) grid.push(`<line x1="48" y1="${y}" x2="1005" y2="${y}" stroke="#e8f0ff" stroke-width="1" opacity="0.1"/>`);
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="pcg" cx="50%" cy="55%" r="45%"><stop offset="0%" stop-color="#2a68ad"/><stop offset="60%" stop-color="#103266"/><stop offset="100%" stop-color="#07193a"/></radialGradient></defs>
      <rect x="48" y="114" width="957" height="1584" fill="url(#pcg)"/>
      ${grid.join('')}
      <circle cx="526" cy="925" r="320" fill="none" stroke="#eef4ff" stroke-width="2.5" opacity="0.62"/>
      <circle cx="526" cy="925" r="352" fill="none" stroke="#eef4ff" stroke-width="1.5" stroke-dasharray="8 12" opacity="0.45"/>
      <rect x="48" y="1220" width="957" height="478" fill="#eb493b"/>
      <line x1="48" y1="1220" x2="1005" y2="1220" stroke="#f5efe2" stroke-width="5"/>
    </svg>`);
  }
  if (style === 'paper-cut') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs><filter id="pcSh" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#140406" flood-opacity="0.65"/></filter></defs>
      <rect x="48" y="114" width="957" height="1584" fill="#2b070c"/>
      <circle cx="526" cy="925" r="355" fill="#fff0cc"/>
      <path d="M48,604 L1005,604 L1005,1698 L48,1698 Z M526,630 A295,295 0 1,0 526,1220 A295,295 0 1,0 526,630 Z" fill-rule="evenodd" fill="#8f1820" filter="url(#pcSh)"/>
      <circle cx="526" cy="925" r="295" fill="none" stroke="#f7deb0" stroke-width="14" filter="url(#pcSh)"/>
      <path d="M48,1200 Q210,1148 370,1200 T700,1200 T1005,1175 L1005,1698 L48,1698 Z" fill="#f04d3c" filter="url(#pcSh)"/>
    </svg>`);
  }
  if (style === 'swiss-grid') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <rect x="48" y="114" width="957" height="1584" fill="#141414"/>
      <rect x="92" y="612" width="869" height="590" fill="#f3efe6"/>
      <rect x="92" y="612" width="235" height="590" fill="#e83f31"/>
      <circle cx="703" cy="906" r="215" fill="#141414"/>
      <rect x="48" y="1202" width="957" height="496" fill="#f14e3d"/>
    </svg>`);
  }
  if (style === 'vapor-vhs') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pvp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0b0524"/><stop offset="46%" stop-color="#240b4c"/><stop offset="80%" stop-color="#87195c"/><stop offset="100%" stop-color="#f24b41"/></linearGradient>
        <linearGradient id="psun" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffe266"/><stop offset="100%" stop-color="#ff2e55"/></linearGradient>
      </defs>
      <rect x="48" y="114" width="957" height="1584" fill="url(#pvp)"/>
      <circle cx="526" cy="890" r="245" fill="url(#psun)"/>
      <rect x="260" y="925" width="536" height="14" fill="#240b4c"/>
      <rect x="260" y="962" width="536" height="20" fill="#240b4c"/>
      <rect x="48" y="1250" width="957" height="448" fill="#f45644" opacity="0.82"/>
    </svg>`);
  }
  if (style === 'velvet-luxury') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="vlk" cx="38%" cy="56%" r="58%"><stop offset="0%" stop-color="#8c1f24"/><stop offset="55%" stop-color="#4d0d12"/><stop offset="100%" stop-color="#220508"/></radialGradient></defs>
      <rect x="48" y="114" width="957" height="1584" fill="url(#vlk)"/>
      <rect x="48" y="1220" width="957" height="478" fill="#f45644" opacity="0.88"/>
    </svg>`);
  }
  // Classic v3.0 full-bleed glowing halo stage
  return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${theme.skyTop}"/><stop offset="34%" stop-color="${theme.skyMid}"/>
        <stop offset="72%" stop-color="${theme.skyBot}"/><stop offset="100%" stop-color="#f45644"/>
      </linearGradient>
      <radialGradient id="heroAura" cx="50%" cy="54%" r="44%">
        <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.55"/><stop offset="48%" stop-color="${theme.glow}" stop-opacity="0.18"/><stop offset="100%" stop-color="${theme.glow}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff4cc"/><stop offset="50%" stop-color="${theme.glow}"/><stop offset="100%" stop-color="#c47c24"/>
      </linearGradient>
    </defs>
    <rect x="48" y="114" width="957" height="1584" fill="url(#bgGrad)"/>
    <rect x="48" y="114" width="957" height="1584" fill="url(#heroAura)"/>
    <circle cx="526" cy="925" r="368" fill="none" stroke="url(#ringGrad)" stroke-width="5" opacity="0.58"/>
    <circle cx="526" cy="925" r="384" fill="none" stroke="url(#ringGrad)" stroke-width="2" stroke-dasharray="10 14" opacity="0.45"/>
    <path d="M48,1180 Q150,1120 250,1175 Q330,1220 420,1255 L48,1360 Z" fill="${theme.cloudDark}" opacity="0.52"/>
    <path d="M1005,1180 Q903,1120 803,1175 Q723,1220 633,1255 L1005,1360 Z" fill="${theme.cloudDark}" opacity="0.52"/>
  </svg>`);
}

function buildTopBreakoutAccentSvg(style) {
  // Style-specific sculptural top-edge breakout above y=114 — ZERO repetitive lanterns!
  if (style === 'riso-pop') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Bold Risograph torn-tape crown + electric lightning bolt breaking above top y=114 -->
      <polygon points="315,72 742,58 756,126 302,138" fill="#ffd43b" stroke="#111" stroke-width="6"/>
      <polygon points="478,24 532,24 504,76 544,76 472,158 494,96 454,96" fill="#ff3b30" stroke="#111" stroke-width="6"/>
      <circle cx="152" cy="112" r="36" fill="#ff3b30" stroke="#111" stroke-width="6"/>
      <polygon points="895,78 935,118 895,158 855,118" fill="#ffd43b" stroke="#111" stroke-width="6"/>
    </svg>`);
  }
  if (style === 'ink-xuan') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Sweeping crimson calligraphy splash + carved red ink seal crest above y=114 -->
      <path d="M240,126 Q420,42 560,82 T845,108 Q640,126 480,118 T240,126 Z" fill="#e6392c"/>
      <circle cx="775" cy="76" r="14" fill="#e6392c"/>
      <circle cx="820" cy="64" r="7" fill="#e8e4dc"/>
      <rect x="490" y="38" width="72" height="92" rx="8" fill="#d92b22" stroke="#f5efe2" stroke-width="4"/>
      <path d="M510,60 L542,60 M526,60 L526,108 M508,84 L544,84 M508,108 L544,108" stroke="#f5efe2" stroke-width="5" stroke-linecap="round"/>
    </svg>`);
  }
  if (style === 'woodblock') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Hand-carved vermilion & ivory woodblock ruyi pediment crest above y=114 -->
      <path d="M210,128 Q320,48 450,86 Q526,18 602,86 Q732,48 843,128 Z" fill="#d93b29" stroke="#171412" stroke-width="7"/>
      <path d="M280,122 Q370,74 468,102 Q526,48 584,102 Q682,74 773,122" fill="none" stroke="#f2e6cf" stroke-width="5"/>
      <circle cx="526" cy="86" r="20" fill="#f2e6cf" stroke="#171412" stroke-width="5"/>
    </svg>`);
  }
  if (style === 'cyanotype') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Precision celestial blueprint astrolabe arc breaking above y=114 -->
      <path d="M296,126 A230,115 0 0,1 756,126" fill="#0d2b5c" stroke="#f4efe2" stroke-width="5"/>
      <path d="M350,124 A176,82 0 0,1 702,124" fill="none" stroke="#f4efe2" stroke-width="2" stroke-dasharray="8 8"/>
      <circle cx="526" cy="64" r="34" fill="#eb493b" stroke="#f4efe2" stroke-width="4"/>
      <path d="M526,18 L526,110 M480,64 L572,64" stroke="#f4efe2" stroke-width="2.5"/>
    </svg>`);
  }
  if (style === 'paper-cut') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs><filter id="pcTop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#140406" flood-opacity="0.55"/></filter></defs>
      <!-- Layered carved paper peony & cloud finial breaking cleanly above y=114 -->
      <g filter="url(#pcTop)">
        <circle cx="526" cy="96" r="68" fill="#c72826" stroke="#f7deb0" stroke-width="6"/>
        <circle cx="432" cy="112" r="42" fill="#8f1820" stroke="#f7deb0" stroke-width="5"/>
        <circle cx="620" cy="112" r="42" fill="#8f1820" stroke="#f7deb0" stroke-width="5"/>
        <circle cx="526" cy="96" r="30" fill="#fff0cc"/>
        <circle cx="526" cy="96" r="14" fill="#c72826"/>
      </g>
    </svg>`);
  }
  if (style === 'swiss-grid') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Brutalist Bauhaus asymmetric red/ivory tab breaking above y=114 -->
      <rect x="92" y="54" width="235" height="72" fill="#e83f31"/>
      <rect x="327" y="76" width="160" height="50" fill="#f3efe6"/>
      <circle cx="888" cy="92" r="36" fill="#e83f31"/>
    </svg>`);
  }
  if (style === 'vapor-vhs') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Neon synthwave prism crest breaking above y=114 -->
      <polygon points="526,26 640,128 412,128" fill="#240b4c" stroke="#39e6ff" stroke-width="6"/>
      <polygon points="526,52 602,124 450,124" fill="none" stroke="#ff42a1" stroke-width="4"/>
      <rect x="260" y="102" width="130" height="14" fill="#ff42a1"/>
      <rect x="663" y="102" width="130" height="14" fill="#39e6ff"/>
    </svg>`);
  }
  if (style === 'velvet-luxury') {
    return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Sculptural ultra-minimal antique brass arc clasp breaking gently above y=114 -->
      <path d="M380,122 Q526,38 672,122" fill="none" stroke="#d9b36c" stroke-width="8" stroke-linecap="round"/>
      <circle cx="526" cy="76" r="16" fill="#e8c882" stroke="#38090e" stroke-width="4"/>
    </svg>`);
  }
  // Classic lanterns + golden star crest
  return Buffer.from(`<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="orbGold" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fffbe0"/><stop offset="45%" stop-color="#f7c85c"/><stop offset="100%" stop-color="#a85e12"/></radialGradient>
      <radialGradient id="lanternRed" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff8a6b"/><stop offset="45%" stop-color="#e33626"/><stop offset="100%" stop-color="#7d100c"/></radialGradient>
      <filter id="softDrop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#1a0505" flood-opacity="0.42"/></filter>
    </defs>
    <g filter="url(#softDrop)">
      <path d="M98,96 Q155,70 218,118" fill="none" stroke="url(#orbGold)" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="98" cy="148" rx="40" ry="48" fill="url(#lanternRed)"/>
      <rect x="78" y="98" width="40" height="11" rx="4" fill="url(#orbGold)"/>
      <rect x="78" y="191" width="40" height="11" rx="4" fill="url(#orbGold)"/>
      <line x1="98" y1="202" x2="98" y2="252" stroke="url(#orbGold)" stroke-width="6" stroke-linecap="round"/>
      <path d="M955,96 Q898,70 835,118" fill="none" stroke="url(#orbGold)" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="955" cy="148" rx="40" ry="48" fill="url(#lanternRed)"/>
      <rect x="935" y="98" width="40" height="11" rx="4" fill="url(#orbGold)"/>
      <rect x="935" y="191" width="40" height="11" rx="4" fill="url(#orbGold)"/>
      <line x1="955" y1="202" x2="955" y2="252" stroke="url(#orbGold)" stroke-width="6" stroke-linecap="round"/>
      <path d="M526,22 L548,76 L602,98 L548,120 L526,174 L504,120 L450,98 L504,76 Z" fill="url(#orbGold)"/>
    </g>
  </svg>`);
}

function buildBubbleBottomAccentSvg(style) {
  // Strictly y = 318..378 (ZERO pixels in forbidden y=96..311!)
  if (style === 'riso-pop') {
    return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <polygon points="278,324 398,324 390,364 270,364" fill="#ffd43b" stroke="#111" stroke-width="4"/>
      <circle cx="430" cy="346" r="18" fill="#ff3b30" stroke="#111" stroke-width="4"/>
    </svg>`);
  }
  if (style === 'ink-xuan' || style === 'woodblock') {
    return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <path d="M265,332 Q355,318 448,342 Q370,362 275,354 Z" fill="#d92b22"/>
      <rect x="336" y="320" width="40" height="48" rx="4" fill="#d92b22" stroke="#f5efe2" stroke-width="3"/>
    </svg>`);
  }
  if (style === 'cyanotype') {
    return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <line x1="268" y1="344" x2="444" y2="344" stroke="#f4efe2" stroke-width="3"/>
      <circle cx="356" cy="344" r="18" fill="#103266" stroke="#f4efe2" stroke-width="3"/>
      <circle cx="356" cy="344" r="6" fill="#eb493b"/>
    </svg>`);
  }
  if (style === 'paper-cut') {
    return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <circle cx="356" cy="346" r="24" fill="#c72826" stroke="#f7deb0" stroke-width="4"/>
      <circle cx="312" cy="342" r="15" fill="#8f1820" stroke="#f7deb0" stroke-width="3"/>
      <circle cx="400" cy="342" r="15" fill="#8f1820" stroke="#f7deb0" stroke-width="3"/>
    </svg>`);
  }
  if (style === 'swiss-grid' || style === 'velvet-luxury') {
    return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <rect x="292" y="328" width="128" height="22" fill="${style === 'swiss-grid' ? '#e83f31' : '#d9b36c'}"/>
    </svg>`);
  }
  if (style === 'vapor-vhs') {
    return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <polygon points="356,374 396,322 316,322" fill="#240b4c" stroke="#39e6ff" stroke-width="4"/>
    </svg>`);
  }
  return Buffer.from(`<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bgOrb" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fffbe0"/><stop offset="50%" stop-color="#f7c85c"/><stop offset="100%" stop-color="#a85e12"/></radialGradient>
      <radialGradient id="bLan" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff8a6b"/><stop offset="50%" stop-color="#e33626"/><stop offset="100%" stop-color="#7d100c"/></radialGradient>
    </defs>
    <ellipse cx="305" cy="340" rx="17" ry="20" fill="url(#bLan)"/>
    <rect x="296" y="319" width="18" height="5" rx="2" fill="url(#bgOrb)"/>
    <path d="M356,318 L364,336 L382,344 L364,352 L356,370 L348,352 L330,344 L348,336 Z" fill="url(#bgOrb)"/>
    <ellipse cx="407" cy="340" rx="17" ry="20" fill="url(#bLan)"/>
    <rect x="398" y="319" width="18" height="5" rx="2" fill="url(#bgOrb)"/>
  </svg>`);
}

export async function popout(inputPath, destDir, opts = {}) {
  const style = opts.style ?? 'classic';
  if (!POPOUT_STYLES.includes(style)) throw new Error(`未知破框风格 "${style}"，可用: ${POPOUT_STYLES.join(', ')}`);
  const themeKey = opts.theme ?? 'crimson';
  const theme = THEMES[themeKey];
  if (!theme) throw new Error(`未知主题 "${themeKey}"，可用: ${Object.keys(THEMES).join(', ')}`);

  const bubbleMode = opts.bubble ?? 'peek';
  const subjectScale = Number(opts.subjectScale ?? 1.06);
  const subjectCenterYPct = Number(opts.subjectY ?? 55);
  const peekCropRatio = Number(opts.peekCrop ?? 0.56);

  await fs.mkdir(destDir, { recursive: true });
  const { path: cutPath, source } = await ensureSubjectCutout(inputPath, destDir);
  const box = await alphaBbox(cutPath);

  const croppedSubject = await sharp(cutPath)
    .extract({ left: box.minX, top: box.minY, width: box.width, height: box.height })
    .png()
    .toBuffer();

  const maxW = Math.round(960 * subjectScale);
  const maxH = Math.round(740 * Math.min(1.12, subjectScale));
  const fitScale = Math.min(maxW / box.width, maxH / box.height);
  const sw = Math.min(984, Math.max(120, Math.round(box.width * fitScale)));
  const sh = Math.min(790, Math.max(120, Math.round(box.height * fitScale)));

  const heroScaled = await sharp(croppedSubject).resize(sw, sh, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  const heroStyled = style === 'classic' ? heroScaled.data : await stylizeSubject(heroScaled.data, style);
  const rw = heroScaled.info.width, rh = heroScaled.info.height;
  const heroLeft = Math.round((1053 - rw) / 2);
  const heroTop = Math.max(605, Math.min(1265 - rh, Math.round(1746 * subjectCenterYPct / 100 - rh / 2)));

  const rimColorMap = {
    'riso-pop': '#fff6e0', 'ink-xuan': '#f24938', 'woodblock': '#f2e6cf',
    'cyanotype': '#f4efe2', 'paper-cut': '#fff0cc', 'swiss-grid': '#141414',
    'vapor-vhs': '#39e6ff', 'velvet-luxury': '#e8c882'
  };
  const rimColor = rimColorMap[style] || theme.rim;
  const hardShadow = style === 'riso-pop' || style === 'woodblock' || style === 'swiss-grid';
  const { shadow, rim, pad } = await make3DLayers(heroStyled, { rimColor, rimWidth: hardShadow ? 4 : 7, shadowOpacity: 0.56, hardShadow });
  const layerW = rw + pad * 2, layerH = rh + pad * 2;
  const shLeft = Math.max(0, Math.min(1053 - layerW, heroLeft - pad + (hardShadow ? 16 : 10)));
  const shTop  = Math.max(0, Math.min(1746 - layerH, heroTop - pad + (hardShadow ? 18 : 22)));
  const rmLeft = Math.max(0, Math.min(1053 - layerW, heroLeft - pad));
  const rmTop  = Math.max(0, Math.min(1746 - layerH, heroTop - pad));

  const fullScene = await sharp({ create: { width: 1053, height: 1746, channels: 4, background: '#00000000' } })
    .composite([
      { input: buildStageSvg(style, theme), left: 0, top: 0 },
      { input: shadow, left: shLeft, top: shTop },
      { input: rim, left: rmLeft, top: rmTop },
      { input: heroStyled, left: heroLeft, top: heroTop }
    ])
    .png()
    .toBuffer();

  const coverPng = await sharp(fullScene)
    .extract({ left: 48, top: 114, width: 957, height: 1278 })
    .flatten({ background: theme.matte })
    .png()
    .toBuffer();

  const heroOnCanvas = await sharp({ create: { width: 1053, height: 1746, channels: 4, background: '#00000000' } })
    .composite([
      { input: rim, left: rmLeft, top: rmTop },
      { input: heroStyled, left: heroLeft, top: heroTop }
    ])
    .ensureAlpha().raw().toBuffer();

  for (let y = 0; y < 1746; y++) {
    for (let x = 0; x < 1053; x++) {
      const keep = y < 150 || x < 84 || x >= 969;
      if (!keep) {
        const o = (y * 1053 + x) * 4;
        heroOnCanvas[o] = 0; heroOnCanvas[o + 1] = 0; heroOnCanvas[o + 2] = 0; heroOnCanvas[o + 3] = 0;
      }
    }
  }
  const heroWingsBuf = await sharp(heroOnCanvas, { raw: { width: 1053, height: 1746, channels: 4 } }).png().toBuffer();

  const pendantPng = await sharp({ create: { width: 1053, height: 1746, channels: 4, background: '#00000000' } })
    .composite([
      { input: buildTopBreakoutAccentSvg(style), left: 0, top: 0 },
      { input: heroWingsBuf, left: 0, top: 0 }
    ])
    .png()
    .toBuffer();

  let bubblePng;
  if (bubbleMode === 'peek') {
    const peekH = Math.max(40, Math.round(box.height * Math.max(0.3, Math.min(1, peekCropRatio))));
    const headRaw = await sharp(croppedSubject)
      .extract({ left: 0, top: 0, width: box.width, height: peekH })
      .trim({ background: '#00000000', threshold: 8 })
      .png().toBuffer();
    const headResized = await sharp(headRaw).resize(240, 91, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
    const headStyled = style === 'classic' ? headResized.data : await stylizeSubject(headResized.data, style);
    const { shadow: hShad, rim: hRim, pad: hPad } = await make3DLayers(headStyled, {
      rimColor: '#fff6de', rimWidth: 3, shadowOpacity: 0.42
    });
    const bLeft = Math.max(210, Math.min(468 - headResized.info.width, Math.round(355 - headResized.info.width / 2)));
    const bTop = Math.max(2, 95 - headResized.info.height);

    const bComposite = await sharp({ create: { width: 480, height: 384, channels: 4, background: '#00000000' } })
      .composite([
        { input: hShad, left: Math.max(0, bLeft - hPad + 3), top: Math.max(0, bTop - hPad + 4) },
        { input: hRim, left: Math.max(0, bLeft - hPad), top: Math.max(0, bTop - hPad) },
        { input: headStyled, left: bLeft, top: bTop },
        { input: buildBubbleBottomAccentSvg(style), left: 0, top: 0 }
      ])
      .ensureAlpha().raw().toBuffer();
    bComposite.fill(0, 96 * 480 * 4, 312 * 480 * 4);
    bubblePng = await sharp(bComposite, { raw: { width: 480, height: 384, channels: 4 } }).png().toBuffer();
  } else {
    const mini = await sharp(fullScene).resize(230, 382, { fit: 'fill' }).png().toBuffer();
    const bRaw = await sharp({ create: { width: 480, height: 384, channels: 4, background: '#00000000' } })
      .composite([{ input: mini, left: 236, top: 1 }])
      .ensureAlpha().raw().toBuffer();
    bRaw.fill(0, 96 * 480 * 4, 312 * 480 * 4);
    bubblePng = await sharp(bRaw, { raw: { width: 480, height: 384, channels: 4 } }).png().toBuffer();
  }

  await fs.writeFile(join(destDir, 'art.png'), coverPng);
  await fs.writeFile(join(destDir, 'pendant.png'), pendantPng);
  await fs.writeFile(join(destDir, 'bubble.png'), bubblePng);

  const plan = {
    cover: 'art.png',
    pendant: [{ image: 'pendant.png', trim: false, box: [0, 0, 1053, 1746] }],
    bubble: [{ image: 'bubble.png', trim: false, box: [0, 0, 480, 384] }],
    bubbleY: 8
  };
  await fs.writeFile(join(destDir, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
  const report = await deliver(destDir);
  return { cutoutSource: source, style, theme: themeKey, bubbleMode, report };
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
    console.error(`用法: node scripts/popout.mjs <原图> <输出目录> [--style=${POPOUT_STYLES.join('|')}] [--theme=${Object.keys(THEMES).join('|')}] [--bubble=peek|standee] [--peek-crop=0.56] [--subject-scale=1.06] [--subject-y=55]`);
    process.exit(1);
  }
  popout(pos[0], pos[1], {
    style: flags.style,
    theme: flags.theme,
    bubble: flags.bubble,
    peekCrop: flags['peek-crop'],
    subjectScale: flags['subject-scale'],
    subjectY: flags['subject-y']
  }).then(r => console.log(JSON.stringify(r, null, 2)))
    .catch(e => { console.error(e.message); process.exitCode = 1; });
}
