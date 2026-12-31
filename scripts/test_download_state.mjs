#!/usr/bin/env node
// Dependency-free regression tests for the actual gallery download handlers.
// Run: node --test scripts/test_download_state.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const generator = readFileSync(new URL('./build_gallery_100_v9.mjs', import.meta.url), 'utf8');
const zipStart = '/* ---------- Pure-JS Zero-Dependency CRC32 + Uncompressed ZIP Builder ---------- */';
const zipEnd = 'function triggerBlobDownload(';
const start = '/* ---------- 100%-Working Export / Download Modal (Online Full-Res Fetch + Offline Fallback) ---------- */';
const end = '/* ---------- Delegated Click Handling on All 100 Cards ---------- */';
function between(source, first, last) {
  const startIndex = source.indexOf(first), endIndex = source.indexOf(last, startIndex);
  assert.ok(startIndex >= 0 && endIndex > startIndex, 'Expected source markers');
  return source.slice(startIndex, endIndex);
}
const handlers = between(page, start, end);
const zipBuilder = between(page, zipStart, zipEnd);
const bytes = value => new TextEncoder().encode(value);
const asText = value => new TextDecoder().decode(value);

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
function gate() {
  const started = deferred(), release = deferred();
  return { started: started.promise, release: release.resolve,
    wait: async () => { started.resolve(); await release.promise; } };
}
function deferredQueue() {
  const queued = new Map();
  return {
    pause(key) {
      const latch = gate();
      if (!queued.has(key)) queued.set(key, []);
      queued.get(key).push(latch);
      return latch;
    },
    async wait(key) {
      const q = queued.get(key);
      if (q?.length) await q.shift().wait();
    }
  };
}

const cover = '封面图.jpg';
const pendant = '封面挂件.png';
const bubble = '气泡挂件.png';
const PSD = 'proof/分层源文件.psd';
const BG = 'optional/bubble-background.jpg';
const NOTE = '说明.txt';
const fullNames = ['upload/' + cover, 'upload/' + pendant, 'upload/' + bubble, 'report.json', BG, PSD, NOTE];
const ordinaryNames = ['upload/' + cover, 'report.json'];

function fixture(name, number) {
  // Labels, not real artwork: no external downloads or account permissions.
  return {
    meta: { num: number, title: name, fp: name + '-fp', si: name + '-si', fpZipKB: 12, siZipKB: 4 },
    fpCover: 'synthetic-fp-cover', fpPendant: 'synthetic-fp-pendant',
    fpBubble: 'synthetic-fp-bubble', siCover: 'synthetic-si-cover'
  };
}
const designs = [fixture('A', '001'), fixture('B', '002')];
const dirFor = (index, full) => designs[index].meta[full ? 'fp' : 'si'];
const filename = (index, full) => designs[index].meta.num + '-' + dirFor(index, full) + '-' +
  (full ? '完整权限全套包' : '普通用户单图') + '.zip';

