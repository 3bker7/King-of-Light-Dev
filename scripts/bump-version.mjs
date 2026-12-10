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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = new URL('../src/game/updateGuard.ts', import.meta.url);
  const src = readFileSync(path, 'utf8');
  const m = /export const GAME_VERSION = '(V\d+\.\d+)'/.exec(src);
  if (!m) throw new Error('GAME_VERSION not found');
  const next = nextVersion(m[1]);
  writeFileSync(path, src.replace(m[0], `export const GAME_VERSION = '${next}'`));
  console.log(`${m[1]} -> ${next}`);
}
