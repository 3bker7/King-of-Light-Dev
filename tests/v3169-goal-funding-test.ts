// V3.169: open-goal rewards are treasury-funded, never minted.
// Baseline cert seed11 showed silverDelta -245 and forced King's
// Coin unlock (wage levy) after V3.167/V3.168 goals.
import assert from 'node:assert/strict';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { totalWorldSilver } from '../src/game/goldLedger';
import { createSeededRng } from '../src/game/rng';
let n = 0; const ok = (c: boolean, m: string) => { assert.ok(c, m); n++; };
const T = Date.UTC(2026, 11, 13, 12);
let s = createFreshGameState(T, 11, createSeededRng(11));
const silver0 = totalWorldSilver(s); const gold0 = s.gold;
const cube = s.cubes.find((c) => c.col === 9 && c.row === 9)!;
s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } });
s = gameReducer(s, { type: 'TICK', now: T });
const silver1 = totalWorldSilver(s);
s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'well', now: T });
ok(totalWorldSilver(s) === silver1, `goal reward conserved silver ${silver1} -> ${totalWorldSilver(s)}`);
ok(s.kingsCoin.unlocked === false, 'goal does not force coin unlock/levy');
ok((s.openGoals?.claimed.length ?? 0) >= 2, 'login+build goals claimed');
ok(s.gold < gold0, 'treasury paid reward/build, not mint');
const restored = hydrateGameState(serializeGameState(s, T));
ok(totalWorldSilver(restored) === silver1, `conserved across save/hydrate ${silver1} -> ${totalWorldSilver(restored)}`);
// Insufficient treasury: claim deferred, no mint, no negative.
let poor = createFreshGameState(T, 11, createSeededRng(11));
poor = { ...poor, gold: 0, treasurySilver: 0 };
poor = gameReducer(poor, { type: 'TICK', now: T });
const poorSilver = totalWorldSilver(poor);
const pc = poor.cubes.find((c) => c.col === 9 && c.row === 9)!;
poor = gameReducer(poor, { type: 'PLACE_THEME', cubeId: pc.id, themeId: 'well', now: T });
ok(poor.gold >= 0, 'treasury never negative on deferred goal');
ok(totalWorldSilver(poor) <= poorSilver, 'deferred goal mints nothing');
console.log(`v3169-goal-funding ${n}/${n}`);
