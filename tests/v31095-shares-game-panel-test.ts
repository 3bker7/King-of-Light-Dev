// V3.1095 — shares as a game home: game-panel, hero, 44px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const e = readFileSync(new URL('../src/components/SharesPanel.tsx', import.meta.url), 'utf8');
ok('panel game-panel', /data-ui="shares-panel"/.test(e) && /game-panel/.test(e));
ok('hero header', /data-ui="shares-hero"/.test(e) && /game-hero/.test(e));
ok('help 40px', /w-10 h-10 rounded-full/.test(e));
ok('actions 44px', (e.match(/min-h-11/g) ?? []).length >= 3);
ok('inputs 44px', (e.match(/min-h-11/g) ?? []).length >= 6);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1095, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31095 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
