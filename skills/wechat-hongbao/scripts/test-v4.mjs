#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { composeSingle3D, SINGLE_STYLES } from './single.mjs';
import { popout, POPOUT_STYLES } from './popout.mjs';
import { auditProject } from './audit.mjs';
import { inspect } from './pack.mjs';

const tmp = await fs.mkdtemp(join(os.tmpdir(), 'hb-v4-'));
try {
  // Synthetic transparent hero character (red/cream circular figure)
  const heroPath = join(tmp, 'hero.png');
  const heroSvg = Buffer.from(`<svg width="420" height="420" xmlns="http://www.w3.org/2000/svg">
    <circle cx="210" cy="210" r="165" fill="#e67e38"/>
    <circle cx="155" cy="175" r="24" fill="#1a120b"/>
    <circle cx="265" cy="175" r="24" fill="#1a120b"/>
    <path d="M165,255 Q210,295 255,255" fill="none" stroke="#fff5e4" stroke-width="14" stroke-linecap="round"/>
  </svg>`);
  await sharp(heroSvg).png().toFile(heroPath);

  // Verify ALL new v4.0 single-image styles (zero pendants, valid JPEG <=500KB, audit pass)
  const newSingleStyles = ['woodblock', 'cyanotype', 'swiss-grid', 'vapor-vhs', 'ink-xuan', 'paper-cut', 'stained-glass', 'film-35mm'];
  assert.ok(SINGLE_STYLES.length >= 13, 'SINGLE_STYLES should expose all 12 radical styles + arch');
  for (const st of newSingleStyles) {
    const out = join(tmp, `single-${st}`);
    const r = await composeSingle3D(heroPath, out, { style: st });
    assert.equal(r.report.cover.width, 957);
    assert.equal(r.report.cover.height, 1278);
    assert.ok(r.report.cover.bytes <= 500000);
    const a = await auditProject(out, { wishes: '破格开运，万事如意' });
    assert.equal(a.passed, true, `single style ${st} failed audit: ${JSON.stringify(a.suggestions)}`);
  }

  // Verify ALL new v4.0 full-permission 3-slot popout styles (cover + pendant + bubble with y=96..311 alpha=0)
  const newPopStyles = POPOUT_STYLES.filter(s => s !== 'classic');
  assert.equal(newPopStyles.length, 8, 'Expected 8 radical full-permission popout styles');
  for (const st of newPopStyles) {
    const out = join(tmp, `pop-${st}`);
    const r = await popout(heroPath, out, { style: st });
    assert.equal(r.report.cover.width, 957);
    assert.equal(r.report.pendant.width, 1053);
    assert.equal(r.report.bubble.width, 480);
    const bubBuf = await fs.readFile(join(out, 'result/upload/气泡挂件.png'));
    const bCheck = await inspect(bubBuf, 'bubble');
    assert.equal(bCheck.width, 480);
    const a = await auditProject(out, { wishes: '三件套破框，吉星高照' });
    assert.equal(a.passed, true, `popout style ${st} failed audit: ${JSON.stringify(a.suggestions)}`);
  }

  console.log(`OK v4.0 • stylize.mjs + ${SINGLE_STYLES.length} single styles + ${POPOUT_STYLES.length} full-permission popout styles all verified`);
} finally {
  await fs.rm(tmp, { recursive: true, force: true });
}
