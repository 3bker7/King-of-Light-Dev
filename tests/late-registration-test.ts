// Late-registration probe (owner defect 2026-12-05 21:05): objectives,
// achievements and the record must register IN THE SAME ACTION TICK that
// completes them — never at a day/month/session boundary.
//
// Surfaces measured per scenario:
//   (1) objectives panel state  -> state.objectives[].completed
//   (2) achievement surface     -> objective-completed toast in state.toasts
//   (3) the record (السجل)      -> ledger entry kind 'objective' stamped
//                                  with the completion day
//   (4) emergent record         -> state.chronicle milestone entries
//
// Run: bun tests/late-registration-test.ts
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import {
  serializeGameState,
  simulateOfflineProgress,
} from '../src/game/save';
import type { GameState } from '../src/game/types';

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

const NOW = 1_767_225_600_000; // fixed wall clock for the probe

function objDone(s: GameState, id: string): boolean {
  return s.objectives.find((o) => o.id === id)?.completed === true;
}
function achievementToast(s: GameState): boolean {
  return s.toasts.some((t) => t.message.includes('تم إنجاز الهدف'));
}
function recordEntry(s: GameState): { day: number } | undefined {
  return s.ledger.find((e) => e.kind === 'objective');
}
function chronicleHas(s: GameState, id: string): boolean {
  return (s.chronicle ?? []).some((e) => e.id === id);
}
function cubeAt(s: GameState, row: number, col: number) {
  return s.cubes[row * 12 + col];
}
/** First empty player cube. (Adoption fixture migration 2026-12-07: the
 * probe originally placed on cube (9,10), which the later standalone
 * Diamond-shop adoption now occupies at genesis — placement there is
 * correctly rejected as occupied, so the milestone scenarios place on
 * a genuinely empty owned cube instead. Intent unchanged.) */
function emptyOwnedCube(s: GameState) {
  const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId);
  if (!cube) throw new Error('no empty owned cube in fresh state');
  return cube;
}
/** Ticks until the objective registers (999 = never within the cap). */
function ticksToRegister(s: GameState, id: string, cap = 4000): number {
  let cur = s;
  for (let i = 1; i <= cap; i++) {
    cur = gameReducer(cur, { type: 'TICK' });
    if (objDone(cur, id)) return i;
  }
  return 999;
}

// ---------- A. Control: a direct build through PLACE_THEME ----------
{
  const fresh = createFreshGameState(NOW, NOW);
  const dayBefore = fresh.day;
  const after = gameReducer(fresh, {
    type: 'PLACE_THEME',
    cubeId: cubeAt(fresh, 10, 9).id,
    themeId: 'sea',
  });
  const rec = recordEntry(after);
  console.log(
    `[A] PLACE_THEME sea: completed=${objDone(after, 'build_sea')} toast=${achievementToast(after)} ledgerDay=${rec?.day} actionDay=${dayBefore}`
  );
  check('A: build_sea registers in the same action (objectives)', objDone(after, 'build_sea'));
  check('A: achievement toast fires in the same action', achievementToast(after));
  check('A: record entry written the same day', rec !== undefined && rec.day === dayBefore, `ledgerDay=${rec?.day}`);
}

// ---------- B. Session load: a save whose world already satisfies an
// objective the save never marked complete (cloud save / legacy save /
// a writer that changed the world without evaluating). ----------
function craftedWorldSave(): ReturnType<typeof serializeGameState> {
  const fresh = createFreshGameState(NOW, NOW);
  const withWorld: GameState = {
    ...fresh,
    cubes: fresh.cubes.map((c) => {
      if (c.id === cubeAt(fresh, 10, 9).id) return { ...c, themeId: 'sea' as const, builtAt: NOW };
      if (c.id === cubeAt(fresh, 11, 9).id) return { ...c, themeId: 'farm' as const, builtAt: NOW };
      return c;
    }),
  };
  return serializeGameState(withWorld, NOW);
}
{
  const loaded = hydrateGameState(craftedWorldSave());
  const lagTicks = objDone(loaded, 'build_sea') ? 0 : ticksToRegister(loaded, 'build_sea');
  console.log(
    `[B] hydrate: completedAtLoad=${objDone(loaded, 'build_sea')} toastAtLoad=${achievementToast(loaded)} recordAtLoad=${!!recordEntry(loaded)} lagTicks=${lagTicks} lagDays=${(lagTicks / 3600).toFixed(3)}`
  );
  check('B: build_sea registers AT LOAD (lag 0)', objDone(loaded, 'build_sea'));
  check('B: build_farm registers AT LOAD too', objDone(loaded, 'build_farm'));
  check('B: achievement toast present at load', achievementToast(loaded));
  check('B: record entry written at load', recordEntry(loaded) !== undefined);
  check('B: chronicle records both completions at load', chronicleHas(loaded, 'obj_build_sea') && chronicleHas(loaded, 'obj_build_farm'));
  // A non-evaluating UI action must also never be the thing that
  // "finally" registers it later — registration already happened.
  const afterMute = gameReducer(loaded, { type: 'TOGGLE_MUTE' });
  check('B: still registered after a non-evaluating action', objDone(afterMute, 'build_sea'));
}

// ---------- C. Offline return: the same world, restored after 2 days
// away through simulateOfflineProgress + hydrate (the App load path). ----------
{
  const saved = craftedWorldSave();
  const { restored } = simulateOfflineProgress(saved, NOW + 2 * 24 * 3600 * 1000);
  const loaded = hydrateGameState(restored);
  console.log(
    `[C] offline return: completedAtLoad=${objDone(loaded, 'build_sea')} recordAtLoad=${!!recordEntry(loaded)}`
  );
  check('C: offline-returned objective registers AT LOAD (lag 0)', objDone(loaded, 'build_sea'));
  check('C: record entry written at offline return load', recordEntry(loaded) !== undefined);
}