function harness() {
  const requests = [], downloads = [], toasts = [];
  const assets = new Map(), revoked = new Set();
  const fetches = deferredQueue(), psds = deferredQueue();
  const elements = new Map();
  const makeElement = () => ({
    style: {}, parentElement: { style: {} }, children: [], listeners: new Map(),
    addEventListener(type, listener) { this.listeners.set(type, listener); },
    appendChild(child) { this.children.push(child); },
    querySelector() { return this.button ??= makeElement(); }
  });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement());
      return elements.get(id);
    },
    createElement() { return makeElement(); }
  };
  let id = 0;
  const sandbox = vm.createContext({
    Blob, TextEncoder, atob, document, location: { protocol: 'http:' },
    WS_ROOT: '/synthetic', getItemAssets: index => designs[index], openModal() {}, copyText() {},
    showToast: message => toasts.push(message),
    async fetch(url) {
      const [, , dir, encoded] = url.split('/');
      const name = decodeURIComponent(encoded), key = dir + '/' + name;
      requests.push(key);
      await fetches.wait(key);
      return { ok: true, arrayBuffer: async () => bytes(key).buffer };
    },
    URL: {
      createObjectURL(blob) {
        const url = 'blob:synthetic/' + ++id;
        assets.set(url, blob);
        return url;
      },
      revokeObjectURL(url) { revoked.add(url); assets.delete(url); }
    },
    async buildClientPsd(c, p, b) {
      const labels = await Promise.all([c, p, b].map(async url =>
        url ? asText(await assets.get(url).arrayBuffer()) : ''));
      await psds.wait(labels[0]);
      return { psdBytes: bytes('PSD/' + labels.join('|')), bubbleBgBytes: bytes('BG/' + labels[0]) };
    },
    triggerBlobDownload: (blob, name) => downloads.push({ blob, name })
  });
  vm.runInContext(zipBuilder + handlers, sandbox);
  return {
    select: (index, full = false) => vm.runInContext('openDownload(' + index + ', ' + JSON.stringify(full ? 'fp' : 'si') + ')', sandbox),
    zip: () => document.getElementById('dl-zip-js').listeners.get('click')(),
    psd: () => document.getElementById('dl-psd-js').listeners.get('click')(),
    pauseFetch: (dir, name) => fetches.pause(dir + '/' + name),
    pausePsd: dir => psds.pause(dir + '/' + cover),
    requests, downloads, toasts, assets, revoked
  };
}

// Parse the real uncompressed ZIP produced by index.html, not mocked file names.
async function readZip(blob) {
  const archive = Buffer.from(await blob.arrayBuffer()), entries = new Map();
  let offset = 0;
  while (archive.readUInt32LE(offset) === 0x04034b50) {
    assert.equal(archive.readUInt16LE(offset + 8), 0, 'STORE format');
    const size = archive.readUInt32LE(offset + 18);
    const nameSize = archive.readUInt16LE(offset + 26), extraSize = archive.readUInt16LE(offset + 28);
    const name = archive.toString('utf8', offset + 30, offset + 30 + nameSize);
    const begin = offset + 30 + nameSize + extraSize;
    assert.ok(!entries.has(name), 'No duplicate ZIP member');
    entries.set(name, archive.toString('utf8', begin, begin + size));
    offset = begin + size;
  }
  assert.equal(archive.readUInt32LE(offset), 0x02014b50, 'Central directory present');
  assert.equal(archive.readUInt32LE(archive.length - 22), 0x06054b50, 'EOCD present');
  assert.equal(archive.readUInt16LE(archive.length - 12), entries.size);
  return entries;
}

async function checkZip(download, index, full) {
  const dir = dirFor(index, full);
  assert.equal(download.name, filename(index, full));
  const entries = await readZip(download.blob);
  assert.deepEqual([...entries.keys()], full ? fullNames : ordinaryNames);
  assert.equal(entries.get('upload/' + cover), dir + '/' + cover);
  assert.equal(entries.get('report.json'), dir + '/report.json');
  if (full) {
    assert.equal(entries.get('upload/' + pendant), dir + '/' + pendant);
    assert.equal(entries.get('upload/' + bubble), dir + '/' + bubble);
    assert.equal(entries.get(BG), 'BG/' + dir + '/' + cover);
    assert.equal(entries.get(PSD), 'PSD/' + [cover, pendant, bubble].map(name => dir + '/' + name).join('|'));
  }
}
function checkClean(h) { assert.equal(h.assets.size, 0, 'All temporary asset URLs revoked'); }

test('generator and deployed HTML share the exact export section', () => {
  // Source lives in a JS template literal; decode its escaped backticks, dollars and backslashes.
  const generated = between(generator, start, end).replace(/\\([\\\x60$])/g, '$1');
  assert.equal(generated, handlers);
});

test('unchanged ordinary ZIP baseline', async () => {
  const h = harness();
  h.select(0);
  await h.zip();
  await checkZip(h.downloads[0], 0, false);
  assert.equal(h.toasts.at(-1), '已下载：' + filename(0, false));
  checkClean(h);
});

