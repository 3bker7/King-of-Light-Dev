// Noor Al-Shaab — Prompt 7 (provinces / arrival camp) verification harness
// Run: bun tests/provinces-test.ts
import { createFreshGameState, gameReducer } from '../repo/src/game/gameState';
import {
  computeProvinces,
  diffProvincesForEvents,
  recordProvinceEvents,
  PALACE_PROVINCE_NAME,
} from '../repo/src/game/provinces';
import { getUnhousedQueueApplicantIds, syncArrivalCamp } from '../repo/src/game/arrivalCamp';
import type { Cube, GameState } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

function ownedIds(state: Pick<GameState, 'cubes'>): number[] {
  return state.cubes.filter((c) => c.owner === 'player').map((c) => c.id).sort((a, b) => a - b);
}
function unionIds(provinces: ReturnType<typeof computeProvinces>): number[] {
  const all: number[] = [];
  for (const p of provinces) all.push(...p.cubeIds);
  return all.sort((a, b) => a - b);
}
function hasDuplicates(ids: number[]): boolean {
  return new Set(ids).size !== ids.length;
}
function withOwned(state: GameState, cells: Array<[number, number]>, mutate?: (c: Cube) => void): GameState {
  const cubes = state.cubes.map((c) => ({ ...c }));
  for (const [r, col] of cells) {
    const cube = cubes[r * 12 + col];
    cube.owner = 'player';
    if (mutate) mutate(cube);
  }
  return { ...state, cubes };
}
const blobCells: Array<[number, number]> = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) blobCells.push([r, c]);

// 1. Live wiring: fresh state + one tick -> provinces populated, total function holds
{
  const s0 = createFreshGameState();
  const s1 = gameReducer(s0, { type: 'TICK' } as any);
  check('after one tick, provinces exist', Array.isArray(s1.provinces) && s1.provinces.length >= 1, `n=${s1.provinces?.length}`);
  check('exactly one province for the 3x3 start', s1.provinces.length === 1, `n=${s1.provinces.length}`);
  check('the one province is the palace province', s1.provinces[0]?.nameAr === PALACE_PROVINCE_NAME);
  check('total function: union of province cubes == owned cubes', JSON.stringify(unionIds(s1.provinces)) === JSON.stringify(ownedIds(s1)), `${unionIds(s1.provinces)} vs ${ownedIds(s1)}`);
  const flat: number[] = [];
  for (const p of s1.provinces) flat.push(...p.cubeIds);
  check('no cube in two provinces', !hasDuplicates(flat));
  check('camp state initialized (not undefined)', s1.camp !== undefined && Array.isArray(s1.camp.residentIds) && s1.pendingArrivals === 0);
  check('provinceEvents initialized as an array', Array.isArray(s1.provinceEvents));
}

// 2. Determinism: same input -> identical output (save/load parity basis)
{
  const s = createFreshGameState();
  const a = computeProvinces(s);
  const b = computeProvinces(s);
  check('computeProvinces is deterministic', JSON.stringify(a) === JSON.stringify(b));
}

// 3. Formation: a distant contiguous region of >=10 land cubes seeds a new province
{
  const s = createFreshGameState();
  const grown = withOwned(s, blobCells);
  const provs = computeProvinces(grown);
  check('region of 12 land cubes at Chebyshev >=4 forms a province', provs.length === 2, `n=${provs.length}`);
  const second = provs.find((p) => p.nameAr !== PALACE_PROVINCE_NAME);
  check('new province holds the 12 blob cubes as land', !!second && second.landCubeIds.length === 12, `land=${second?.landCubeIds.length}`);
  check('total function still holds after formation', JSON.stringify(unionIds(provs)) === JSON.stringify(ownedIds(grown)));
  check('province id is prov-{centerCubeId}', !!second && second.id === `prov-${second.centerCubeId}`);
}

// 4. Below threshold: 9 cubes do NOT form a province
{
  const s = createFreshGameState();
  const grown = withOwned(s, blobCells.slice(0, 9));
  const provs = computeProvinces(grown);
  check('region of 9 land cubes stays inside the palace province', provs.length === 1, `n=${provs.length}`);
}

// 5. Dissolution: shrinking below 10 dissolves and reassigns
{
  const s = createFreshGameState();
  const grown = withOwned(s, blobCells);
  const before = computeProvinces(grown);
  const shrunkCubes = grown.cubes.map((c) => ({ ...c }));
  for (const [r, col] of blobCells.slice(0, 3)) shrunkCubes[r * 12 + col].owner = 'wild' as any;
  const after = computeProvinces({ ...grown, cubes: shrunkCubes });
  check('dropping to 9 land cubes dissolves the province', before.length === 2 && after.length === 1, `${before.length} -> ${after.length}`);
  check('surviving cubes reassign to the palace province', JSON.stringify(unionIds(after)) === JSON.stringify(ownedIds({ ...grown, cubes: shrunkCubes })));
}

