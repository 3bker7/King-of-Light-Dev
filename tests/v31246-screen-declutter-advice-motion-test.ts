// V3.1246 — declutter phone screen: slim ticker on portrait,
// advice as floating animated pill, scene stays the hero.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const ticker = readFileSync('src/components/Ticker.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');
ok('ticker slim portrait', ticker.includes('max-sm:portrait:h-8'));
ok('ticker track hidden portrait', ticker.includes('max-sm:portrait:hidden'));
ok('advice pill animated', app.includes('advice-pill'));
ok('advice keyframe', css.includes('@keyframes advice-pill-in'));
ok('reduced motion respected', /prefers-reduced-motion[\s\S]{0,400}advice-pill/.test(css));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1246, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31246 ok ${pass}/${pass}`);
if (fail) process.exit(1);
