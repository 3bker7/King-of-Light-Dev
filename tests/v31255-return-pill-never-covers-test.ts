// V3.1255 — owner screenshot: «ارجع: المخزون» pill covered the
// demolish button text on the land card. The pill must hide while
// the inspector/land card is open, like the citizen card.
import { readFileSync } from 'node:fs';
import { sideReturnVisible } from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const base: any = { objectivesOpen: false, provincesOpen: false, openBuildCategory: null };
ok('visible on scene', sideReturnVisible({ kind: 'stock' } as never, base) === true);
// V3.2784 neighbour heal: the state was renamed
// inspectorOpen -> selectionOpen; assert the current name.
ok('hidden over land card', sideReturnVisible({ kind: 'stock' } as never, { ...base, selectionOpen: true }) === false);
const app = readFileSync('src/App.tsx', 'utf8');
ok('app passes inspector state', app.includes('selectionOpen: selectedCubeId !== null'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1255, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31255 ok ${pass}/${pass}`);
if (fail) process.exit(1);
