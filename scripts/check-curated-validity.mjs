#!/usr/bin/env node
/** CURATED validity gate (Release Assurance D, V3.2741).
 * Every CURATED path exists, no duplicates, and no stale
 * GAME_VERSION pin beyond the recorded shrink-only ratchet
 * baseline (scripts/curated-stale-pin-baseline.json, inventoried
 * at V3.2740: 540 provenance-pin files). A new stale pin fails;
 * a healed baseline entry left in the baseline also fails, so
 * the baseline can only shrink. This static gate never replaces
 * running CURATED itself. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURATED } from './run-tests.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let fail = 0;
const ok = (c, name, detail = '') => {
  console.log(`${c ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!c) fail++;
};

const guard = readFileSync(join(root, 'src/game/updateGuard.ts'), 'utf8');
const version = guard.match(/GAME_VERSION = 'V3\.(\d+)'/)?.[1];
ok(Boolean(version), 'game version readable', version ? `V3.${version}` : 'missing');
const currentPin = Number(version);

ok(new Set(CURATED).size === CURATED.length, 'no duplicate CURATED paths',
  `${CURATED.length} entries`);
const missing = CURATED.filter((p) => !existsSync(join(root, p)));
ok(missing.length === 0, 'every CURATED path exists',
  missing.slice(0, 5).join(','));

const stale = CURATED.filter((p) => {
  if (!existsSync(join(root, p))) return false;
  const src = readFileSync(join(root, p), 'utf8');
  return [...src.matchAll(/GAME_VERSION\s*===\s*'V3\.(\d+)'/g)]
    .some((m) => Number(m[1]) !== currentPin);
}).sort();
let baseline = [];
try {
  baseline = JSON.parse(readFileSync(
    join(root, 'scripts/curated-stale-pin-baseline.json'), 'utf8')).files ?? [];
} catch { /* missing baseline = empty, every stale pin fails */ }
const baselineSet = new Set(baseline);
const newStale = stale.filter((p) => !baselineSet.has(p));
ok(newStale.length === 0, 'no stale pin beyond ratchet baseline',
  newStale.slice(0, 5).join(','));
const healed = baseline.filter((p) => !stale.includes(p));
ok(healed.length === 0, 'baseline shrink-only (no healed entries left)',
  healed.slice(0, 5).join(','));

if (fail) { console.error(`check:curated: ${fail} failure(s)`); process.exit(1); }
console.log(`check:curated ok: ${CURATED.length} entries, ` +
  `${stale.length} baseline provenance pins (ratchet)`);
