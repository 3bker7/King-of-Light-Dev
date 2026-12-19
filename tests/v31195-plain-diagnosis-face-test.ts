// V3.1195 — no diagnosis/session jargon on the player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

for (const [name, path] of [
  ['advisor', '../src/game/advisor.ts'],
  ['chains', '../src/game/chains.ts'],
  ['mosque view', '../src/game/mosqueView.ts'],
  ['open goals', '../src/game/openGoals.ts'],
  ['settings view', '../src/game/settingsView.ts'],
  ['human needs', '../src/game/humanNeeds.ts'],
] as const) {
  const src = read(path);
  ok(`no diagnosis/session word in ${name}`, !/تشخيص|كاشفات|جلسة/.test(src));
}
ok('plain advisor title kept', /المستشار — يعرف المشكلة وطريقها/.test(read('../src/game/advisor.ts')));
ok('search knows plain advisor title', /يعرف المشكلة وطريقها/.test(read('../src/game/globalSearch.ts')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1195, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31195 ok ${pass}/${pass}`);
if (fail) process.exit(1);
