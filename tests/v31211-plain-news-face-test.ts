// V3.1211 — no data jargon on player face: «بيانات» -> «أخبار/أرقام».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const app = read('../src/App.tsx');
const advisor = read('../src/components/AdvisorOverlay.tsx');
const shape = read('../src/net/shapePublish.ts');

ok('no market data jargon', !/بيانات السوق/.test(app));
ok('no embassy data jargon', !/بيانات السفارات/.test(app));
ok('no current data jargon', !/البيانات الحالية/.test(advisor));
ok('no visit data jargon', !/بيانات الزيارة/.test(shape));
ok('plain market news kept', /تعذر تحديث أخبار السوق العالمي/.test(app));
ok('plain embassy news kept', /تعذر تحديث أخبار السفارات والخريطة/.test(app));
ok('plain current numbers kept', /الأرقام الحالية/.test(advisor));
ok('plain visit kept', /زيارتك لسه ما اتحدثتش/.test(shape));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1211, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31211 ok ${pass}/${pass}`);
if (fail) process.exit(1);
