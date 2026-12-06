// Level-2 materials grant, RETROACTIVE (owner ruling 2026-12-05 23:45,
// decision 136): on reaching level 2 a kingdom receives +500 of EVERY
// raw material, once. Kingdoms already at level >= 2 receive it
// automatically on load (silent migration, recorded in the real
// record); the «فحص» claim-check beside the «إشعارات» notice grants
// immediately if the automatic path missed, reports «تم الاستلام» if
// already credited, and can never double-pay.
// Run: bun tests/level2-grant-test.ts
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import {
  LEVEL2_GRANT_AMOUNT,
  RAW_MATERIALS,
  checkLevel2Grant,
} from '../src/game/level2Grant';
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

function warehouseOf(state: GameState) {
  return state.warehouse;
}
function rawTotals(state: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of RAW_MATERIALS) out[r] = warehouseOf(state)[r] ?? 0;
  return out;
}
function allRawPlus(state: GameState, base: GameState, delta: number): boolean {
  return RAW_MATERIALS.every(
    (r) => (warehouseOf(state)[r] ?? 0) === (warehouseOf(base)[r] ?? 0) + delta
  );
}

// ---------- (0) The raw-material set is the game's real one ----------
// Primary goods: harvested / extracted / gathered directly from land,
// sea and herds — never the output of a transforming workshop, mill,
// bakery, weaver, factory, tannery or jeweler.
{
  const expected = [
    'fish', 'crops', 'wheat', 'fruit', 'lamb', 'beef', 'wood', 'water',
    'stone', 'iron', 'copper', 'goldOre', 'gem', 'oil', 'cotton', 'flax',
    'hide',
  ];
  check(
    'set: RAW_MATERIALS is exactly the 17 primary goods',
    JSON.stringify([...RAW_MATERIALS].sort()) === JSON.stringify([...expected].sort()),
    `got ${JSON.stringify(RAW_MATERIALS)}`
  );
  check('set: grant amount is 500', LEVEL2_GRANT_AMOUNT === 500);
  const manufactured = ['flour', 'bread', 'cloth', 'clothes', 'leather', 'shoes', 'tools', 'jewelry'];
  check(
    'set: no manufactured good is in the grant set',
    manufactured.every((m) => !(RAW_MATERIALS as string[]).includes(m))
  );
}

// ---------- (5) Genesis untouched ----------
{
  const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);
  check('genesis: satisfaction anchor exactly 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
  check('genesis: level 1', fresh.level === 1);
  check(
    'genesis: no grant record, no system notices (absent-when-default)',
    fresh.level2Grant === undefined && fresh.systemNotices === undefined,
    `grant=${JSON.stringify(fresh.level2Grant)} notices=${JSON.stringify(fresh.systemNotices)}`
  );
  const saved = serializeGameState(fresh, 1_700_000_000_000);
  const json = JSON.stringify(saved);
  check(
    'genesis: serialized save carries no grant keys',
    !json.includes('level2Grant') && !json.includes('systemNotices')
  );
  const rehydrated = hydrateGameState(saved);
  check(
    'genesis: hydrate of a level-1 save grants nothing',
    rehydrated.level2Grant === undefined &&
      RAW_MATERIALS.every((r) => rehydrated.warehouse[r] === fresh.warehouse[r])
  );
}

