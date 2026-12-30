#!/usr/bin/env node
// Zero-distortion universal photo / anime / game / portrait / pet irregular red packet decorator (10 viral templates).
// Preserves 100% of user's original pixels while wrapping into WeChat cover + break-out pendant + bubble pendant.
// Window starts at y>=494 (below WeChat sender y=252..328 and wishes y=376..466) for zero text clash.
// Usage: node scripts/decorate.mjs <inputImage> <outputDir> [style] [--offset-y=0] [--zoom=1] [--accent=#d62920]
import fs from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { zipSync, unzipSync } from 'fflate';
import { deliver, normalized } from './auto.mjs';
import { uploadNames } from './pack.mjs';
import { css, scenes } from './preview.mjs';

export const STYLES = {
  polaroid: {
    name: '拍立得撕纸胶带',
    desc: '适合真人写真、情侣、宝宝、宠物：保留原图装裱进白边拍立得相纸，顶部波点胶带破框',
    bg: '#4e1312',
    window: [94, 514, 769, 576],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3c0c0c"/>
          <stop offset="48%" stop-color="#5c1715"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#pbg)"/>
      <rect x="64" y="488" width="829" height="670" rx="14" fill="#fbf7ef" stroke="#dfd3be" stroke-width="4"/>
      <rect x="0" y="1148" width="957" height="130" fill="${accent}"/>
      <rect x="0" y="1144" width="957" height="8" fill="#f7d288"/>
      <rect x="34" y="1174" width="110" height="58" rx="12" fill="#fff6e0" stroke="#c99546" stroke-width="4"/>
      <rect x="52" y="1188" width="74" height="30" rx="6" fill="#e8cfa0"/>
      <circle cx="888" cy="1202" r="24" fill="#2a1614" stroke="#f7d288" stroke-width="4"/>
      <circle cx="881" cy="1195" r="7" fill="#ffffff" fill-opacity="0.65"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="94" y="514" width="769" height="576" rx="6" fill="none" stroke="#d5c6ae" stroke-width="4"/>
      <circle cx="478" cy="1118" r="5" fill="#d45542" opacity="0.55"/>
      <circle cx="448" cy="1118" r="3.5" fill="#d4a052" opacity="0.55"/>
      <circle cx="508" cy="1118" r="3.5" fill="#d4a052" opacity="0.55"/>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-3.5 526 112)">
        <path d="M352,58 L700,58 L692,76 L702,94 L694,112 L703,130 L694,148 L350,148 L360,130 L350,112 L359,94 L349,76 Z" fill="${accent}" stroke="#8c1812" stroke-width="3"/>
        <circle cx="398" cy="82" r="8" fill="#fff3d6" opacity="0.88"/>
        <circle cx="448" cy="116" r="8" fill="#fff3d6" opacity="0.88"/>
        <circle cx="498" cy="82" r="8" fill="#fff3d6" opacity="0.88"/>
        <circle cx="548" cy="116" r="8" fill="#fff3d6" opacity="0.88"/>
        <circle cx="598" cy="82" r="8" fill="#fff3d6" opacity="0.88"/>
        <circle cx="648" cy="116" r="8" fill="#fff3d6" opacity="0.88"/>
      </g>
      <path d="M168,72 L176,94 L198,102 L176,110 L168,132 L160,110 L138,102 L160,94 Z" fill="#ffe19e" stroke="#b97b28" stroke-width="2.5"/>
      <path d="M890,62 L896,80 L914,86 L896,92 L890,110 L884,92 L866,86 L884,80 Z" fill="#ffe19e" stroke="#b97b28" stroke-width="2.5"/>
      <rect x="132" y="1688" width="96" height="44" rx="14" fill="#8b4d2a" stroke="#532811" stroke-width="4"/>
      <rect x="825" y="1688" width="96" height="44" rx="14" fill="#8b4d2a" stroke="#532811" stroke-width="4"/>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-3.5 345 60)">
        <rect x="280" y="34" width="132" height="50" rx="6" fill="#fbf7ef" stroke="#c8b79e" stroke-width="3"/>
        <rect x="292" y="45" width="108" height="36" rx="3" fill="#6b1d1b"/>
        <path d="M306,10 L386,10 L382,22 L388,34 L382,46 L304,46 L310,34 L303,22 Z" fill="${accent}" stroke="#8c1812" stroke-width="2.5"/>
        <circle cx="326" cy="21" r="4" fill="#fff3d6"/>
        <circle cx="347" cy="33" r="4" fill="#fff3d6"/>
        <circle cx="368" cy="21" r="4" fill="#fff3d6"/>
      </g>
      <path d="M248,28 L253,42 L267,47 L253,52 L248,66 L243,52 L229,47 L243,42 Z" fill="#ffe19e" stroke="#b97b28" stroke-width="2"/>
      <rect x="282" y="320" width="38" height="24" rx="7" fill="#8b4d2a" stroke="#532811" stroke-width="2.5"/>
      <rect x="386" y="320" width="38" height="24" rx="7" fill="#8b4d2a" stroke="#532811" stroke-width="2.5"/>
    </svg>`
  },

  magazine: {
    name: '时尚杂志封面大片',
    desc: '适合真人写真、街拍、情侣、高冷萌宠：随手拍秒变高级时尚期刊封面，带翻页折角与烫金刊头',
    bg: '#1c181a',
    window: [68, 502, 821, 632],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#191417"/>
          <stop offset="60%" stop-color="#2c1d20"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#mbg)"/>
      <!-- Editorial serif masthead & thin hairline rules above sender/wishes -->
      <line x1="68" y1="54" x2="889" y2="54" stroke="#f0d7a8" stroke-width="2" opacity="0.7"/>
      <text x="478" y="168" text-anchor="middle" font-family="Georgia, Didot, serif" font-size="112" letter-spacing="22" font-weight="400" fill="#f7e3bd" opacity="0.92">EDITION</text>
      <line x1="68" y1="196" x2="889" y2="196" stroke="#f0d7a8" stroke-width="1.5" opacity="0.55"/>
      <text x="72" y="226" font-family="Helvetica, sans-serif" font-size="22" letter-spacing="5" fill="#e6cfa0" opacity="0.7">NO. 2027 · SPECIAL ISSUE</text>
      <text x="885" y="226" text-anchor="end" font-family="Helvetica, sans-serif" font-size="22" letter-spacing="4" fill="#e6cfa0" opacity="0.7">SPRING</text>
      <rect x="0" y="1152" width="957" height="126" fill="${accent}"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="68" y="502" width="821" height="632" rx="4" fill="none" stroke="#f3dcaf" stroke-width="4"/>
      <!-- Editorial barcode accent bottom-left of photo -->
      <rect x="90" y="1044" width="112" height="68" rx="4" fill="#fffaf0" opacity="0.92"/>
      <g fill="#1c181a">
        <rect x="102" y="1054" width="4" height="44"/><rect x="110" y="1054" width="8" height="44"/>
        <rect x="122" y="1054" width="3" height="44"/><rect x="129" y="1054" width="6" height="44"/>
        <rect x="139" y="1054" width="9" height="44"/><rect x="152" y="1054" width="3" height="44"/>
        <rect x="160" y="1054" width="7" height="44"/><rect x="171" y="1054" width="4" height="44"/>
        <rect x="179" y="1054" width="10" height="44"/>
      </g>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Stylish magazine ribbon bookmark + folded metallic corner breaking top right -->
      <path d="M845,42 L955,42 L955,152 L900,118 L845,152 Z" fill="${accent}" stroke="#f3dcaf" stroke-width="4"/>
      <circle cx="900" cy="86" r="14" fill="#f3dcaf"/>
      <!-- Minimal editorial golden starburst top-left -->
      <path d="M138,54 L147,94 L187,103 L147,112 L138,152 L129,112 L89,103 L129,94 Z" fill="#f7dfaa" stroke="#9e6d24" stroke-width="2.5"/>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <path d="M358,10 L424,10 L424,84 L391,62 L358,84 Z" fill="${accent}" stroke="#f3dcaf" stroke-width="3"/>
      <circle cx="391" cy="38" r="8" fill="#f3dcaf"/>
      <path d="M306,24 L312,48 L336,54 L312,60 L306,84 L300,60 L276,54 L300,48 Z" fill="#f7dfaa" stroke="#9e6d24" stroke-width="2"/>
    </svg>`
  },

  'gacha-ssr': {
    name: '游戏抽卡 SSR 鎏金框',
    desc: '适合游戏角色立绘、二次元抽卡感：星夜鎏金卡框 + 四芒星辉破框 + 底部红金底座承托开钮',
    bg: '#161129',
    window: [76, 502, 805, 624],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#120c26"/>
          <stop offset="56%" stop-color="#25163d"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff2c2"/>
          <stop offset="50%" stop-color="#e7b655"/>
          <stop offset="100%" stop-color="#b87822"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#sky)"/>
      <rect x="36" y="36" width="885" height="1206" rx="28" fill="none" stroke="url(#gold)" stroke-width="4" opacity="0.72"/>
      <rect x="52" y="52" width="853" height="1174" rx="20" fill="none" stroke="url(#gold)" stroke-width="1.5" opacity="0.45"/>
      <circle cx="140" cy="140" r="3" fill="#ffe9a8" opacity="0.8"/>
      <circle cx="810" cy="160" r="4" fill="#ffe9a8" opacity="0.7"/>
      <circle cx="220" cy="240" r="2.5" fill="#fff4d2" opacity="0.6"/>
      <circle cx="760" cy="290" r="3" fill="#fff4d2" opacity="0.6"/>
      <rect x="0" y="1148" width="957" height="130" fill="${accent}"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gold2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff3c7"/>
          <stop offset="50%" stop-color="#eab959"/>
          <stop offset="100%" stop-color="#ae6f1d"/>
        </linearGradient>
      </defs>
      <rect x="72" y="498" width="813" height="632" rx="18" fill="none" stroke="url(#gold2)" stroke-width="7"/>
      <rect x="84" y="510" width="789" height="608" rx="12" fill="none" stroke="#fff3c7" stroke-width="2" opacity="0.6"/>
      <polygon points="76,502 112,502 76,538" fill="url(#gold2)"/>
      <polygon points="881,502 845,502 881,538" fill="url(#gold2)"/>
      <polygon points="76,1126 112,1126 76,1090" fill="url(#gold2)"/>
      <polygon points="881,1126 845,1126 881,1090" fill="url(#gold2)"/>
    </svg>`,
    pendantSvg: () => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gCrown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff8d8"/>
          <stop offset="50%" stop-color="#f0be59"/>
          <stop offset="100%" stop-color="#b8741e"/>
        </linearGradient>
      </defs>
      <path d="M526,16 L552,82 L618,108 L552,134 L526,200 L500,134 L434,108 L500,82 Z" fill="url(#gCrown)" stroke="#8c5412" stroke-width="4"/>
      <path d="M350,62 L363,92 L393,105 L363,118 L350,148 L337,118 L307,105 L337,92 Z" fill="url(#gCrown)" stroke="#8c5412" stroke-width="3"/>
      <path d="M702,62 L715,92 L745,105 L715,118 L702,148 L689,118 L659,105 L689,92 Z" fill="url(#gCrown)" stroke="#8c5412" stroke-width="3"/>
      <path d="M220,124 Q360,72 470,112" fill="none" stroke="url(#gCrown)" stroke-width="8" stroke-linecap="round"/>
      <path d="M833,124 Q693,72 583,112" fill="none" stroke="url(#gCrown)" stroke-width="8" stroke-linecap="round"/>
      <polygon points="48,740 24,775 48,810 68,775" fill="url(#gCrown)" stroke="#8c5412" stroke-width="3"/>
      <polygon points="1005,740 1029,775 1005,810 985,775" fill="url(#gCrown)" stroke="#8c5412" stroke-width="3"/>
    </svg>`,
    bubbleSvg: () => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff8d8"/>
          <stop offset="55%" stop-color="#f0be59"/>
          <stop offset="100%" stop-color="#b8741e"/>
        </linearGradient>
      </defs>
      <path d="M352,8 L366,42 L400,56 L366,70 L352,92 L338,70 L304,56 L338,42 Z" fill="url(#bgold)" stroke="#8c5412" stroke-width="2.5"/>
      <path d="M274,34 L282,54 L302,62 L282,70 L274,88 L266,70 L246,62 L266,54 Z" fill="url(#bgold)" stroke="#8c5412" stroke-width="2"/>
      <path d="M422,38 L428,54 L444,60 L428,66 L422,82 L416,66 L400,60 L416,54 Z" fill="url(#bgold)" stroke="#8c5412" stroke-width="2"/>
      <path d="M352,318 L360,336 L378,344 L360,352 L352,370 L344,352 L326,344 L344,336 Z" fill="url(#bgold)" stroke="#8c5412" stroke-width="2"/>
    </svg>`
  },

  handheld: {
    name: '复古像素掌机机身',
    desc: '适合游戏截图、像素角色、潮玩：把原图放进掌机屏幕，系统「开」钮自然成为掌机圆键',
    bg: '#c82820',
    window: [96, 512, 765, 558],
    bubbleY: 96,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect width="957" height="1278" fill="${accent}"/>
      <rect x="52" y="42" width="853" height="1064" rx="34" fill="#23222b" stroke="#f7d288" stroke-width="6"/>
      <rect x="86" y="76" width="785" height="998" rx="16" fill="#151926" stroke="#3d435a" stroke-width="4"/>
      <circle cx="118" cy="112" r="10" fill="#ff5447"/>
      <circle cx="118" cy="112" r="5" fill="#ffb8b0"/>
      <g fill="#8c1a14" opacity="0.72">
        <rect x="64" y="1142" width="84" height="14" rx="7"/>
        <rect x="64" y="1172" width="84" height="14" rx="7"/>
        <rect x="64" y="1202" width="84" height="14" rx="7"/>
        <rect x="809" y="1142" width="84" height="14" rx="7"/>
        <rect x="809" y="1172" width="84" height="14" rx="7"/>
        <rect x="809" y="1202" width="84" height="14" rx="7"/>
      </g>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="96" y="512" width="765" height="558" rx="8" fill="none" stroke="#4f5878" stroke-width="4"/>
      <path d="M114,548 L114,530 L132,530 M843,548 L843,530 L825,530 M114,1034 L114,1052 L132,1052 M843,1034 L843,1052 L825,1052" fill="none" stroke="#ffe19e" stroke-width="5"/>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <rect x="330" y="54" width="393" height="72" rx="18" fill="${accent}" stroke="#8c1a14" stroke-width="5"/>
      <rect x="372" y="72" width="309" height="12" rx="6" fill="#ff9e85" opacity="0.65"/>
      <rect x="372" y="94" width="309" height="12" rx="6" fill="#8c1a14" opacity="0.5"/>
      <g fill="#ffe17d" stroke="#8a5210" stroke-width="3">
        <rect x="176" y="44" width="22" height="66"/><rect x="154" y="66" width="66" height="22"/>
        <rect x="855" y="52" width="18" height="54"/><rect x="837" y="70" width="54" height="18"/>
      </g>
      <rect x="18" y="210" width="36" height="148" rx="14" fill="#ffe19e" stroke="#99641b" stroke-width="4"/>
      <rect x="999" y="210" width="36" height="148" rx="14" fill="#ffe19e" stroke="#99641b" stroke-width="4"/>
      <rect x="148" y="1690" width="110" height="36" rx="14" fill="#2b2934"/>
      <rect x="795" y="1690" width="110" height="36" rx="14" fill="#2b2934"/>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <rect x="280" y="34" width="146" height="56" rx="10" fill="${accent}" stroke="#8c1a14" stroke-width="3"/>
      <rect x="298" y="48" width="110" height="8" rx="4" fill="#ff9e85" opacity="0.7"/>
      <rect x="298" y="64" width="110" height="8" rx="4" fill="#8c1a14" opacity="0.5"/>
      <g fill="#ffe17d" stroke="#8a5210" stroke-width="2">
        <rect x="242" y="22" width="14" height="42"/><rect x="228" y="36" width="42" height="14"/>
        <rect x="438" y="30" width="12" height="36"/><rect x="426" y="42" width="36" height="12"/>
      </g>
      <rect x="286" y="320" width="46" height="20" rx="8" fill="#2b2934"/>
      <rect x="378" y="320" width="46" height="20" rx="8" fill="#2b2934"/>
    </svg>`
  },

  itabag: {
    name: '二次元痛包蝴蝶结窗',
    desc: '适合动漫角色、谷圈同人、甜美自拍：菱格丝带痛包窗 + 顶部双层红金蝴蝶结破框',
    bg: '#4f131d',
    window: [88, 508, 781, 606],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="plaid" width="44" height="44" patternUnits="userSpaceOnUse">
          <path d="M22,0 L44,22 L22,44 L0,22 Z" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="2"/>
        </pattern>
      </defs>
      <rect width="957" height="1278" fill="#4a111b"/>
      <rect width="957" height="1278" fill="url(#plaid)"/>
      <rect x="64" y="486" width="829" height="650" rx="44" fill="#fff7ec" stroke="#f5cb86" stroke-width="6"/>
      <rect x="0" y="1152" width="957" height="126" fill="${accent}"/>
      <path d="M0,1152 Q478,1180 957,1152" fill="none" stroke="#f5cb86" stroke-width="5"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="88" y="508" width="781" height="606" rx="30" fill="none" stroke="#f0c078" stroke-width="6" stroke-dasharray="14 8"/>
      <rect x="76" y="496" width="805" height="630" rx="36" fill="none" stroke="#c8353c" stroke-width="4"/>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <g>
        <path d="M526,118 C438,24 316,40 330,114 C342,172 444,162 526,126 Z" fill="${accent}" stroke="#7f1319" stroke-width="5"/>
        <path d="M526,118 C614,24 736,40 722,114 C710,172 608,162 526,126 Z" fill="${accent}" stroke="#7f1319" stroke-width="5"/>
        <path d="M492,114 C434,64 366,76 376,114" fill="none" stroke="#ffbfb3" stroke-width="6" stroke-linecap="round" opacity="0.65"/>
        <path d="M560,114 C618,64 686,76 676,114" fill="none" stroke="#ffbfb3" stroke-width="6" stroke-linecap="round" opacity="0.65"/>
        <rect x="492" y="88" width="68" height="58" rx="22" fill="#ffe2a3" stroke="#9e641d" stroke-width="4"/>
        <circle cx="526" cy="117" r="14" fill="#fff7e2"/>
      </g>
      <circle cx="242" cy="96" r="12" fill="#ffe2a3" stroke="#9e641d" stroke-width="3"/>
      <circle cx="811" cy="96" r="12" fill="#ffe2a3" stroke="#9e641d" stroke-width="3"/>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <path d="M350,62 C308,16 250,24 258,60 C264,88 312,84 350,66 Z" fill="${accent}" stroke="#7f1319" stroke-width="3"/>
      <path d="M350,62 C392,16 450,24 442,60 C436,88 388,84 350,66 Z" fill="${accent}" stroke="#7f1319" stroke-width="3"/>
      <rect x="334" y="48" width="32" height="28" rx="11" fill="#ffe2a3" stroke="#9e641d" stroke-width="2.5"/>
      <circle cx="350" cy="62" r="6" fill="#fff7e2"/>
      <circle cx="312" cy="336" r="11" fill="#ffe2a3" stroke="#9e641d" stroke-width="2.5"/>
      <circle cx="350" cy="346" r="14" fill="${accent}" stroke="#7f1319" stroke-width="2.5"/>
      <circle cx="388" cy="336" r="11" fill="#ffe2a3" stroke="#9e641d" stroke-width="2.5"/>
    </svg>`
  },

  'paper-window': {
    name: '2027 轻国风海棠花窗',
    desc: '2027 丁未羊年「雾调朱砂+燕麦茶金+藏青」轻国风花窗，适合汉服、全家福、拜年照与各类插画',
    bg: '#1c2b46',
    window: [86, 504, 785, 616],
    bubbleY: 6,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg27" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#16233a"/>
          <stop offset="48%" stop-color="#223554"/>
          <stop offset="100%" stop-color="#7d2520"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#bg27)"/>
      <circle cx="150" cy="150" r="3" fill="#f2d9a0" opacity="0.7"/>
      <circle cx="805" cy="175" r="3.5" fill="#f2d9a0" opacity="0.65"/>
      <circle cx="240" cy="285" r="2.5" fill="#f2d9a0" opacity="0.5"/>
      <circle cx="740" cy="260" r="2.5" fill="#f2d9a0" opacity="0.5"/>
      <rect x="44" y="44" width="869" height="1190" rx="22" fill="none" stroke="#e8cfa0" stroke-width="3" opacity="0.62"/>
      <rect x="64" y="484" width="829" height="656" rx="30" fill="#f5ede0" stroke="#d5b172" stroke-width="5"/>
      <rect x="0" y="1148" width="957" height="130" fill="${accent}"/>
      <line x1="64" y1="1148" x2="893" y2="1148" stroke="#e8cfa0" stroke-width="4"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="86" y="504" width="785" height="616" rx="18" fill="none" stroke="#c89c54" stroke-width="6"/>
      <path d="M86,552 L120,552 L120,518 M871,552 L837,552 L837,518 M86,1072 L120,1072 L120,1106 M871,1072 L837,1072 L837,1106" fill="none" stroke="#c89c54" stroke-width="5"/>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <path d="M352,126 C352,72 414,56 446,96 C468,42 584,42 606,96 C638,56 700,72 700,126 Z" fill="#f5ede0" stroke="#c89c54" stroke-width="5"/>
      <path d="M498,108 C472,74 426,76 422,106 C420,122 440,126 452,116" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
      <path d="M554,108 C580,74 626,76 630,106 C632,122 612,126 600,116" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="526" cy="94" r="14" fill="${accent}" stroke="#c89c54" stroke-width="4"/>
      <g>
        <line x1="88" y1="100" x2="88" y2="146" stroke="#c89c54" stroke-width="4"/>
        <ellipse cx="88" cy="180" rx="34" ry="42" fill="${accent}" stroke="#e8cfa0" stroke-width="4"/>
        <rect x="70" y="136" width="36" height="10" rx="3" fill="#e8cfa0"/>
        <rect x="70" y="218" width="36" height="10" rx="3" fill="#e8cfa0"/>
        <line x1="88" y1="228" x2="88" y2="270" stroke="#e8cfa0" stroke-width="5"/>
      </g>
      <g>
        <line x1="965" y1="100" x2="965" y2="146" stroke="#c89c54" stroke-width="4"/>
        <ellipse cx="965" cy="180" rx="34" ry="42" fill="${accent}" stroke="#e8cfa0" stroke-width="4"/>
        <rect x="947" y="136" width="36" height="10" rx="3" fill="#e8cfa0"/>
        <rect x="947" y="218" width="36" height="10" rx="3" fill="#e8cfa0"/>
        <line x1="965" y1="228" x2="965" y2="270" stroke="#e8cfa0" stroke-width="5"/>
      </g>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <path d="M262,88 C262,48 304,36 326,64 C340,26 410,26 424,64 C446,36 472,48 472,88 Z" fill="#f5ede0" stroke="#c89c54" stroke-width="3.5"/>
      <path d="M352,74 C336,52 308,54 306,74 C304,84 316,86 324,80" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <path d="M386,74 C402,52 430,54 432,74 C434,84 422,86 414,80" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="369" cy="64" r="9" fill="${accent}" stroke="#c89c54" stroke-width="2.5"/>
      <ellipse cx="318" cy="340" rx="16" ry="20" fill="${accent}" stroke="#e8cfa0" stroke-width="2.5"/>
      <line x1="318" y1="360" x2="318" y2="376" stroke="#e8cfa0" stroke-width="3"/>
      <ellipse cx="412" cy="340" rx="16" ry="20" fill="${accent}" stroke="#e8cfa0" stroke-width="2.5"/>
      <line x1="412" y1="360" x2="412" y2="376" stroke="#e8cfa0" stroke-width="3"/>
    </svg>`
  },

  'retro-os': {
    name: '复古 Windows 98 弹窗',
    desc: '适合打工人搞笑、游戏图、极客自拍、表情包：90年代经典系统弹窗 + 像素光标破框',
    bg: '#103b59',
    window: [86, 564, 785, 544],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <!-- Retro dark teal desktop backdrop for top text readability -->
      <rect width="957" height="1278" fill="#0d4b52"/>
      <!-- Win98 dialog frame seated cleanly below wishes text (y=486) -->
      <rect x="44" y="486" width="869" height="652" fill="#c0c0c0" stroke="#ffffff" stroke-width="5"/>
      <rect x="48" y="490" width="861" height="644" fill="none" stroke="#404040" stroke-width="4"/>
      <defs>
        <linearGradient id="winbar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#000080"/>
          <stop offset="100%" stop-color="#1084d0"/>
        </linearGradient>
      </defs>
      <rect x="58" y="498" width="841" height="52" fill="url(#winbar)"/>
      <text x="78" y="533" font-family="Courier New, monospace" font-size="28" font-weight="700" fill="#ffffff">LUCKY_2027.EXE</text>
      <g>
        <rect x="748" y="506" width="42" height="36" fill="#c0c0c0" stroke="#404040" stroke-width="3"/>
        <rect x="758" y="530" width="22" height="5" fill="#000"/>
        <rect x="798" y="506" width="42" height="36" fill="#c0c0c0" stroke="#404040" stroke-width="3"/>
        <rect x="808" y="514" width="22" height="18" fill="none" stroke="#000" stroke-width="3"/>
        <rect x="848" y="506" width="42" height="36" fill="${accent}" stroke="#404040" stroke-width="3"/>
        <path d="M859,515 L879,533 M879,515 L859,533" stroke="#fff" stroke-width="4"/>
      </g>
      <rect x="0" y="1148" width="957" height="130" fill="${accent}"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="86" y="564" width="785" height="544" fill="none" stroke="#404040" stroke-width="4"/>
      <line x1="86" y1="1108" x2="871" y2="1108" stroke="#ffffff" stroke-width="4"/>
      <line x1="871" y1="564" x2="871" y2="1108" stroke="#ffffff" stroke-width="4"/>
    </svg>`,
    pendantSvg: () => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Retro golden pixel folder breaking top-left & crisp pixel mouse cursor breaking top-right -->
      <g>
        <path d="M126,64 L184,64 L198,82 L262,82 L262,148 L126,148 Z" fill="#f7d25b" stroke="#222" stroke-width="5"/>
        <rect x="132" y="96" width="124" height="46" fill="#ffe585" stroke="#222" stroke-width="4"/>
      </g>
      <!-- Classic white pixel arrow pointer -->
      <polygon points="840,42 840,148 872,120 894,162 914,152 892,110 928,108" fill="#ffffff" stroke="#111111" stroke-width="6" stroke-linejoin="miter"/>
    </svg>`,
    bubbleSvg: () => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <!-- Top y=0..92: pixel folder + classic cursor -->
      <path d="M276,26 L312,26 L322,38 L368,38 L368,86 L276,86 Z" fill="#f7d25b" stroke="#222" stroke-width="3.5"/>
      <rect x="281" y="48" width="82" height="34" fill="#ffe585" stroke="#222" stroke-width="2.5"/>
      <polygon points="392,14 392,78 412,62 426,88 438,82 424,56 446,55" fill="#ffffff" stroke="#111" stroke-width="4" stroke-linejoin="miter"/>
    </svg>`
  },

  'acrylic-shaker': {
    name: '亚克力流麻透明挂件',
    desc: '适合二次元、谷圈、萌宠、追星小卡：晶莹亚克力厚边折射 + 金属钥匙扣圆环与流沙星屑破框',
    bg: '#271a38',
    window: [92, 508, 773, 608],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="acbg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#221536"/>
          <stop offset="55%" stop-color="#441b3c"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#acbg)"/>
      <!-- Thick translucent acrylic inner slab -->
      <rect x="64" y="480" width="829" height="664" rx="46" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-opacity="0.78" stroke-width="7"/>
      <rect x="78" y="494" width="801" height="636" rx="36" fill="#fff5fa" fill-opacity="0.12" stroke="#ffd8f0" stroke-opacity="0.55" stroke-width="3"/>
      <rect x="0" y="1152" width="957" height="126" fill="${accent}"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <!-- Diagonal glass specular sheen across acrylic window -->
      <polygon points="140,508 265,508 110,820 92,740" fill="#ffffff" opacity="0.22"/>
      <polygon points="310,508 355,508 140,940 105,940" fill="#ffffff" opacity="0.13"/>
      <rect x="92" y="508" width="773" height="608" rx="28" fill="none" stroke="#ffffff" stroke-opacity="0.85" stroke-width="5"/>
      <!-- Floating holographic glitter flakes -->
      <polygon points="148,568 158,588 178,598 158,608 148,628 138,608 118,598 138,588" fill="#fff3b0" opacity="0.9"/>
      <circle cx="812" cy="1055" r="10" fill="#ffd1f2" opacity="0.85"/>
      <circle cx="782" cy="1078" r="6" fill="#fff3b0" opacity="0.85"/>
    </svg>`,
    pendantSvg: () => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Gold keychain ring & acrylic eyelet tab breaking top center -->
      <rect x="466" y="74" width="120" height="64" rx="28" fill="#ffffff" fill-opacity="0.72" stroke="#ffe5f6" stroke-width="5"/>
      <circle cx="526" cy="96" r="14" fill="#271a38" stroke="#f0c36d" stroke-width="5"/>
      <circle cx="526" cy="48" r="36" fill="none" stroke="#f5cb6e" stroke-width="11"/>
      <circle cx="526" cy="48" r="36" fill="none" stroke="#fff7d4" stroke-width="3"/>
      <!-- Glitter charms around top edges -->
      <path d="M236,78 L244,102 L268,110 L244,118 L236,142 L228,118 L204,110 L228,102 Z" fill="#fff1a8" stroke="#c88d2c" stroke-width="2.5"/>
      <path d="M816,74 L824,98 L848,106 L824,114 L816,138 L808,114 L784,106 L808,98 Z" fill="#ffd4f0" stroke="#b55994" stroke-width="2.5"/>
    </svg>`,
    bubbleSvg: () => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <rect x="322" y="48" width="66" height="40" rx="16" fill="#ffffff" fill-opacity="0.82" stroke="#f0c36d" stroke-width="3"/>
      <circle cx="355" cy="30" r="22" fill="none" stroke="#f5cb6e" stroke-width="7"/>
      <circle cx="355" cy="30" r="22" fill="none" stroke="#fff7d4" stroke-width="2"/>
      <path d="M276,28 L282,46 L300,52 L282,58 L276,76 L270,58 L252,52 L270,46 Z" fill="#fff1a8" stroke="#c88d2c" stroke-width="2"/>
      <path d="M424,32 L430,48 L446,54 L430,60 L424,76 L418,60 L402,54 L418,48 Z" fill="#ffd4f0" stroke="#b55994" stroke-width="2"/>
    </svg>`
  },

  'parcel-box': {
    name: '拆快递纸箱封条',
    desc: '小红书爆款拟物风格，适合宠物探箱、搞笑自拍、送礼惊喜：牛皮纸箱 + 撕开红封条破框',
    bg: '#59331c',
    window: [88, 506, 781, 610],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="kbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#472613"/>
          <stop offset="48%" stop-color="#6e4124"/>
          <stop offset="100%" stop-color="#9e673e"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#kbg)"/>
      <!-- Kraft box inner shadow + shipping label border -->
      <rect x="64" y="484" width="829" height="652" rx="12" fill="#e8c89b" stroke="#85522c" stroke-width="5"/>
      <rect x="0" y="1148" width="957" height="130" fill="${accent}"/>
      <!-- Red fragile shipping tape stripe across bottom rim -->
      <rect x="0" y="1136" width="957" height="22" fill="#fff2d6" opacity="0.85"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="88" y="506" width="781" height="610" rx="6" fill="none" stroke="#85522c" stroke-width="5"/>
      <!-- Cute red wax/parcel stamp corner -->
      <circle cx="808" cy="566" r="38" fill="#c92920" fill-opacity="0.85" stroke="#fff3d6" stroke-width="3" stroke-dasharray="6 4"/>
      <text x="808" y="576" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="28" font-weight="700" fill="#fff3d6">急件</text>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Opened corrugated cardboard top flaps breaking above y=114 -->
      <polygon points="48,120 112,38 518,62 518,126" fill="#d8ae7b" stroke="#6e4124" stroke-width="5"/>
      <polygon points="1005,120 941,38 535,62 535,126" fill="#cfa16a" stroke="#6e4124" stroke-width="5"/>
      <!-- Torn festive red packing tape across center seam -->
      <path d="M446,34 L608,34 L600,56 L610,78 L600,100 L608,128 L446,128 L454,100 L444,78 L454,56 Z" fill="${accent}" stroke="#871913" stroke-width="3"/>
      <text x="526" y="92" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="34" font-weight="700" fill="#ffefc9">拆箱</text>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <polygon points="256,88 286,34 358,48 358,90" fill="#d8ae7b" stroke="#6e4124" stroke-width="3.5"/>
      <polygon points="468,88 438,34 366,48 366,90" fill="#cfa16a" stroke="#6e4124" stroke-width="3.5"/>
      <path d="M332,20 L392,20 L388,40 L394,62 L388,88 L332,88 L338,62 L331,40 Z" fill="${accent}" stroke="#871913" stroke-width="2.5"/>
      <text x="362" y="64" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="22" font-weight="700" fill="#ffefc9">拆</text>
    </svg>`
  },

  'mahjong-lucky': {
    name: '国潮立体麻将牌框',
    desc: '春节亲友群通吃爆款：翡翠绿×象牙白立体厚麻将牌体 + 顶部「發/中」迷你麻将角破框',
    bg: '#0c4f38',
    window: [92, 506, 773, 608],
    bubbleY: 8,
    coverOverlaySvg: (accent) => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mjbg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b4a34"/>
          <stop offset="52%" stop-color="#136b4b"/>
          <stop offset="100%" stop-color="${accent}"/>
        </linearGradient>
      </defs>
      <rect width="957" height="1278" fill="url(#mjbg)"/>
      <!-- Ivory mahjong tile face frame -->
      <rect x="64" y="480" width="829" height="658" rx="40" fill="#fbf5e6" stroke="#e4cfa6" stroke-width="7"/>
      <rect x="0" y="1148" width="957" height="130" fill="${accent}"/>
      <line x1="64" y1="1148" x2="893" y2="1148" stroke="#f5d48a" stroke-width="5"/>
    </svg>`,
    photoFrameSvg: () => `<svg width="957" height="1278" xmlns="http://www.w3.org/2000/svg">
      <rect x="92" y="506" width="773" height="608" rx="24" fill="none" stroke="#187a56" stroke-width="6"/>
      <rect x="104" y="518" width="749" height="584" rx="18" fill="none" stroke="#d93829" stroke-width="2.5" opacity="0.7"/>
    </svg>`,
    pendantSvg: (accent) => `<svg width="1053" height="1746" xmlns="http://www.w3.org/2000/svg">
      <!-- Two tilted 3D mini mahjong tiles ("發" & "中") breaking top rim -->
      <g transform="rotate(-10 440 94)">
        <rect x="378" y="34" width="118" height="134" rx="18" fill="#147a54" stroke="#083d29" stroke-width="5"/>
        <rect x="386" y="42" width="102" height="118" rx="14" fill="#fbf5e6" stroke="#d9c69e" stroke-width="3"/>
        <text x="437" y="122" text-anchor="middle" font-family="Songti SC, STSong, serif" font-size="74" font-weight="700" fill="#147a54">發</text>
      </g>
      <g transform="rotate(9 612 96)">
        <rect x="556" y="36" width="118" height="134" rx="18" fill="${accent}" stroke="#6e130e" stroke-width="5"/>
        <rect x="564" y="44" width="102" height="118" rx="14" fill="#fbf5e6" stroke="#d9c69e" stroke-width="3"/>
        <text x="615" y="124" text-anchor="middle" font-family="Songti SC, STSong, serif" font-size="74" font-weight="700" fill="${accent}">中</text>
      </g>
    </svg>`,
    bubbleSvg: (accent) => `<svg width="480" height="384" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-8 320 52)">
        <rect x="284" y="14" width="66" height="74" rx="11" fill="#147a54" stroke="#083d29" stroke-width="3"/>
        <rect x="289" y="19" width="56" height="64" rx="8" fill="#fbf5e6"/>
        <text x="317" y="64" text-anchor="middle" font-family="Songti SC, STSong, serif" font-size="40" font-weight="700" fill="#147a54">發</text>
      </g>
      <g transform="rotate(8 400 54)">
        <rect x="366" y="16" width="66" height="74" rx="11" fill="${accent}" stroke="#6e130e" stroke-width="3"/>
        <rect x="371" y="21" width="56" height="64" rx="8" fill="#fbf5e6"/>
        <text x="399" y="66" text-anchor="middle" font-family="Songti SC, STSong, serif" font-size="40" font-weight="700" fill="${accent}">中</text>
      </g>
    </svg>`
  }
};

