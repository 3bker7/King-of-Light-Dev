// V3.509 — goals/referral aggregated rows under 12 words (owner
// law: details in full under 12). Templates counted whole.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.509', Number(GAME_VERSION.replace('V3.', '')) >= 509, GAME_VERSION);

const files = [
  'src/game/openGoals.ts',
  'src/components/Objectives.tsx',
  'src/game/referral.ts',
  'src/game/inviteView.ts',
  'src/net/referral.ts',
];
let long = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  const chunks: string[] = [];
  for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'|"([^"\n]*)"/g)) {
    chunks.push((m[1] || m[2] || m[3] || '').replace(/\$\{[^}]*\}/g, 'X'));
  }
  for (const m of src.matchAll(/>([^<>{}]+)</g)) chunks.push(m[1]);
  for (const t of chunks) {
    if (!/[\u0600-\u06ff]/.test(t)) continue;
    if (/=>|\(\);|\.join\(|const \[|V3\.\d+ \(/.test(t)) continue; // code shard
    const words = t.replace(/\\n/g, ' ').split(/\s+/).filter(Boolean).length;
    if (words >= 12) { long++; console.log('LONG', f, words, t.trim().slice(0, 100)); }
  }
}
ok('long rows = 0', long === 0, String(long));
console.log(fails ? `${fails} FAIL` : 'v3509 ok');
process.exit(fails ? 1 : 0);
