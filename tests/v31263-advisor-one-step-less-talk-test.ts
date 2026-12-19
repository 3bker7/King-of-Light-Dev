// V3.1263 — owner: advisor menu needs more editing, smarter and
// easier. Briefing opens with ONE clear first step + its button to
// the place/build; salary help is one compact line; the rest of
// the kingdom boxes fold behind «باقي حال المملكة».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const briefing = face.slice(face.indexOf("activeTab === 'briefing'"));
ok('first step first', briefing.indexOf('deriveFirstStep') < briefing.indexOf('باقي حال المملكة'));
ok('rest folded behind one summary', briefing.includes('<summary') && briefing.includes('باقي حال المملكة'));
ok('salary one compact line', face.includes('مرتب المستشار 5 ذهب — ينبّه ويجهّز، لا يصرف.'));
ok('old salary wall gone', !face.includes('قراراتك المصيرية بتاعتك، وتقدر توقفه.'));
ok('step button to place kept', briefing.includes('onExecuteAction(step.action'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1263, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31263 ok ${pass}/${pass}`);
if (fail) process.exit(1);