async function composeCover(image, style, { accent = '#d93829', offsetX = 0, offsetY = 0, zoom = 1 } = {}) {
  const [wx, wy, ww, wh] = style.window;
  const { data, width: iw, height: ih, clear } = image;
  const isCutout = clear > 0.1;

  const baseScale = isCutout
    ? Math.min((ww * 0.92) / iw, (wh * 0.92) / ih) * zoom
    : Math.max(ww / iw, wh / ih) * zoom;
  const dw = Math.max(1, Math.round(iw * baseScale));
  const dh = Math.max(1, Math.round(ih * baseScale));

  const resized = await sharp(data).resize(dw, dh, { fit: 'fill' }).png().toBuffer();

  let photoTile;
  if (isCutout) {
    const ox = Math.floor((ww - dw) / 2 + offsetX);
    const oy = Math.floor((wh - dh) / 2 + offsetY);
    const left = Math.max(0, -ox), top = Math.max(0, -oy);
    const cropW = Math.min(ww - Math.max(0, ox), dw - left);
    const cropH = Math.min(wh - Math.max(0, oy), dh - top);
    const piece = await sharp(resized).extract({ left, top, width: Math.max(1, cropW), height: Math.max(1, cropH) }).png().toBuffer();
    photoTile = await sharp({ create: { width: ww, height: wh, channels: 4, background: style.bg } })
      .composite([{ input: piece, left: Math.max(0, ox), top: Math.max(0, oy) }])
      .png().toBuffer();
  } else {
    const cropLeft = Math.max(0, Math.min(dw - ww, Math.floor((dw - ww) / 2 - offsetX)));
    const cropTop = Math.max(0, Math.min(dh - wh, Math.floor((dh - wh) * 0.32 - offsetY)));
    photoTile = await sharp(resized).extract({ left: cropLeft, top: cropTop, width: ww, height: wh }).png().toBuffer();
  }

  const maskSvg = Buffer.from(`<svg width="${ww}" height="${wh}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${ww}" height="${wh}" rx="12" fill="#fff"/>
  </svg>`);
  const maskedPhoto = await sharp(photoTile).ensureAlpha().composite([{ input: maskSvg, blend: 'dest-in' }]).png().toBuffer();

  return sharp({ create: { width: 957, height: 1278, channels: 4, background: style.bg } })
    .composite([
      { input: Buffer.from(style.coverOverlaySvg(accent)), left: 0, top: 0 },
      { input: maskedPhoto, left: wx, top: wy },
      { input: Buffer.from(style.photoFrameSvg(accent)), left: 0, top: 0 }
    ])
    .flatten({ background: style.bg })
    .png()
    .toBuffer();
}

