// Dynamic land+build (owner play 2026-12-05 22:18): placing a building
// on an unowned-but-purchasable plot must offer ONE combined
// «شراء وبناء» action (land + building, one honest total, atomic),
// and a refusal must name its REAL reason — never the generic
// «لا يمكن وضع هذا المبنى في هذا الموقع» stacked three times.
// Run: bun tests/dynamic-land-build-test.ts
import {
  createFreshGameState,
  gameReducer,
} from '../src/game/gameState';
import { derivedBuildCost } from '../src/game/pricing';
import {
  canPlaceThemeOnCube,
  getCubePurchasePrice,
  getLandEquivalentPrice,
  isAdjacentToOwned,
  isPurchasableNeutralCube,
} from '../src/game/production';
import { totalWorldSilver } from '../src/game/goldLedger';
import type { Cube, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const worldGold = (s: GameState) =>
  s.gold +
  s.citizens.reduce((a, c) => a + (c.wealth || 0), 0) +
  (s.palaceOfPeople?.gold ?? 0) +
  (s.peoplesBank?.gold ?? 0);

function base(over: Partial<GameState> = {}): GameState {
  const s = createFreshGameState(42);
  // DOOR_FIXTURE: current door + sea-reserve law refuses a farm/mine
  // on every genesis purchasable plot (no open owned door neighbour,
  // last sea place). Grant the first plot's neighbours as owned open
  // land and stand a sea on the next plot, as a played kingdom would.
  const plot = s.cubes.find((c) => isPurchasableNeutralCube(s.cubes, c))!;
  const seaPlot = s.cubes.find(
    (c) => c.id !== plot.id && isPurchasableNeutralCube(s.cubes, c)
  )!;
  const cubes = s.cubes.map((c) =>
    c.id === seaPlot.id
      ? { ...c, owner: 'player' as const, themeId: 'sea' as const, secondThemeId: null }
      : Math.abs(c.row - plot.row) + Math.abs(c.col - plot.col) === 1
        ? { ...c, owner: 'player' as const, themeId: null, secondThemeId: null }
        : c
  );
  return { ...s, cubes, ...over };
}

function purchasableCube(s: GameState): Cube {
  // The DOOR_FIXTURE plot: purchasable, every neighbour owned open.
  return s.cubes.find(
    (c) =>
      isPurchasableNeutralCube(s.cubes, c) &&
      s.cubes
        .filter((x) => Math.abs(x.row - c.row) + Math.abs(x.col - c.col) === 1)
        .every((x) => x.owner === 'player')
  )!;
}

function toastTexts(s: GameState): string[] {
  return s.toasts.map((t) => t.message);
}

// ── 0. Anchor canary: the fresh kingdom still sits exactly on 95 ──
{
  const s = base();
  check('anchor: fresh satisfaction EXACTLY 95', s.satisfaction === 95, `got ${s.satisfaction}`);
}

// ── 1. BEFORE: plain placement on an unowned plot still only refuses ──
{
  const s = base();
  const cube = purchasableCube(s);
  const beforeGold = s.gold;
  const r = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'farm' });
  check('before: PLACE_THEME on unowned plot refuses', r.cubes[cube.id].themeId === null);
  check('before: cube stays neutral', r.cubes[cube.id].owner === 'neutral');
  check('before: treasury untouched', r.gold === beforeGold);
  check(
    'before: refusal names the real reason (not owned)',
    toastTexts(r).some((m) => m.includes('ليست ملكك')),
    JSON.stringify(toastTexts(r))
  );
}

// ── 2. AFTER: one confirm buys the land AND builds on it ──
{
  const s = base();
  const cube = purchasableCube(s);
  const landPrice = cube.naturalFeature && cube.naturalFeature !== 'farm' ? getLandEquivalentPrice(s.cubes, cube) : getCubePurchasePrice(s.cubes, cube);
  const buildCost = derivedBuildCost('farm', s.prices);
  const total = landPrice + buildCost;
  const goldBefore = s.gold;
  const worldBefore = worldGold(s);
  const silverBefore = totalWorldSilver(s);
  const r = gameReducer(s, {
    type: 'PLACE_THEME_WITH_LAND',
    cubeId: cube.id,
    themeId: 'farm',
  });
  check('after: farm built on the bought plot', r.cubes[cube.id].themeId === 'farm');
  check('after: plot is now owned', r.cubes[cube.id].owner === 'player');
  // Fixture migration on main: the build_farm objective pays its
  // reward in the same tick (plain PLACE_THEME nets identically on
  // pristine main), so the exact debit is total minus that reward.
  const farmReward = 0; // manual claim: ready only, not paid here
  check(
    'after: treasury debited EXACTLY land+building (net of objective reward)',
    goldBefore - r.gold === total - farmReward,
    `${goldBefore} -> ${r.gold}, expected debit ${total - farmReward} (land ${landPrice} + build ${buildCost} - reward ${farmReward})`
  );
  check('after: world gold conserved', worldGold(r) === worldBefore, `${worldBefore} -> ${worldGold(r)}`);
  check('after: silver untouched', totalWorldSilver(r) === silverBefore);
  check(
    'after: success toast shows the exact total',
    toastTexts(r).some((m) => m.includes('بناء') && m.includes(String(total))),
    JSON.stringify(toastTexts(r))
  );
}

