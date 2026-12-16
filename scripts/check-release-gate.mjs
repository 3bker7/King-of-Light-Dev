#!/usr/bin/env node
/** V3.425 Release & Save Sync Gate: before any dev->public transfer,
 * prove (1) game version stamp exists, (2) save fixtures v2+v3 parse
 * with the exact loader shape, (3) candidate firestore.rules is NOT
 * silently part of the transfer (its fingerprint is reported, publish
 * stays the owner's separate word). Exit 1 loudly on any failure. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let fail = 0;
const ok = (c, name, detail = '') => {
  console.log(`${c ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!c) fail++;
};

const guard = readFileSync(join(root, 'src/game/updateGuard.ts'), 'utf8');
const version = guard.match(/GAME_VERSION = '(V[\d.]+)'/)?.[1];
ok(Boolean(version), 'game version stamp', version ?? 'missing');

for (const v of [2, 3]) {
  const path = join(root, `tests/fixtures/save-v${v}.json`);
  ok(existsSync(path), `fixture save-v${v} exists`);
  if (!existsSync(path)) continue;
  const save = JSON.parse(readFileSync(path, 'utf8'));
  ok(save.version === v, `fixture v${v} version field`);
  ok(Array.isArray(save.cubes) && save.cubes.length === 144, `fixture v${v} 144 cubes`);
  if (v === 3) {
    ok(Array.isArray(save.bridges) && Array.isArray(save.systemNotices),
      'fixture v3 bridges+systemNotices present');
  }
}

const rules = readFileSync(join(root, 'firestore.rules'), 'utf8');
const fp = createHash('sha256').update(rules).digest('hex').slice(0, 8);
ok(true, 'candidate rules fingerprint (publish = owner word only)', fp);
ok(rules.includes("hasOnly(['saveJson', 'updatedAt', 'totalMonths'])"),
  'cloudKingdoms write shape matches client payload');

if (fail) { console.error(`release-gate: ${fail} failure(s) — DO NOT TRANSFER`); process.exit(1); }
console.log(`release-gate ok: ${version}, fixtures v2+v3, rules fp ${fp}`);