export async function decorate(inputPath, destDir, onlyStyle, opts = {}) {
  const image = await normalized(inputPath);
  const accent = opts.accent ?? '#d93829';
  const keys = onlyStyle ? [onlyStyle] : Object.keys(STYLES);
  for (const k of keys) {
    if (!STYLES[k]) throw new Error(`未知装饰风格 "${k}"，可用: ${Object.keys(STYLES).join(', ')}`);
  }

  await fs.mkdir(destDir, { recursive: true });
  const reports = {}, tiles = [], zipFiles = {};

  for (const key of keys) {
    const style = STYLES[key];
    const dir = keys.length === 1 ? destDir : join(destDir, key);
    await fs.mkdir(dir, { recursive: true });

    const coverPng = await composeCover(image, style, { accent, offsetX: opts.offsetX, offsetY: opts.offsetY, zoom: opts.zoom });
    const pendantPng = await sharp(Buffer.from(style.pendantSvg(accent))).png().toBuffer();
    const bRaw = await sharp(Buffer.from(style.bubbleSvg(accent))).ensureAlpha().raw().toBuffer();
    bRaw.fill(0, 96 * 480 * 4, 312 * 480 * 4);
    const bubblePng = await sharp(bRaw, { raw: { width: 480, height: 384, channels: 4 } }).png().toBuffer();

    await fs.writeFile(join(dir, 'art.png'), coverPng);
    await fs.writeFile(join(dir, 'pendant.png'), pendantPng);
    await fs.writeFile(join(dir, 'bubble.png'), bubblePng);

    const plan = {
      cover: 'art.png',
      pendant: [{ image: 'pendant.png', trim: false, box: [0, 0, 1053, 1746] }],
      bubble: [{ image: 'bubble.png', trim: false, box: [0, 0, 480, 384] }],
      bubbleY: style.bubbleY
    };
    await fs.writeFile(join(dir, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
    reports[key] = await deliver(dir);

    if (keys.length > 1) {
      const obj = {};
      for (const [kind, name] of Object.entries(uploadNames)) {
        const buf = await fs.readFile(join(dir, 'result/upload', name));
        zipFiles[style.name + '/' + name] = buf;
        obj[kind] = buf;
      }
      const { packet, chat } = scenes(obj, style.bubbleY);
      tiles.push(`<section>${packet}<h2>${style.name}</h2><p class="desc">${style.desc}</p>${chat}</section>`);
    }
  }

  if (keys.length > 1) {
    const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>万能原图装饰 · ${keys.length} 套异形红包对比</title><style>${css}*{box-sizing:border-box}body{max-width:1480px;margin:24px auto;padding:0 16px;font-family:-apple-system,"PingFang SC",sans-serif;color:#2e2721;background:#f5f0e8}main{display:flex;gap:22px;justify-content:center;flex-wrap:wrap}section{text-align:center;width:min(264px,92vw)}h2{font-size:17px;margin:12px 0 4px}.desc{font-size:12px;color:#746b62;min-height:36px;margin:0 0 12px}nav{margin-bottom:20px}button{font:inherit;padding:7px 14px;background:#fffaf0;color:#922714;border:1px solid #d2b096;border-radius:8px;cursor:pointer;margin-right:6px}button[aria-pressed=true]{background:#952515;color:#fff}</style><h1>万能原图装饰 · 零失真 ${keys.length} 款异形红包对比</h1><nav><button data-k="long">长提示</button><button data-k="clean">隐藏界面</button><button data-k="off">隐藏挂件</button></nav><main>${tiles.join('')}</main><script>document.querySelectorAll("button").forEach(b=>b.onclick=()=>b.setAttribute("aria-pressed",document.body.classList.toggle(b.dataset.k)))</script></html>`;
    await fs.writeFile(join(destDir, 'preview.html'), html);
    const z = zipSync(zipFiles, { level: 0 });
    const chk = unzipSync(z);
    if (!Object.keys(zipFiles).every(k => Buffer.from(chk[k]).equals(zipFiles[k]))) throw new Error('ZIP 校验失败');
    await fs.writeFile(join(destDir, `hongbao-all-${keys.length}.zip`), z);
  }
  return reports;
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
    console.error(`用法: node scripts/decorate.mjs <原图路径> <输出目录> [风格: ${Object.keys(STYLES).join('|')}] [--accent=#d93829] [--offset-y=0] [--zoom=1]`);
    process.exit(1);
  }
  decorate(pos[0], pos[1], pos[2], {
    accent: flags.accent,
    offsetX: flags['offset-x'] ? Number(flags['offset-x']) : 0,
    offsetY: flags['offset-y'] ? Number(flags['offset-y']) : 0,
    zoom: flags.zoom ? Number(flags.zoom) : 1
  }).then(r => console.log(JSON.stringify(r, null, 2)))
    .catch(e => { console.error(e.message); process.exitCode = 1; });
}
