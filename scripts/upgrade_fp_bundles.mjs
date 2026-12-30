#!/usr/bin/env node
// Batch-upgrades ALL 100 Full-Permission styles in CATALOG_100_V9 with the v9.2 full delivery bundle:
//   upload/ (封面图.jpg + 封面挂件.png + 气泡挂件.png)
//   optional/bubble-background.jpg (720x264)
//   proof/分层源文件.psd (1053x1746 genuine 5-layer Adobe Photoshop PSD!)
//   preview.html + report.json + 说明.txt
import { resolve } from 'node:path';
import { CATALOG_100_V9 } from './build_gallery_100_v9.mjs';
import { packageFullPermission } from '../wechat-hongbao/scripts/bundle.mjs';

const CONCURRENCY = 6;
let idx = 0, done = 0, totalPsdMB = 0, totalZipMB = 0;
const failures = [];

async function worker() {
  while (idx < CATALOG_100_V9.length) {
    const cur = idx++;
    const it = CATALOG_100_V9[cur];
    const dir = resolve('series', it.fp);
    try {
      const res = await packageFullPermission(dir, { bubbleY: it.isV9 ? 42 : 25, title: it.title });
      done++;
      totalPsdMB += res.psdBytes / (1024 * 1024);
      totalZipMB += res.zipBytes / (1024 * 1024);
      if (done % 20 === 0 || done === CATALOG_100_V9.length) {
        console.log(`Progress: ${done}/${CATALOG_100_V9.length} (last: ${it.fp}, zip=${(res.zipBytes / 1024 / 1024).toFixed(2)}MB, psd=${(res.psdBytes / 1024 / 1024).toFixed(2)}MB)`);
      }
    } catch (e) {
      failures.push({ id: it.fp, err: e.message });
      console.error('FAIL', it.fp, e.message);
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log(JSON.stringify({
  upgraded: done,
  expected: CATALOG_100_V9.length,
  failed: failures.length,
  avgZipMB: +(totalZipMB / Math.max(1, done)).toFixed(2),
  avgPsdMB: +(totalPsdMB / Math.max(1, done)).toFixed(2),
  failures
}, null, 2));
if (failures.length || done !== CATALOG_100_V9.length) process.exit(1);
