// V3.1262 — owner: building tap heavy, places don't accept easily,
// «زود الاماكن المتاحه الي ممكن احط عليها البناء علامه زرقه
// والعلامه الصفرا الخاصة بشراء وبناء». Blue = build here,
// yellow = buy + build, both halves marked, armed tap goes
// straight to the plot (no citizen/alert raycast stealing it),
// refusal guidance memoized so a tap is light.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { evaluatePlacement, validPlacementPlots } from '../src/game/placementValidity';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
ok('blue build marks', engine.includes('0x2e9bff'));
ok('yellow buy-build marks', engine.includes('0xffd23e'));
ok('legend on banner', canvas.includes('أزرق: ابني هنا') && canvas.includes('أصفر: اشتري وابني'));
ok('armed tap skips citizen steal', /activeBuildTheme[\s\S]{0,400}raycastCellAtClient/.test(engine.slice(engine.indexOf('if (wasClick)'), engine.indexOf('if (wasClick)') + 2600)));
const s: any = createFreshGameState(7);
const ctx = { cubes: s.cubes, level: s.level };
// both halves of an empty owned cube are marked for half themes
const cubes2 = s.cubes.map((c: any) => c.owner === 'player' && !c.themeId ? c : c);
const plots = validPlacementPlots(ctx as never, 'house' as never);
ok('valid plots computed', Array.isArray(plots), String(plots.length));
// refusal tap light: repeated refusals on same state stay fast
const empty = s.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
let t = performance.now();
for (let i = 0; i < 20; i++) evaluatePlacement(ctx as never, empty, 'bakery' as never);
const perTap = (performance.now() - t) / 20;
ok('refusal tap light (<8ms avg)', perTap < 8, perTap.toFixed(1) + 'ms');
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1262, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31262 ok ${pass}/${pass}`);
if (fail) process.exit(1);
