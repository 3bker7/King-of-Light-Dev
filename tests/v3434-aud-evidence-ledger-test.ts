// V3.434 AUD evidence ledger: all 24 items present, none claimed
// finally closed, owner blockers named. Prevents the recurring
// failure of reporting fixes as audit closure.
import { readFileSync } from 'node:fs';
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
ok(!/AUD-\d\d[^\n]*finally closed/i.test(doc.replace('Finally closed: 0/24', '')),
  'no item claimed closed');
ok(doc.includes('candidate Firebase rules word'), 'rules blocker named');
ok(doc.includes('Workflows permission'), 'CI blocker named');
ok(doc.includes('App Check console'), 'App Check blocker named');
ok(doc.includes('public V0.08 fixed'), 'public version stated fixed');

console.log(`v3434-aud-evidence-ledger: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