// ── 3. Failed second leg: NOTHING is charged, land stays neutral ──
{
  const s0 = base();
  const cube = purchasableCube(s0);
  const landPrice = cube.naturalFeature && cube.naturalFeature !== 'farm' ? getLandEquivalentPrice(s0.cubes, cube) : getCubePurchasePrice(s0.cubes, cube);
  const buildCost = derivedBuildCost('farm', s0.prices);
  // Treasury covers the land but NOT land+build; the palace sits
  // BELOW its construction reserve (500) by exactly the land price,
  // so even the land payment landing in the palace (treasury→palace
  // is the engine's build-payment sink) cannot lift it above the
  // reserve and open valve room — and no istisna' facility exists.
  // The build leg therefore cannot complete by any source.
  const s = base({
    gold: landPrice + 5,
    treasurySilver: 0,
    palaceOfPeople: { gold: 500 - landPrice, heldEstates: 0 },
  });
  const goldBefore = s.gold;
  const silverBefore = totalWorldSilver(s);
  const r = gameReducer(s, {
    type: 'PLACE_THEME_WITH_LAND',
    cubeId: cube.id,
    themeId: 'farm',
  });
  check('atomic: build leg fails -> no building', r.cubes[cube.id].themeId === null);
  check('atomic: land NOT bought on failure', r.cubes[cube.id].owner === 'neutral');
  check(
    'atomic: treasury untouched on failure',
    r.gold === goldBefore,
    `${goldBefore} -> ${r.gold} (land ${landPrice} + build ${buildCost})`
  );
  check('atomic: silver untouched on failure', totalWorldSilver(r) === silverBefore);
  check(
    'atomic: failure names the funding failure, not a generic refusal',
    toastTexts(r).some((m) => m.includes('لا يوجد ذهب كافٍ') || m.includes('تعذّر البناء')),
    JSON.stringify(toastTexts(r))
  );
}

// ── 4. Failed FIRST leg (land unaffordable): nothing charged either ──
{
  const s0 = base();
  const cube = purchasableCube(s0);
  const landPrice = cube.naturalFeature && cube.naturalFeature !== 'farm' ? getLandEquivalentPrice(s0.cubes, cube) : getCubePurchasePrice(s0.cubes, cube);
  const s = base({
    gold: landPrice - 5,
    treasurySilver: 0,
    palaceOfPeople: { gold: 500, heldEstates: 0 },
  });
  const r = gameReducer(s, {
    type: 'PLACE_THEME_WITH_LAND',
    cubeId: cube.id,
    themeId: 'farm',
  });
  check('atomic: land leg fails -> no building', r.cubes[cube.id].themeId === null);
  check('atomic: land leg fails -> treasury untouched', r.gold === landPrice - 5);
  check('atomic: land leg fails -> cube stays neutral', r.cubes[cube.id].owner === 'neutral');
}

// ── 5. Valve-funded combined buy+build: one shared cap, conserved ──
{
  const s0 = base();
  const cube = purchasableCube(s0);
  const s = base({
    gold: 0,
    treasurySilver: 0,
    palaceOfPeople: { gold: 2000, heldEstates: 0 },
  });
  const worldBefore = worldGold(s);
  const r = gameReducer(s, {
    type: 'PLACE_THEME_WITH_LAND',
    cubeId: cube.id,
    themeId: 'farm',
  });
  check('valve: empty treasury still buys land+builds', r.cubes[cube.id].themeId === 'farm' && r.cubes[cube.id].owner === 'player');
  check('valve: world gold conserved', worldGold(r) === worldBefore, `${worldBefore} -> ${worldGold(r)}`);
  check(
    'valve: toast names the valve (no silent source)',
    toastTexts(r).some((m) => m.includes('قصر الشعب موّل')),
    JSON.stringify(toastTexts(r))
  );
}

