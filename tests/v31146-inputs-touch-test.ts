// V3.1146 — news/advisor inputs and buttons were ~28px targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const news = readFileSync(new URL('../src/components/DevNewsPanel.tsx', import.meta.url), 'utf8');
const advisor = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok('news check button 44px', news.includes('mt-1.5 min-h-11 rounded-lg'));
ok('news inputs 44px', (news.match(/min-h-11/g) ?? []).length >= 3);
ok('wage input 44px', advisor.includes('flex-1 min-w-0 min-h-11'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1146, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31146 ok ${pass}/${pass}`);
if (fail) process.exit(1);
