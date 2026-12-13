// Automatic plain-version bump (owner 2026-12-10): every update runs
// `npm run version:bump` -> V1.2, V1.3, V1.4 ... so dev/public are
// always trackable by a known plain number.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function nextVersion(v) {
  const m = /^V(\d+)\.(\d+)$/.exec(v);
  if (!m) throw new Error(`bad GAME_VERSION: ${v}`);
  return `V${m[1]}.${Number(m[2]) + 1}`;
}

/** Keep the pre-React boot stamp in index.html in sync (it froze at
 *  V3.47 while GAME_VERSION moved on — fixed 2026-12-12, V3.82). */
export function syncIndexVersion(html, version) {
  if (!/^V\d+\.\d+$/.test(version)) throw new Error(`bad version: ${version}`);
  // V3.134: index.html carries the __GAME_VERSION__ placeholder
  // (V3.129 single-source stamp, injected at build) — that IS synced.
  if (html.includes('إصدار __GAME_VERSION__')) return html;
  const out = html.replace(/إصدار V\d+\.\d+/, `إصدار ${version}`);
  if (out === html && !html.includes(`إصدار ${version}`)) {
    throw new Error('index.html boot version stamp not found');
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = new URL('../src/game/updateGuard.ts', import.meta.url);
  const src = readFileSync(path, 'utf8');
  const m = /export const GAME_VERSION = '(V\d+\.\d+)'/.exec(src);
  if (!m) throw new Error('GAME_VERSION not found');
  const next = nextVersion(m[1]);
  writeFileSync(path, src.replace(m[0], `export const GAME_VERSION = '${next}'`));
  const indexPath = new URL('../index.html', import.meta.url);
  writeFileSync(indexPath, syncIndexVersion(readFileSync(indexPath, 'utf8'), next));
  console.log(`${m[1]} -> ${next} (index.html boot stamp synced)`);
}