// ── 6. Truly unbuyable plots name the REAL reason ──
{
  // (a) Non-adjacent neutral land: too far from the border.
  const s = base();
  const far = s.cubes.find(
    (c) => c.owner === 'neutral' && !c.isVillage && !isAdjacentToOwned(s.cubes, c)
  )!;
  const r = gameReducer(s, { type: 'PLACE_THEME_WITH_LAND', cubeId: far.id, themeId: 'farm' });
  check('reason: far plot refused, nothing built', r.cubes[far.id].themeId === null);
  check(
    'reason: far plot names the distance',
    toastTexts(r).some((m) => m.includes('بعيدة عن حدود مملكتك')),
    JSON.stringify(toastTexts(r))
  );
  check('reason: far plot treasury untouched', r.gold === s.gold);

  // (b) An independent village: joins by loyalty, never bought.
  const village = s.cubes.find((c) => c.isVillage)!;
  const rv = gameReducer(s, { type: 'PLACE_THEME_WITH_LAND', cubeId: village.id, themeId: 'farm' });
  check(
    'reason: village names itself',
    toastTexts(rv).some((m) => m.includes('قرية مستقلة')),
    JSON.stringify(toastTexts(rv))
  );
  check('reason: village treasury untouched', rv.gold === s.gold);

  // (c) Rocky-only mine on plain purchasable land.
  const plain = purchasableCube(s);
  const rockyFree = { ...s, cubes: s.cubes.map((c) => (c.id === plain.id ? { ...c, isRocky: false } : c)) };
  const rr = gameReducer(
    { ...rockyFree, level: 2, warehouse: { ...rockyFree.warehouse, wood: 10 } },
    { type: 'PLACE_THEME_WITH_LAND', cubeId: plain.id, themeId: 'iron_mine' }
  );
  check(
    'reason: mine on plain land names the rock',
    toastTexts(rr).some((m) => m.includes('الأرض الصخرية')),
    JSON.stringify(toastTexts(rr))
  );
  check('reason: rocky refusal charges nothing', rr.gold === rockyFree.gold);

  // (d) The same mine on ROCKY purchasable land succeeds.
  const rocky = { ...s, cubes: s.cubes.map((c) => (c.id === plain.id ? { ...c, isRocky: true } : c)) };
  const rok = gameReducer(
    { ...rocky, level: 2, warehouse: { ...rocky.warehouse, wood: 10 } },
    { type: 'PLACE_THEME_WITH_LAND', cubeId: plain.id, themeId: 'iron_mine' }
  );
  check('reason: mine on rocky land builds', rok.cubes[plain.id].themeId === 'iron_mine');

  // (e) A level-2 building at level 1 names the lock.
  const rl = gameReducer(s, { type: 'PLACE_THEME_WITH_LAND', cubeId: plain.id, themeId: 'orchard' });
  check(
    'reason: locked theme names its level',
    toastTexts(rl).some((m) => m.includes('يفتح في المستوى 2')),
    JSON.stringify(toastTexts(rl))
  );
  check('reason: locked theme charges nothing', rl.gold === s.gold);

  // (f) Private land: owned by a citizen, never buildable.
  const ownedEmpty = s.cubes.find(
    (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.themeId !== 'palace'
  )!;
  const priv = {
    ...s,
    cubes: s.cubes.map((c) => (c.id === ownedEmpty.id ? { ...c, privateOwnerId: 7 } : c)),
  };
  const rp = gameReducer(priv, { type: 'PLACE_THEME_WITH_LAND', cubeId: ownedEmpty.id, themeId: 'farm' });
  check(
    'reason: private plot names its owner',
    toastTexts(rp).some((m) => m.includes('ملك خاص')),
    JSON.stringify(toastTexts(rp))
  );
  check('reason: private plot charges nothing', rp.gold === s.gold);
}

// ── 7. The plain path keeps its real reasons too ──
{
  const s = base();
  const ownedEmpty = s.cubes.find(
    (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
  )!;
  const r = gameReducer(s, { type: 'PLACE_THEME', cubeId: ownedEmpty.id, themeId: 'orchard' });
  check(
    'plain: level lock named on owned land',
    toastTexts(r).some((m) => m.includes('يفتح في المستوى 2')),
    JSON.stringify(toastTexts(r))
  );
  check('plain: occupied slot named', (() => {
    const palace = s.cubes.find((c) => c.themeId === 'palace')!;
    const ro = gameReducer(s, { type: 'PLACE_THEME', cubeId: palace.id, themeId: 'farm' });
    return toastTexts(ro).some((m) => m.includes('مشغول'));
  })());
}

// ── 8. canPlaceThemeOnCube: the S7 reason set, unit-level ──
{
  const s = base();
  const ownedEmpty = s.cubes.find(
    (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
  )!;
  const neutral = purchasableCube(s);
  check('s7: neutral -> not_owned', canPlaceThemeOnCube(neutral, 'farm', 1).reason === 'not_owned');
  check('s7: private -> private_owned', canPlaceThemeOnCube({ ...ownedEmpty, privateOwnerId: 7 }, 'farm', 1).reason === 'private_owned');
  check('s7: locked -> level_locked', canPlaceThemeOnCube(ownedEmpty, 'orchard', 1).reason === 'level_locked');
  check('s7: mine on plain -> rocky_required', canPlaceThemeOnCube({ ...ownedEmpty, isRocky: false }, 'iron_mine', 2).reason === 'rocky_required');
  check('s7: occupied -> occupied', (() => {
    const palace = s.cubes.find((c) => c.themeId === 'palace')!;
    return canPlaceThemeOnCube(palace, 'farm', 1).reason === 'occupied';
  })());
  check('s7: free owned slot still valid', canPlaceThemeOnCube(ownedEmpty, 'farm', 1).valid === true);
}

// ── 9. Identical consecutive refusal toasts NEVER stack ──
{
  const s = base();
  const far = s.cubes.find(
    (c) => c.owner === 'neutral' && !c.isVillage && !isAdjacentToOwned(s.cubes, c)
  )!;
  let r = gameReducer(s, { type: 'PLACE_THEME', cubeId: far.id, themeId: 'farm' });
  r = gameReducer(r, { type: 'PLACE_THEME', cubeId: far.id, themeId: 'farm' });
  r = gameReducer(r, { type: 'PLACE_THEME', cubeId: far.id, themeId: 'farm' });
  const refusals = toastTexts(r).filter((m) => m.includes('بعيدة عن حدود مملكتك'));
  check('dedupe: verdict refusal answers every attempt (never deduped away)', refusals.length === 3, `got ${refusals.length}: ${JSON.stringify(toastTexts(r))}`);

  // A different toast in between breaks the run: A, B, A keeps both A's.
  const other = purchasableCube(s);
  let r2 = gameReducer(s, { type: 'PLACE_THEME', cubeId: far.id, themeId: 'farm' });
  r2 = gameReducer(r2, { type: 'PLACE_THEME', cubeId: other.id, themeId: 'farm' });
  r2 = gameReducer(r2, { type: 'PLACE_THEME', cubeId: far.id, themeId: 'farm' });
  const farCount = toastTexts(r2).filter((m) => m.includes('بعيدة عن حدود مملكتك')).length;
  check('dedupe: non-consecutive identical toasts both survive', farCount === 2, `got ${farCount}`);
}

// ── 10. Combined action on already-owned land: build only, land free ──
{
  const s = base();
  // Farm-spacing law: the first owned empty (117) is a genesis
  // trap plot for a farm (no lawful sea would remain), so the
  // combined build uses cube 107, cleared by DOOR_FIXTURE.
  // The case tests owned-land charging, not placement law.
  const ownedEmpty = s.cubes.find(
    (c) => c.id === 107 && c.owner === 'player' && !c.themeId && !c.secondThemeId
  )!;
  const buildCost = derivedBuildCost('farm', s.prices);
  const goldBefore = s.gold;
  const r = gameReducer(s, { type: 'PLACE_THEME_WITH_LAND', cubeId: ownedEmpty.id, themeId: 'farm' });
  check('owned: builds on owned land', r.cubes[ownedEmpty.id].themeId === 'farm');
  const farmReward = 0; // manual claim: ready only, not paid here
  check(
    'owned: charged build only, no land price (net of objective reward)',
    goldBefore - r.gold === buildCost - farmReward,
    `${goldBefore} -> ${r.gold}, build ${buildCost} reward ${farmReward}`
  );
}

console.log(`\n${pass} passed, ${fail} failed${fail ? ` — ${failures.join('; ')}` : ''}`);
if (fail > 0) process.exit(1);
