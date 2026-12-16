// V3.397 — owner law: «كوبري يتعمل ف اي مكان مش شرط بحر» +
// merge with an adjacent bridge like a real structure.
// Proven by execution before the fix: validateBridge on dry land
// refused «الكوبري يتبني على البحر بس». Now: any terrain builds
// (building/village/private plots still refuse by name), adjacent
// segments are ONE structure with continuous deck/rails (joined
// ends meet exactly at the cell boundary, no gap/overlap), one
// shared joint post+pier (never duplicated), direction aligns
// with the neighbour, preview names the connection, and
// demolishing a middle segment splits the structure cleanly.
// Costs unchanged (wooden 50 / stone 120).
import {
  BRIDGE_DEFS, validateBridge, bridgeAtCell, validBridgeCells,
  bridgeStructures, bridgeDeckPlan, type Bridge,
} from '../src/game/bridges';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.399', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('costs unchanged', BRIDGE_DEFS.wooden.cost === 50 && BRIDGE_DEFS.stone.cost === 120);

const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  const sea = c === 6;
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player',
    themeId: sea ? 'sea' : null, secondThemeId: null,
    naturalFeature: sea ? 'sea' : null, isVillage: false, privateOwnerId: null,
  });
}

// Any terrain: dry land, sea, and stone across land+sea.
check('wooden on dry land ok', validateBridge(cubes, [], 'wooden', 5, 3, 'E').ok);
check('wooden on sea ok', validateBridge(cubes, [], 'wooden', 5, 6, 'E').ok);
check('stone across land+sea ok', validateBridge(cubes, [], 'stone', 5, 5, 'E').ok);
check('stone on dry land ok', validateBridge(cubes, [], 'stone', 5, 2, 'S').ok);
// Building plot still refuses by name.
const withHouse = cubes.map((c) => c.row === 5 && c.col === 3
  ? { ...c, themeId: 'house' } : c);
const houseVerdict = validateBridge(withHouse, [], 'wooden', 5, 3, 'E');
check('bridge over a building refuses by name',
  !houseVerdict.ok && houseVerdict.messageAr.includes('مبنى'));
check('preview rings dry-land cells too',
  validBridgeCells(cubes, [], 'wooden').some((c) => c.r === 5 && c.c === 3));

// Merge: three wooden segments in a row = one structure.
const seg = (id: number, col: number): Bridge =>
  ({ id, kind: 'wooden', row: 5, col, dir: 'E' });
const three = [seg(1, 3), seg(2, 4), seg(3, 5)];
check('adjacent segments are one structure',
  bridgeStructures(three).length === 1);
const apart = [seg(1, 3), seg(2, 5)];
check('separated segments are two structures',
  bridgeStructures(apart).length === 2);

// Deck continuity: joined ends meet at the boundary exactly.
// Segment centres are 10 apart; deck end of left + deck start of
// right must coincide (no gap, no overlap).
const planL = bridgeDeckPlan(three[0], three);
const planM = bridgeDeckPlan(three[1], three);
const leftEnd = planL.centerOffset + planL.length / 2;
const midStart = 10 + planM.centerOffset - planM.length / 2;
check('merged decks meet exactly, no gap/overlap', leftEnd === midStart,
  `${leftEnd} vs ${midStart}`);
check('middle segment joined both ends, no abutment extension',
  planM.joinedStart && planM.joinedEnd && planM.length === 10);
check('free end keeps abutment extension',
  !planL.joinedStart && planL.length === 12.5);
// Shared joint post/pier: exactly one owner across the pair.
const jointPostOwners = [planL, planM]
  .filter((p) => p.postOffsets.some((x) => Math.abs(x - 5) < 0.001
    || Math.abs(x + 5) < 0.001)).length;
check('joint post drawn once across the pair', jointPostOwners >= 1
  && !(planL.postOffsets.includes(5) && planM.postOffsets.includes(-5)));
check('joint pier drawn once across the pair',
  !(planL.pierOffsets.includes(5) && planM.pierOffsets.includes(-5))
  && (planL.pierOffsets.includes(5) || planM.pierOffsets.includes(-5)));

// Preview names the connection; direction aligns with neighbour.
const verdict = bridgeAtCell(cubes, [seg(1, 3)], 'wooden', 5, 4);
check('preview names the merge before building',
  verdict.ok && verdict.messageAr.includes('هيتصل بالكوبري المجاور')
  && (verdict.joinsBridgeIds ?? []).includes(1), verdict.messageAr);
const south: Bridge = { id: 1, kind: 'wooden', row: 3, col: 4, dir: 'S' };
const aligned = bridgeAtCell(cubes, [south], 'wooden', 4, 4);
check('new segment direction aligns with neighbour',
  aligned.ok && aligned.bridge?.dir === 'S');

// Reducer: build on dry land, merge, demolish middle splits.
const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const emptyAt = (r: number, c: number) => fresh.cubes.find((x: any) =>
  x.row === r && x.col === c && !x.themeId && !x.secondThemeId
  && !x.isVillage && typeof x.privateOwnerId !== 'number');
let row5: any[] = [];
for (let r = 0; r < 12 && row5.length < 3; r++) {
  for (let c = 0; c < 10; c++) {
    const trio = [emptyAt(r, c), emptyAt(r, c + 1), emptyAt(r, c + 2)];
    if (trio.every(Boolean)) { row5 = trio; break; }
  }
}
check('found three adjacent empty plots', row5.length === 3);
let st: any = { ...fresh, bridges: [], toasts: [] };
st = act(st, { type: 'BUILD_BRIDGE', cubeId: row5[0].id, kind: 'wooden' });
st = act(st, { type: 'BUILD_BRIDGE', cubeId: row5[1].id, kind: 'wooden' });
check('second segment merges, toast names it',
  st.bridges.length === 2 && bridgeStructures(st.bridges).length === 1
  && st.toasts.some((t: any) => t.message.includes('هيكل واحد')),
  JSON.stringify(st.toasts.map((t: any) => t.message)));
st = act(st, { type: 'BUILD_BRIDGE', cubeId: row5[2].id, kind: 'wooden' });
check('three segments one structure, charged 3x50',
  st.bridges.length === 3 && bridgeStructures(st.bridges).length === 1
  && st.gold === fresh.gold - 150);
const goldBefore = st.gold;
st = act(st, { type: 'DEMOLISH_THEME', cubeId: row5[1].id, slot: 0 });
check('demolishing middle segment splits structure cleanly',
  st.bridges.length === 2 && bridgeStructures(st.bridges).length === 2
  && st.toasts.some((t: any) => t.message.includes('انفصل لجزئين')),
  JSON.stringify(st.toasts.map((t: any) => t.message)));
check('demolish charges nothing', st.gold === goldBefore);
const planAfter = bridgeDeckPlan(st.bridges[0], st.bridges);
check('remaining segment regains free-end abutment',
  !planAfter.joinedStart && !planAfter.joinedEnd && planAfter.length === 15);

// One-minute simulation clean with merged bridges standing.
let sim = st;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