test('unchanged full ZIP baseline with synthetic mode flag', async () => {
  const h = harness();
  h.select(0, true);
  await h.zip();
  await checkZip(h.downloads[0], 0, true);
  checkClean(h);
});

test('ordinary ZIP retains A when B is selected while fetching A art', async () => {
  const h = harness(), hold = h.pauseFetch('A-si', cover);
  h.select(0);
  const pending = h.zip();
  await hold.started;
  h.select(1);
  hold.release();
  await pending;
  await checkZip(h.downloads[0], 0, false);
  assert.equal(h.toasts.at(-1), '已下载：' + filename(0, false));
  checkClean(h);
});

test('ordinary ZIP retains A when B is selected while fetching A report', async () => {
  const h = harness(), hold = h.pauseFetch('A-si', 'report.json');
  h.select(0);
  const pending = h.zip();
  await hold.started;
  h.select(1);
  hold.release();
  await pending;
  await checkZip(h.downloads[0], 0, false);
  assert.equal(h.toasts.at(-1), '已下载：' + filename(0, false));
  checkClean(h);
});

test('repeat clicks and B export remain independent when A completes out of order', async () => {
  const h = harness(), first = h.pauseFetch('A-si', cover), second = h.pauseFetch('A-si', cover);
  h.select(0);
  const a1 = h.zip();
  await first.started;
  const a2 = h.zip();
  await second.started;
  h.select(1);
  await h.zip();
  second.release(); await a2;
  first.release(); await a1;
  assert.equal(h.downloads.length, 3);
  await checkZip(h.downloads[0], 1, false);
  await checkZip(h.downloads[1], 0, false);
  await checkZip(h.downloads[2], 0, false);
  checkClean(h);
});

test('ordinary synthetic ZIP never adds extras after another mode is selected', async () => {
  const h = harness(), hold = h.pauseFetch('A-si', cover);
  h.select(0, false); const pending = h.zip();
  await hold.started;
  h.select(1, true); hold.release();
  await pending;
  await checkZip(h.downloads[0], 0, false);
  assert.ok(!h.requests.some(x => x.startsWith('B-fp/')));
  checkClean(h);
});

test('full synthetic ZIP retains extras after ordinary mode is selected', async () => {
  const h = harness(), hold = h.pauseFetch('A-fp', cover);
  h.select(0, true); const pending = h.zip();
  await hold.started;
  h.select(1, false); hold.release();
  await pending;
  await checkZip(h.downloads[0], 0, true);
  assert.ok(!h.requests.some(x => x.startsWith('B-si/')));
  checkClean(h);
});

test('full synthetic ZIP retains filename after selection changes during PSD assembly', async () => {
  const h = harness(), hold = h.pausePsd('A-fp');
  h.select(0, true); const pending = h.zip();
  await hold.started;
  h.select(1, true); hold.release();
  await pending;
  await checkZip(h.downloads[0], 0, true);
  assert.equal(h.toasts.at(-1), '已下载：' + filename(0, true));
  checkClean(h);
});

test('PSD download is named for its original selection during asynchronous assembly', async () => {
  const h = harness(), hold = h.pausePsd('A-fp');
  h.select(0, true);
  const pending = h.psd();
  await hold.started;
  h.select(1, true); hold.release();
  await pending;
  assert.equal(h.downloads[0].name, 'A-fp-分层源文件.psd');
  assert.equal(asText(await h.downloads[0].blob.arrayBuffer()), 'PSD/' +
    [cover, pendant, bubble].map(name => 'A-fp/' + name).join('|'));
  checkClean(h);
});

test('PSD button does nothing without a full selection', async () => {
  const h = harness();
  await h.psd();
  h.select(0);
  await h.psd();
  assert.equal(h.downloads.length, 0);
  assert.equal(h.requests.length, 0);
  checkClean(h);
});
