// V3.1193 — no processing jargon on the player face.
// Embassy, marriage office, clothing and advisor said
// «معالجة»; players read plain month/solved words.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

for (const [name, path] of [
  ['embassy', '../src/components/EmbassyOverlay.tsx'],
  ['marriage office', '../src/game/marriageOffice.ts'],
  ['clothing view', '../src/game/clothingView.ts'],
  ['advisor overlay', '../src/components/AdvisorOverlay.tsx'],
  ['world embassies', '../src/net/worldEmbassies.ts'],
] as const) {
  ok(`no processing word in ${name}`, !/معالجة/.test(read(path)));
}
ok('no processing word in advisor lines', !/'«تمت المعالجة» من بيانات/.test(read('../src/game/advisor.ts')));
ok('plain solved badge kept', /اتحلّت/.test(read('../src/components/AdvisorOverlay.tsx')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1193, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31193 ok ${pass}/${pass}`);
if (fail) process.exit(1);
