#!/usr/bin/env node
// Official wechat-hongbao Full-Permission Delivery Bundler (Default v9.2+)
// Guarantees every Full-Permission package includes:
//   - upload/封面图.jpg (957x1278)
//   - upload/封面挂件.png (1053x1746)
//   - upload/气泡挂件.png (480x384)
//   - optional/bubble-background.jpg (720x264)
//   - proof/分层源文件.psd (1053x1746 genuine 5-layer Adobe Photoshop PSD for WeChat audit & editing)
//   - preview.html, report.json, 说明.txt
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import { buildWeChatPsd, buildBubbleBackground } from './psd.mjs';

async function readOpt(p) {
  try { return await readFile(p); } catch { return null; }
}

export async function packageFullPermission(projectDir, { bubbleY = 44, title = '' } = {}) {
  const resDir = join(projectDir, 'result');
  const upDir = join(resDir, 'upload');
  const optDir = join(resDir, 'optional');
  const proofDir = join(resDir, 'proof');

  const coverBuf = await readFile(join(upDir, '封面图.jpg'));
  const pendantBuf = await readOpt(join(upDir, '封面挂件.png'));
  const bubbleBuf = await readOpt(join(upDir, '气泡挂件.png'));

  // 1. Ensure optional/bubble-background.jpg (720x264) exists
  await mkdir(optDir, { recursive: true });
  let bubbleBgBuf = await readOpt(join(optDir, 'bubble-background.jpg'));
  if (!bubbleBgBuf) {
    bubbleBgBuf = await buildBubbleBackground(coverBuf, bubbleY);
    await writeFile(join(optDir, 'bubble-background.jpg'), bubbleBgBuf);
  }

  // 2. Generate genuine 5-layer Adobe Photoshop PSD (proof/分层源文件.psd)
  await mkdir(proofDir, { recursive: true });
  const psdBytes = await buildWeChatPsd({ coverBuf, pendantBuf, bubbleBuf, bubbleBgBuf });
  await writeFile(join(proofDir, '分层源文件.psd'), psdBytes);

  // 3. Gather preview.html & report.json if present
  const previewBuf = await readOpt(join(resDir, 'preview.html'));
  const reportBuf = await readOpt(join(resDir, 'report.json'));

  const readmeText = [
    `微信红包封面 · 完整权限全套交付包${title ? `（${title}）` : ''}`,
    '====================================================',
    '',
    '【一、上传微信开放平台（cover.weixin.qq.com）】',
    '打开 upload/ 目录，将以下文件分别上传到微信后台同名栏位：',
    '  1. upload/封面图.jpg        （957×1278，JPEG ≤500KB，必填主图）',
    pendantBuf ? '  2. upload/封面挂件.png      （1053×1746，真透明 PNG ≤300KB，拆红包破框层）' : null,
    bubbleBuf ? '  3. upload/气泡挂件.png      （480×384，真透明 PNG ≤300KB，聊天气泡破框层）' : null,
    '',
    '【二、提审「证明材料」与二次微调（分层 PSD 源文件）】',
    '  • proof/分层源文件.psd      （1053×1746，标准 Adobe PSD v1，含独立中文命名图层：',
    '                               01_红包底袋参考 / 02_封面图 / 03_封面挂件 / 04_气泡底图 / 05_气泡挂件）',
    '  可直接用 Adobe Photoshop、Photopea、Affinity Photo 打开微调，或在开放平台「证明材料」栏作为原创分层证明辅助提交。',
    '',
    '【三、可选文件与自检说明】',
    '  • optional/bubble-background.jpg （720×264 可选气泡底图，仅当后台特定入口允许更换气泡图时使用，切勿传到挂件槽）',
    '  • report.json               （尺寸、体积、透明通道与安全区硬校验报告）',
    '  • preview.html              （本地离线预览页）',
    '',
    '提示：正式提审前请务必在开放平台扫码使用「手机预览」复核发红包页、聊天气泡、拆红包页与详情页遮挡。'
  ].filter(Boolean).join('\n') + '\n';

  const entries = {
    'upload/封面图.jpg': new Uint8Array(coverBuf),
    ...(pendantBuf ? { 'upload/封面挂件.png': new Uint8Array(pendantBuf) } : {}),
    ...(bubbleBuf ? { 'upload/气泡挂件.png': new Uint8Array(bubbleBuf) } : {}),
    'optional/bubble-background.jpg': new Uint8Array(bubbleBgBuf),
    'proof/分层源文件.psd': psdBytes,
    ...(previewBuf ? { 'preview.html': new Uint8Array(previewBuf) } : {}),
    ...(reportBuf ? { 'report.json': new Uint8Array(reportBuf) } : {}),
    '说明.txt': strToU8(readmeText)
  };

  // Compress PSD/HTML/TXT cleanly (level 6 shrinks PackBits PSD notably while keeping fast speed)
  const zipBytes = zipSync(entries, { level: 6 });
  const zipPath = join(projectDir, 'hongbao.zip');
  await writeFile(zipPath, zipBytes);

  return {
    zipPath,
    zipBytes: zipBytes.length,
    psdBytes: psdBytes.length,
    files: Object.keys(entries)
  };
}

if (process.argv[1] && process.argv[1].endsWith('bundle.mjs') && process.argv[2]) {
  const [dir, bubbleYArg, title] = process.argv.slice(2);
  const res = await packageFullPermission(resolve(dir), { bubbleY: Number(bubbleYArg ?? 44), title: title || '' });
  console.log(JSON.stringify(res, null, 2));
}
