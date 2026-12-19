// V3.1248 — advice takes player to the place (focus+highlight),
// build-cancel X compact so it never covers the scene, touch stays 44.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
ok('advice focus+highlight', (app.match(/highlightProvinceCenter\(/g) ?? []).length >= 3);
ok('x compact visual', canvas.includes('w-9 h-9') && canvas.includes('aria-label="إلغاء البناء"'));
ok('x touch kept', /aria-label="إلغاء البناء"[\s\S]{0,200}min-h-11 min-w-11/.test(canvas));
ok('banner not full width', canvas.includes('max-w-[calc(100vw-96px)]'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1248, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31248 ok ${pass}/${pass}`);
if (fail) process.exit(1);
