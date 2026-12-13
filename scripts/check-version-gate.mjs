// V3.129 version gate: dist/index.html boot stamp must equal
// GAME_VERSION (src/game/updateGuard.ts, the one source) and no
// __GAME_VERSION__ placeholder may survive the build. Root: dev
// V3.128 code live while boot stamp still read V3.126.
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = fs.readFileSync(path.join(root, 'src/game/updateGuard.ts'), 'utf8');
const m = src.match(/GAME_VERSION = '(V[0-9.]+)'/);
if (!m) { console.error('version-gate FAIL: GAME_VERSION not found'); process.exit(1); }
const distHtml = path.join(root, 'dist/index.html');
if (!fs.existsSync(distHtml)) { console.error('version-gate FAIL: dist/index.html missing (build first)'); process.exit(1); }
const html = fs.readFileSync(distHtml, 'utf8');
if (html.includes('__GAME_VERSION__')) { console.error('version-gate FAIL: placeholder survived build'); process.exit(1); }
if (!html.includes(`إصدار ${m[1]}`)) { console.error(`version-gate FAIL: boot stamp != إصدار ${m[1]}`); process.exit(1); }
console.log(`version-gate ok: boot stamp إصدار ${m[1]}`);