// 6. Bank-owned cubes are excluded from every province
{
  const s = createFreshGameState();
  const grown = withOwned(s, blobCells, (c) => { if (c.row === 1 && c.col === 1) c.owner = 'bank' as any; });
  const provs = computeProvinces(grown);
  const bankCubeId = 1 * 12 + 1;
  const flat: number[] = [];
  for (const p of provs) flat.push(...p.cubeIds);
  check('bank cube appears in no province', !flat.includes(bankCubeId));
  check('province union == player cubes only (bank excluded)', JSON.stringify(unionIds(provs)) === JSON.stringify(ownedIds(grown)));
}

// 7. Sea cubes: assigned, never counted as land, never seed a province
{
  const s = createFreshGameState();
  const seaBlob = withOwned(s, blobCells, (c) => { c.themeId = 'sea' as any; });
  const provs = computeProvinces(seaBlob);
  check('12 distant SEA cubes do not seed a province', provs.length === 1, `n=${provs.length}`);
  const palace = provs[0];
  check('sea cubes land in seaCubeIds, not landCubeIds', palace.seaCubeIds.length === 12 && palace.landCubeIds.length === 9, `sea=${palace.seaCubeIds.length} land=${palace.landCubeIds.length}`);
}

// 8. Events: formation diff + idempotent recording + cap 20
{
  const s = createFreshGameState();
  const before = computeProvinces(s);
  const grown = computeProvinces(withOwned(s, blobCells));
  const events = diffProvincesForEvents(before, grown, 3);
  check('formation produces a province_formed event', events.some((e) => e.kind === 'province_formed'), JSON.stringify(events.map((e) => e.kind)));
  let log = recordProvinceEvents([], events);
  const again = recordProvinceEvents(log.events, events);
  check('recording the same events twice adds nothing (idempotent)', again.added.length === 0 && again.events.length === log.events.length);
  let many: any[] = [];
  for (let i = 0; i < 25; i++) many = recordProvinceEvents(many, [{ id: `ev-${i}`, month: 0, kind: 'camp_full', centerCubeId: 0, labelAr: 'x' } as any]).events;
  check('event log capped at 20', many.length === 20, `n=${many.length}`);
}

// 9. Arrival camp: residents are exactly the head of the unhoused queue, cap 6
{
  const s = createFreshGameState();
  const citizens = s.citizens.map((c) => ({ ...c }));
  const adults = citizens.filter((c) => c.spouseId === null);
  check('test setup found the single citizens to unhouse', adults.length === 6, `n=${adults.length}`);
  for (const a of adults) {
    const target = citizens.find((c) => c.id === a.id)!;
    target.homeCubeId = null;
    target.housingRequestMonth = 0;
  }
  const queueIds = getUnhousedQueueApplicantIds(citizens, 0);
  // Only citizens aged 15+ may hold a housing request (Prompt 3 law): of the 6
  // unhoused singles, 3 are children (11-13) and must NOT appear in the queue.
  const eligible = adults.filter((c) => 0 - c.birthMonth >= 15).map((c) => c.id);
  check('queue holds exactly the eligible (15+) unhoused adults', JSON.stringify([...queueIds].sort((a, b) => a - b)) === JSON.stringify(eligible.sort((a, b) => a - b)), `queue=${queueIds} eligible=${eligible}`);
  const result = syncArrivalCamp(citizens, s.cubes, 0, null);
  check('camp residents == first queue ids (prefix invariant)', JSON.stringify(result.camp.residentIds) === JSON.stringify(queueIds.slice(0, 6)), `${result.camp.residentIds} vs ${queueIds.slice(0, 6)}`);
  check('camp capped at 6 residents', result.camp.residentIds.length <= 6);
  check('overflow counted as pendingArrivals, not bodies', result.pendingArrivals === queueIds.length - result.camp.residentIds.length, `pending=${result.pendingArrivals}`);
  const campCube = s.cubes.find((c) => c.id === result.camp.cubeId);
  check('camp sits on a free player-owned land cube', !!campCube && campCube.owner === 'player' && !campCube.themeId, `cube=${result.camp.cubeId}`);
  // No free cube anywhere -> no camp, everyone pending
  const fullCubes = s.cubes.map((c) => (c.owner === 'player' && !c.themeId ? { ...c, themeId: 'farm' as any } : c));
  const noRoom = syncArrivalCamp(citizens, fullCubes, 0, null);
  check('no free cube -> camp null and all pending', noRoom.camp.cubeId === null && noRoom.camp.residentIds.length === 0 && noRoom.pendingArrivals === queueIds.length, `pending=${noRoom.pendingArrivals}/${queueIds.length}`);
}

console.log(`\n==== PROVINCES RESULT: ${pass} passed, ${fail} failed ====`);
