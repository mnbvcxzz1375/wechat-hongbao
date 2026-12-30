// node scripts/test-v3.mjs — tests v3.0 popout.mjs (zero-frame 3D floating subject pop-out + real subject bubble peek)
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { popout, THEMES } from './popout.mjs';
import { packSingle, composeSingle3D, SINGLE_THEMES, SINGLE_STYLES } from './single.mjs';
import { inspect } from './pack.mjs';
import { auditProject } from './audit.mjs';

const root = await mkdtemp(join(tmpdir(), 'hongbao-v3-'));
try {
  // Synthetic transparent character cutout (wide ears + paws)
  const heroSvg = Buffer.from(`<svg width="500" height="500" xmlns="http://www.w3.org/2000/svg">
    <circle cx="250" cy="220" r="130" fill="#e69a5c" stroke="#5e2e14" stroke-width="8"/>
    <polygon points="145,140 120,40 200,105" fill="#e69a5c" stroke="#5e2e14" stroke-width="8"/>
    <polygon points="355,140 380,40 300,105" fill="#e69a5c" stroke="#5e2e14" stroke-width="8"/>
    <ellipse cx="250" cy="390" rx="150" ry="90" fill="#f5c99b" stroke="#5e2e14" stroke-width="8"/>
  </svg>`);
  const heroPng = join(root, 'hero.png');
  await sharp(heroSvg).png().toFile(heroPng);

  // Test peek mode + standee mode
  const peekDir = join(root, 'peek');
  const r1 = await popout(heroPng, peekDir, { theme: 'crimson', bubble: 'peek', subjectScale: 1.12 });
  assert.equal(r1.cutoutSource, 'alpha');
  assert.equal(r1.report.bubble.forbiddenPixels, 0);
  assert.ok(r1.report.pendant.outsideBodyPixels > 10000, '3D pop-out pendant must break boldly outside body');

  const a1 = await auditProject(peekDir);
  assert.equal(a1.passed, true, 'v3 popout must pass visual audit cleanly: ' + JSON.stringify(a1.suggestions));
  assert.ok(a1.metrics.wishesBgLuma < 110);

  const standeeDir = join(root, 'standee');
  const r2 = await popout(heroPng, standeeDir, { theme: 'starlight', bubble: 'standee' });
  assert.equal(r2.report.bubble.forbiddenPixels, 0);
  const bBuf = await readFile(join(standeeDir, 'result/upload/气泡挂件.png'));
  await inspect(bBuf, 'bubble');

  // Test v3.2 single.mjs: all 5 radical styles (riso-pop, manga-ink, velvet-minimal, acid-chrome, arch) + packSingle!
  let firstCoverPath = null;
  for (const style of SINGLE_STYLES) {
    const dir = join(root, 'single-' + style);
    const sc = await composeSingle3D(heroPng, dir, { style, theme: 'crimson' });
    assert.equal(sc.mode, 'single-image');
    assert.ok(sc.report.cover.bytes <= 500000);
    const sa = await auditProject(dir);
    assert.equal(sa.passed, true, `single-image ${style} must pass audit: ` + JSON.stringify(sa.suggestions));
    assert.ok(sa.metrics.wishesBgLuma < 110, `${style} wishes too bright: ${sa.metrics.wishesBgLuma}`);
    if (!firstCoverPath) firstCoverPath = join(dir, 'result/upload/封面图.jpg');
  }

  const singlePackDir = join(root, 'single-pack');
  const sp = await packSingle(firstCoverPath, singlePackDir, { shiftDown: 30, textShade: 0.12, bottomBlend: 0.25 });
  assert.equal(sp.mode, 'single-image');
  assert.ok(sp.report.cover.bytes <= 500000);

  console.log(`OK v3.2 • popout (${Object.keys(THEMES).length} themes) + single-image (${SINGLE_STYLES.length} radical styles x zero-pendant + shiftDown + audit pass)`);
} finally {
  await rm(root, { recursive: true, force: true });
}
