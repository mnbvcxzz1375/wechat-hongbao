// node scripts/test-v2.mjs — tests for v2.0 upgrades: cutout.mjs, audit.mjs, decorate.mjs
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { unzipSync } from 'fflate';
import { extractAlpha } from './cutout.mjs';
import { auditProject } from './audit.mjs';
import { decorate, STYLES } from './decorate.mjs';
import { inspect, run } from './pack.mjs';

const root = await mkdtemp(join(tmpdir(), 'hongbao-v2-'));
try {
  // 1. Test cutout.mjs: white background removal + preserving warm cream steam + clearing red knot hole
  const W = 200, H = 320;
  const svgScene = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#ffffff"/>
    <!-- Red knot loop with pure-white enclosed hole in top 20% -->
    <circle cx="100" cy="36" r="18" fill="#cc2211"/>
    <circle cx="100" cy="36" r="6" fill="#ffffff"/>
    <!-- Cream steam puff with brown outline & bright highlight (must NOT be punched!) -->
    <circle cx="48" cy="48" r="18" fill="#fffaf0" stroke="#7a4c2a" stroke-width="3"/>
    <circle cx="48" cy="48" r="5" fill="#fffcf5"/>
    <!-- Main red body -->
    <rect x="24" y="64" width="152" height="230" rx="10" fill="#d62920"/>
  </svg>`);
  const jpgPath = join(root, 'white-bg.jpg');
  const pngPath = join(root, 'cutout.png');
  await sharp(svgScene).jpeg({ quality: 96 }).toFile(jpgPath);
  const cut = await extractAlpha(jpgPath, pngPath, { clearTopHoles: 0.25, maxHoleArea: 240 });
  assert.ok(cut.clearRatio > 0.2, 'exterior white must become transparent');
  assert.equal(cut.clearedHoles, 1, 'should clear the single red-knot pure-white hole only');

  const cutRaw = await sharp(pngPath).ensureAlpha().raw().toBuffer();
  assert.equal(cutRaw[(36 * W + 100) * 4 + 3], 0, 'knot center hole must be transparent');
  assert.equal(cutRaw[(48 * W + 48) * 4 + 3], 255, 'warm cream steam center must stay opaque!');
  assert.equal(cutRaw[(180 * W + 100) * 4 + 3], 255, 'main body must stay opaque');

  // 2. Test decorate.mjs: all 5 themes on both a landscape game-like photo and a portrait photo
  const landscapeGame = join(root, 'game-16x9.jpg');
  await sharp({ create: { width: 1280, height: 720, channels: 3, background: '#26467a' } })
    .jpeg({ quality: 90 }).toFile(landscapeGame);

  const decAllDir = join(root, 'dec-all');
  const decReports = await decorate(landscapeGame, decAllDir);
  assert.deepEqual(Object.keys(decReports), Object.keys(STYLES));

  const allZip = unzipSync(await readFile(join(decAllDir, `hongbao-all-${Object.keys(STYLES).length}.zip`)));
  const imgKeys = Object.keys(allZip).filter(k => /\.(jpg|png)$/.test(k));
  assert.equal(imgKeys.length, Object.keys(STYLES).length * 3, 'all 10 themes must export 3 valid upload files each');
  for (const k of imgKeys) {
    const fn = k.split('/').pop();
    const type = fn === '封面图.jpg' ? 'cover' : fn === '封面挂件.png' ? 'pendant' : 'bubble';
    const rep = await inspect(allZip[k], type);
    if (type === 'bubble') assert.equal(rep.forbiddenPixels, 0);
  }
  for (const styleKey of Object.keys(STYLES)) {
    const stAudit = await auditProject(join(decAllDir, styleKey));
    assert.ok(stAudit.metrics.wishesBgLuma < 130, `${styleKey} wishesBgLuma too bright: ${stAudit.metrics.wishesBgLuma}`);
    assert.equal(stAudit.metrics.topCornerLeakPixels, 0);
  }

  // 3. Test audit.mjs: verify PNG rendering & metrics (including catching corner leak & bright wishes)
  const auditOne = await auditProject(join(decAllDir, 'handheld'));
  assert.ok((await readFile(auditOne.previews.packet)).length > 10000);
  assert.ok((await readFile(auditOne.previews.packetLong)).length > 10000);
  assert.ok((await readFile(auditOne.previews.chat)).length > 5000);
  assert.ok(auditOne.metrics.wishesBgLuma < 100, 'handheld dark screen header should give crisp text contrast');
  assert.equal(auditOne.metrics.topCornerLeakPixels, 0);

  // Synthetic narrow-shoulder master to verify corner-leak & duplicate-bubble detector triggers!
  const narrowDir = join(root, 'narrow');
  const narrowSvg = Buffer.from(`<svg width="600" height="1000" xmlns="http://www.w3.org/2000/svg">
    <path d="M300,20 Q580,220 580,500 L580,860 Q300,980 20,860 L20,500 Q20,220 300,20 Z" fill="#f0d5b8"/>
  </svg>`);
  await sharp(narrowSvg).png().toFile(join(root, 'narrow-master.png'));
  const peekBuf = await sharp({ create: { width: 200, height: 80, channels: 4, background: '#c92a2a' } })
    .extend({ top: 4, bottom: 4, left: 4, right: 4, background: '#00000000' }).png().toBuffer();
  await writeFile(join(root, 'narrow-peek.png'), peekBuf);
  const narrowPlan = {
    master: 'narrow-master.png',
    box: [10, 10, 1033, 1726],
    matte: '#f0d5b8',
    subjectBand: [35, 65, 50],
    bubble: [{ image: 'narrow-peek.png', box: [250, 2, 200, 90] }],
    bubbleY: 50
  };
  await writeFile(join(root, 'narrow-plan.json'), JSON.stringify(narrowPlan));
  await run(['build', join(root, 'narrow-plan.json'), join(narrowDir, 'result')]);
  await writeFile(join(narrowDir, 'plan.json'), JSON.stringify(narrowPlan));
  const leakAudit = await auditProject(narrowDir);
  assert.ok(leakAudit.metrics.topCornerLeakPixels > 120, 'should detect top corner leak on narrow arch');
  assert.ok(leakAudit.metrics.wishesBgLuma > 155, 'should flag overly bright wishes background');
  assert.equal(leakAudit.metrics.bubbleDuplicateRisk, true, 'should flag bubbleY overlapping subjectBand');
  assert.equal(leakAudit.passed, false);
  assert.ok(leakAudit.suggestions.length >= 3);

  console.log('OK v2.0 • cutout (white-bg + safe knot-hole guard), decorate (all 5 themes x 3 files), audit (PNG previews + corner-leak/luma/duplicate-bubble detection)');
} finally {
  await rm(root, { recursive: true, force: true });
}