// ---------- D. Cloud-save application through the reducer ----------
{
  const applied = gameReducer(createFreshGameState(NOW, NOW), {
    type: 'APPLY_CLOUD_SAVE',
    save: craftedWorldSave(),
    toastMessage: 'تمت المزامنة',
  });
  console.log(`[D] APPLY_CLOUD_SAVE: completed=${objDone(applied, 'build_sea')}`);
  check('D: cloud save registers objectives in the same action', objDone(applied, 'build_sea'));
}

// ---------- E. A non-evaluating action that crosses an objective:
// visa arrivals raising population to the level-2 target (25). ----------
{
  const fresh = createFreshGameState(NOW, NOW);
  const lvl2: GameState = {
    ...fresh,
    level: 2,
    population: 24,
    objectives: fresh.objectives.map((o) =>
      o.level === 1 ? { ...o, completed: true } : o
    ),
  };
  const after = gameReducer(lvl2, {
    type: 'APPLY_VISA_ARRIVALS',
    arrivals: [
      {
        visaId: 'probe-visa-1',
        fromUid: 'probe-kingdom',
        fromKingdomNameAr: 'مملكة الاختبار',
        month: 0,
        snapshot: { name: 'وافد الاختبار' } as never,
      },
    ],
  });
  const lagTicks = objDone(after, 'reach_25_pop') ? 0 : ticksToRegister(after, 'reach_25_pop');
  console.log(
    `[E] APPLY_VISA_ARRIVALS pop 24->${after.population}: reach_25_pop=${objDone(after, 'reach_25_pop')} lagTicks=${lagTicks}`
  );
  check('E: reach_25_pop registers in the visa action itself (lag 0)', objDone(after, 'reach_25_pop'));
  check(
    'E: record (chronicle) entry written in the visa action — reach_25_pop pays 0 gold, so the chronicle is its record',
    chronicleHas(after, 'obj_reach_25_pop')
  );
}

// ---------- F. Emergent accomplishments: real milestones that are NOT
// listed objectives must land in the record (chronicle) as they happen. ----------
{
  const fresh = createFreshGameState(NOW, NOW);
  const withWell = gameReducer(fresh, {
    type: 'PLACE_THEME',
    cubeId: emptyOwnedCube(fresh).id,
    themeId: 'well',
  });
  console.log(`[F] first well: chronicle=${JSON.stringify(withWell.chronicle ?? null)}`);
  check('F: first well recorded in the chronicle in the same action', chronicleHas(withWell, 'first_well'));
  const again = gameReducer(withWell, { type: 'TICK' });
  check(
    'F: milestone recorded exactly once (idempotent)',
    (again.chronicle ?? []).filter((e) => e.id === 'first_well').length === 1
  );
  // First shop (a level-2 theme) on a level-2 kingdom.
  const lvl2: GameState = {
    ...fresh,
    level: 2,
    warehouse: { ...fresh.warehouse, wood: 10, stone: 10 },
    objectives: fresh.objectives.map((o) =>
      o.level === 1 ? { ...o, completed: true } : o
    ),
  };
  const withShop = gameReducer(lvl2, {
    type: 'PLACE_THEME',
    cubeId: emptyOwnedCube(lvl2).id,
    themeId: 'shop',
  });
  console.log(`[F] first shop: chronicle=${JSON.stringify(withShop.chronicle ?? null)}`);
  // V3.1358: «افتُتح أول متجر» means opened and working — this
  // shop stands crewless (every founder already holds a seat), so
  // it is not recorded as opened until a seller is seated.
  check('F: crewless first shop not recorded as opened yet', !chronicleHas(withShop, 'first_shop'));
  // Population milestone 50 via visa arrivals (25 arrivals onto pop 25).
  const popBase: GameState = { ...fresh, population: 49 };
  const arrivals = Array.from({ length: 1 }, (_, i) => ({
    visaId: `probe-visa-pop-${i}`,
    fromUid: 'probe-kingdom',
    fromKingdomNameAr: 'مملكة الاختبار',
    month: 0,
    snapshot: { name: `وافد ${i}` } as never,
  }));
  const popped = gameReducer(popBase, { type: 'APPLY_VISA_ARRIVALS', arrivals });
  console.log(`[F] pop 49->${popped.population}: chronicle pop_50=${chronicleHas(popped, 'pop_50')}`);
  check('F: population 50 milestone recorded in the same action', chronicleHas(popped, 'pop_50'));
}

// ---------- G. Guards: prereq map + level-1 reward totals untouched ----------
{
  const fresh = createFreshGameState(NOW, NOW);
  const lvl1 = fresh.objectives.filter((o) => o.level === 1);
  const total = lvl1.reduce((a, o) => a + o.rewardGold, 0);
  check('G: level-1 reward total stays exactly 120', total === 120, `got ${total}`);
  check(
    'G: objective list unchanged (8 objectives, same ids/order)',
    fresh.objectives.map((o) => o.id).join(',') ===
      'build_sea,build_farm,hold_30_food,reach_60_satisfaction,reach_25_pop,own_15_cubes,hold_200_gold,build_cemetery',
    fresh.objectives.map((o) => o.id).join(',')
  );
  check('G: fresh satisfaction anchor 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
  check('G: fresh state carries no chronicle field (soak shape)', fresh.chronicle === undefined);
}

console.log(`\n=== late-registration: ${pass} pass, ${fail} fail ===`);
if (failures.length) console.log(`failures: ${failures.join(' | ')}`);
process.exit(fail > 0 ? 1 : 0);
