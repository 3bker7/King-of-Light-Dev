// V3.1194 — no data/system jargon on the player face.
// Advisor, referral, kingdom identity/shape and save transfer
// said «بيانات/النظام/إحداثيات»; players read plain words.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

for (const [name, path] of [
  ['advisor lines', '../src/game/advisor.ts'],
  ['referral', '../src/game/referral.ts'],
  ['kingdom identity', '../src/game/kingdomIdentity.ts'],
  ['kingdom shape', '../src/game/kingdomShape.ts'],
  ['save transfer', '../src/game/saveTransfer.ts'],
] as const) {
  const src = read(path);
  ok(`no data word in ${name}`, !/بيانات/.test(src));
}
ok('no system word in referral', !/النظام/.test(read('../src/game/referral.ts')));
ok('no coordinates word in kingdom shape', !/إحداثيات/.test(read('../src/game/kingdomShape.ts')));
ok('plain visit places kept', /وليست أماكنهم الحية عند صاحبهم/.test(read('../src/game/kingdomShape.ts')));
ok('unpublished verdict kept', /غير منشور/.test(read('../src/game/kingdomIdentity.ts')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1194, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31194 ok ${pass}/${pass}`);
if (fail) process.exit(1);
