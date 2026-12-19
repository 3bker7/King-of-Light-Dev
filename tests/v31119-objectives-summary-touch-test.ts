// V3.1119 — objectives details summaries were small touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const obj = readFileSync(new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
const summaries = obj.match(/<summary className="([^"]*)"/g) ?? [];
ok('summaries exist', summaries.length >= 4, String(summaries.length));
ok('every summary 44px target', summaries.every((s) => s.includes('min-h-11')), summaries.join(' | '));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1119, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31119 ok ${pass}/${pass}`);
if (fail) process.exit(1);