// ---------- (1) Retroactive auto-credit on load, exactly once ----------
{
  const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);
  // A kingdom that reached level 2 before the grant existed: its save
  // (stamped by the real serializer) carries level 2 and no record.
  const saved = serializeGameState({ ...fresh, level: 2 }, 1_700_000_000_000);
  const loaded = hydrateGameState(saved);
  check('retro: level-2 kingdom is credited on load', loaded.level2Grant?.credited === true, `got ${JSON.stringify(loaded.level2Grant)}`);
  check('retro: credit recorded as automatic', loaded.level2Grant?.via === 'auto');
  check(
    'retro: exactly +500 of every raw material',
    allRawPlus(loaded, fresh, LEVEL2_GRANT_AMOUNT),
    `iron ${loaded.warehouse.iron} vs ${fresh.warehouse.iron}`
  );
  check(
    'retro: manufactured goods untouched',
    loaded.warehouse.bread === fresh.warehouse.bread &&
      loaded.warehouse.tools === fresh.warehouse.tools &&
      loaded.warehouse.jewelry === fresh.warehouse.jewelry &&
      loaded.warehouse.clothes === fresh.warehouse.clothes
  );
  check(
    'retro: a system notice for «إشعارات» is recorded as data',
    Array.isArray(loaded.systemNotices) &&
      loaded.systemNotices.some((n) => n.kind === 'level2_grant' && n.checkable === true),
    `got ${JSON.stringify(loaded.systemNotices)}`
  );
  check(
    'retro: the grant is visible in the ledger as a grant (never a silent mint)',
    loaded.ledger.some((e) => e.labelAr.includes('منحة المستوى الثاني')),
    `ledger tail ${JSON.stringify(loaded.ledger.slice(-2))}`
  );
  // Reload: serialize the credited kingdom and hydrate again.
  const saved2 = serializeGameState(loaded, 1_700_000_100_000);
  check('retro: credited record persists through serialize', saved2.level2Grant?.credited === true);
  const reloaded = hydrateGameState(saved2);
  check(
    'retro: reload grants NOTHING a second time (incl. hide, past the slaughter-cycle cap)',
    RAW_MATERIALS.every((r) => reloaded.warehouse[r] === loaded.warehouse[r]),
    `hide ${reloaded.warehouse.hide} vs ${loaded.warehouse.hide}; iron ${reloaded.warehouse.iron} vs ${loaded.warehouse.iron}`
  );
  check('retro: exactly one grant ledger entry after reload',
    reloaded.ledger.filter((e) => e.labelAr.includes('منحة المستوى الثاني')).length === 1);
  check('retro: exactly one grant notice after reload',
    (reloaded.systemNotices ?? []).filter((n) => n.kind === 'level2_grant').length === 1);

  // ---------- (2) فحص after automatic delivery ----------
  check('check: entitlement read from the real record says already credited',
    checkLevel2Grant(reloaded) === 'already_received');
  const before = rawTotals(reloaded);
  const afterCheck = gameReducer(reloaded, { type: 'CHECK_LEVEL2_GRANT' });
  check('check: فحص after auto-delivery reports «تم الاستلام»',
    afterCheck.level2GrantCheckResult === 'already_received', `got ${afterCheck.level2GrantCheckResult}`);
  check('check: فحص after auto-delivery changes no balance',
    RAW_MATERIALS.every((r) => afterCheck.warehouse[r] === before[r]));
}

// ---------- (3) فحص when the automatic credit was missed ----------
{
  const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);
  const missed: GameState = { ...fresh, level: 2 }; // in-memory level-2, no record
  check('missed: real record shows not-yet-credited', checkLevel2Grant(missed) === 'entitled_uncredited');
  const granted = gameReducer(missed, { type: 'CHECK_LEVEL2_GRANT' });
  check('missed: فحص grants immediately', granted.level2GrantCheckResult === 'granted', `got ${granted.level2GrantCheckResult}`);
  check('missed: فحص credit is recorded with via=check', granted.level2Grant?.via === 'check');
  check('missed: فحص adds exactly +500 per raw material', allRawPlus(granted, fresh, LEVEL2_GRANT_AMOUNT));
  const second = gameReducer(granted, { type: 'CHECK_LEVEL2_GRANT' });
  check('missed: second فحص reports «تم الاستلام»', second.level2GrantCheckResult === 'already_received');
  check('missed: second فحص grants nothing (never double-pays)',
    RAW_MATERIALS.every((r) => second.warehouse[r] === granted.warehouse[r]));
}

// ---------- (4) Level-1: not entitled; reaching level 2 fires the grant ----------
{
  const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);
  check('level1: not entitled', checkLevel2Grant(fresh) === 'not_entitled');
  const checked = gameReducer(fresh, { type: 'CHECK_LEVEL2_GRANT' });
  check('level1: فحص reports not-yet-entitled', checked.level2GrantCheckResult === 'not_entitled');
  check('level1: فحص grants nothing and writes no record',
    checked.level2Grant === undefined &&
      RAW_MATERIALS.every((r) => checked.warehouse[r] === fresh.warehouse[r]));

  // Reaching level 2 through the real progression path: complete every
  // level-1 objective, then run an action that evaluates progression.
  const ready: GameState = {
    ...fresh,
    objectives: fresh.objectives.map((o) => (o.level === 1 ? { ...o, completed: true } : o)),
  };
  const leveled = gameReducer(ready, { type: 'TICK' });
  check('levelup: the progression path reaches level 2', leveled.level === 2, `got ${leveled.level}`);
  check('levelup: the grant fires on reaching level 2', leveled.level2Grant?.credited === true);
  check('levelup: +500 per raw material on top of the legacy level-2 gift',
    leveled.warehouse.iron === fresh.warehouse.iron + LEVEL2_GRANT_AMOUNT &&
      leveled.warehouse.copper === fresh.warehouse.copper + LEVEL2_GRANT_AMOUNT &&
      leveled.warehouse.wood === fresh.warehouse.wood + LEVEL2_GRANT_AMOUNT + 8 &&
      leveled.warehouse.stone === fresh.warehouse.stone + LEVEL2_GRANT_AMOUNT + 4,
    `wood ${leveled.warehouse.wood} stone ${leveled.warehouse.stone} iron ${leveled.warehouse.iron}`);
}

console.log(`\nlevel2-grant: ${pass} passed, ${fail} failed`);
if (failures.length) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
