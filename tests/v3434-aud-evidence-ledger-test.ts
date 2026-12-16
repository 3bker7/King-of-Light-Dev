// V3.434 AUD evidence ledger: all 24 items present, none claimed
// finally closed, owner blockers named. Prevents the recurring
// failure of reporting fixes as audit closure.
import { readFileSync, readdirSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const doc = readFileSync(
  new URL('../docs/audits/2026-12-16-aud-evidence-ledger.md', import.meta.url),
  'utf8',
);

for (let i = 1; i <= 24; i++) {
  const id = `AUD-${String(i).padStart(2, '0')}`;
  ok(doc.includes(`| ${id} |`), `${id} row present`);
}
ok(doc.includes('Finally closed: 0/24'), 'closure count honest: 0/24');
ok(!/AUD-\d\d[^\n]*finally closed/i.test(doc),
  'no item claimed finally closed');
ok(doc.includes('candidate Firebase rules word'), 'rules blocker named');
ok(doc.includes('Workflows permission'), 'CI blocker named');
ok(doc.includes('App Check console'), 'App Check blocker named');
ok(doc.includes('public V0.08 fixed'), 'public version stated fixed');

// No-repeat (AUD-05): no test may pin an exact GAME_VERSION;
// 201 files did, so the curated suite was red on a clean checkout
// while local copies claimed green.
const pinRe = /GAME_VERSION\s*(===|>=)\s*'V\d+\.\d+'/;
const pinned = readdirSync(new URL('.', import.meta.url))
  .filter((f) => f.endsWith('.ts'))
  .filter((f) => pinRe.test(readFileSync(new URL(f, import.meta.url), 'utf8')));
ok(pinned.length === 0, `no exact version pins in tests (${pinned.join(',')})`);

console.log(`v3434-aud-evidence-ledger: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
