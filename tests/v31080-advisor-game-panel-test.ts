// V3.1080 — advisor as a game home: shared game-panel frame,
// hero header, 44px tabs/first-step, 40px close. Owner 2026-12-19:
// menus read as a dashboard, improve as a real game.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const adv = read('../src/components/AdvisorOverlay.tsx');
ok('advisor panel game-panel', /data-ui="advisor-panel"/.test(adv) && /game-panel/.test(adv));
ok('advisor hero header', /data-ui="advisor-hero"/.test(adv) && /game-hero/.test(adv));
ok('advisor close 40px', /w-10 h-10 rounded-full/.test(adv));
ok('advisor tabs 44px', /min-h-11[^"]*rounded-full/.test(adv) || /rounded-full[^"]*min-h-11/.test(adv));
ok('first-step button 44px', /min-h-11 w-full|w-full min-h-11/.test(adv));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1080, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31080 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
