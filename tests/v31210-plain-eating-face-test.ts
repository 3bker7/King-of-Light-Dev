// V3.1210 — no consumption jargon on player face: «استهلاك» -> «أكل».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const files = [
  '../src/components/BoursePanel.tsx',
  '../src/components/HudDetailsPanel.tsx',
  '../src/game/globalSearch.ts',
  '../src/game/liveBourse.ts',
  '../src/game/needs.ts',
];
const all = files.map(read).join('\n');
const face = all.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')
  .filter(l => /[؀-ۿ]/.test(l) && !/^\s*\/\//.test(l)).join('\n');

ok('no consumption jargon', !/استهلاك/.test(face));
ok('plain bourse eating kept', /حسب أكل الشهر اللي فات/.test(all));
ok('plain food title kept', /الأكل والمية — مخزون وجوع/.test(all));
ok('plain batch refusal kept', /الكمية أكبر من الدفعة/.test(all));
ok('plain daily eating kept', /بأكل اليوم/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1210, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31210 ok ${pass}/${pass}`);
if (fail) process.exit(1);
