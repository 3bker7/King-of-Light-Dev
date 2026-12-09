// Noor Al-Shaab — V5 Prompt 3 gold-audit harness (runs the real game modules, no UI)
// Run: bun tests/gold-test.ts
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import {
  totalWorldGold,
  totalWorldSilver,
  transferGold,
  type GoldAccount,
} from '../repo/src/game/goldLedger';
import { executeTrade } from '../repo/src/game/economy';
import { serializeGameState, simulateOfflineProgress } from '../repo/src/game/save';
import { runLaborMatching } from '../repo/src/game/laborOffice';
import type { GameState } from '../repo/src/game/types';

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
function cubeAt(s: GameState, row: number, col: number) {
  return s.cubes[row * 12 + col];
}

/** First lawful owned build plot, by property.
 * Genesis fixture repair (world-placement fix round 2, 2026-12-06):
 * the suites' canonical first build plot (9,10) is the genesis Diamond
 * & Designs Store's own cube now, so a hard-coded build there is
 * refused as occupied. The intent is "the first lawful owned plot" —
 * scan owned empty non-rocky cubes instead of naming one cube.
 */
function firstEmptyOwned(s: GameState) {
  return s.cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && !c.isRocky
  )!;
}

/** Farm-spacing gate-fix (2026-12-07): the first empty owned plot
 * (119) is a genesis pair-trap for a first sea (strands the farm)
 * and breaks the 2.6 seam for a shop. The intent is a lawful
 * sea+shop, so scan owned empties through the real reducer until
 * the placement is accepted (sea@117, then shop@141). */
function placeLawful(s: GameState, themeId: 'sea' | 'shop'): GameState {
  for (const c of s.cubes) {
    if (c.owner !== 'player' || c.themeId !== null) continue;
    const next = gameReducer(s, { type: 'PLACE_THEME', cubeId: c.id, themeId });
    if (next.cubes[c.id].themeId === themeId) return next;
  }
  return s;
}
function ticks(s: GameState, n: number): GameState {
  let cur = s;
  for (let i = 0; i < n; i++) cur = gameReducer(cur, { type: 'TICK' });
  return cur;
}

// ---------- 1. Opening balances + endowment ledger ----------
{
  const s = createFreshGameState(42);
  check('fresh: palace fund = 1000', s.palaceOfPeople.gold === 1000, `got ${s.palaceOfPeople.gold}`);
  check('fresh: peoples bank = 5000', s.peoplesBank.gold === 5000, `got ${s.peoplesBank.gold}`);
  check(
    'fresh: totalWorldGold = treasury + citizens + 6000',
    totalWorldGold(s) === s.gold + s.citizenWealth + 6000,
    `total=${totalWorldGold(s)} gold=${s.gold} cw=${s.citizenWealth}`
  );
  const opening = s.ledger.filter((e) => e.day === 0 && e.kind === 'gift');
  check('fresh: opening endowment entries >= 3', opening.length >= 3, `got ${opening.length}`);

  // Hydrate roundtrip must NOT duplicate the endowment
  const savedAt = Date.now();
  const persisted = serializeGameState(s, savedAt);
  const restored = hydrateGameState(persisted);
  const opening2 = restored.ledger.filter((e) => e.day === 0 && e.kind === 'gift');
  check('hydrate: endowment not duplicated', opening2.length === opening.length,
    `before=${opening.length} after=${opening2.length}`);
  check('hydrate: total world gold preserved', totalWorldGold(restored) === totalWorldGold(s));
}

// ---------- 2. transferGold: conservation on every ordered pair ----------
{
  let s = createFreshGameState(7);
  // seed the citizens account so citizens-side transfers are meaningful
  const seed = transferGold(s, { from: 'treasury', to: 'citizens', amount: 300, kind: 'gift', labelAr: 'seed' });
  check('seed treasury->citizens moved 300', seed.moved === 300 && seed.ok);
  s = seed.state;
  const accounts: GoldAccount[] = ['treasury', 'citizens', 'palace', 'bank'];
  const balanceOf = (st: GameState, a: GoldAccount) =>
    a === 'treasury' ? st.gold : a === 'citizens' ? st.citizenWealth : a === 'palace' ? st.palaceOfPeople.gold : st.peoplesBank.gold;
  let allConserve = true;
  let allCapped = true;
  let noneNegative = true;
  for (const from of accounts) {
    for (const to of accounts) {
      if (from === to) continue;
      for (const amount of [1, 100, 10_000_000]) {
        const before = totalWorldGold(s);
        const payerBefore = balanceOf(s, from);
        const r = transferGold(s, { from, to, amount, kind: 'trade', labelAr: 'probe' });
        if (totalWorldGold(r.state) !== before) allConserve = false;
        if (r.moved !== Math.min(amount, payerBefore)) allCapped = false;
        for (const a of accounts) if (balanceOf(r.state, a) < 0) noneNegative = false;
      }
    }
  }
  check('transferGold: total conserved on all 12 pairs x 3 amounts', allConserve);
  check('transferGold: moved always capped at payer balance', allCapped);
  check('transferGold: no balance ever negative', noneNegative);
}

// ---------- 3. transferGold: rejection + flooring + exact + immutability ----------
{
  const s = createFreshGameState(9);
  const total0 = totalWorldGold(s);
  for (const bad of [0, -50, NaN, Infinity]) {
    const r = transferGold(s, { from: 'palace', to: 'treasury', amount: bad, kind: 'trade', labelAr: 'bad' });
    check(`reject amount ${bad}: moved 0, not ok`, r.moved === 0 && !r.ok && totalWorldGold(r.state) === total0);
  }
  const frac = transferGold(s, { from: 'palace', to: 'treasury', amount: 10.9, kind: 'trade', labelAr: 'frac' });
  check('fractional 10.9 floored to 10', frac.moved === 10, `moved=${frac.moved}`);
  const exactFail = transferGold(s, { from: 'palace', to: 'treasury', amount: 5000, kind: 'trade', labelAr: 'x', exact: true });
  check('exact over-balance: refused, balances untouched',
    !exactFail.ok && exactFail.moved === 0 && exactFail.state.palaceOfPeople.gold === 1000 && exactFail.state.gold === s.gold);
  const before = s.gold;
  transferGold(s, { from: 'palace', to: 'treasury', amount: 100, kind: 'trade', labelAr: 'immut' });
  check('input state not mutated', s.gold === before);
}

// ---------- 4. Bourse settlement against the palace fund ----------
{
  const s = createFreshGameState(11);
  const warehouse = { ...s.warehouse, fish: 50 };
  // Sell 10 fish into a fund holding only 30 -> partial fill, conservation across gold+fund
  const sell = executeTrade(s.cubes, 0, warehouse, s.prices, {}, {}, 'fish', 'sell', 10, undefined, 0.3); // palace fund 30 silver
  check('bourse sell: palace-limited flag on short fund', sell.palaceLimited === true);
  check('bourse sell: filled qty < requested', sell.tradedQty < 10 && sell.tradedQty > 0, `filled=${sell.tradedQty}`);
  check('bourse sell: gold gained == fund paid out', Math.abs(sell.gold - (0.3 - sell.palaceGold)) < 1e-9 && sell.gold === sell.totalGoldMoved,
    `gold=${sell.gold} palaceAfter=${sell.palaceGold}`);
  check('bourse sell: warehouse lost exactly the filled qty', sell.warehouse.fish === 50 - sell.tradedQty);
  // Buy 5 fish with 500 gold into a fund of 1000 -> payment lands in the fund
  const buy = executeTrade(s.cubes, 500, s.warehouse, s.prices, {}, {}, 'fish', 'buy', 5, undefined, 1000);
  check('bourse buy: treasury loss == fund gain', Math.abs((500 - buy.gold) - (buy.palaceGold - 1000)) < 1e-9,
    `goldAfter=${buy.gold} palaceAfter=${buy.palaceGold}`);
  check('bourse buy: resources arrived', buy.warehouse.fish === (s.warehouse.fish ?? 0) + 5);
}

// ---------- 5. Zero-mint: live ticks with a staffed shop + sea ----------
{
  let s = createFreshGameState(13);
  s = placeLawful(s, 'sea');
  s = placeLawful(s, 'shop');
  // Tier 2-C: this scenario's own title says "staffed shop + sea" — the
  // sea now needs its crew actually seated (labor matching, as in play).
  s = { ...s, citizens: runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths).citizens };
  const gold0 = s.gold;
  const total0 = totalWorldGold(s);
  // Silver-exact world VALUE (board repair V1): gold*100 + every
  // held silver fraction. Real daily wages now move gold INTO
  // silver fractions at the day rollover — value, never minted.
  // Gold-meter fix (B64 spec A): the local helper this suite used to
  // inline is now the engine's own totalWorldSilver — same formula,
  // completed with the palace silver purse the helper omitted.
  const worldValueSilver = (x: typeof s) => totalWorldSilver(x);
  const value0 = worldValueSilver(s);
  s = ticks(s, 3000); // 2.5 game-hours: many production cycles; crosses one day rollover
  check('zero-mint live: sea produced fish (production engine ran)', (s.warehouse.fish ?? 0) > 0,
    `fish=${s.warehouse.fish ?? 0}`);
  check('zero-mint live: world VALUE conserved exactly (gold+silver) across the rollover', worldValueSilver(s) === value0,
    `value ${value0} -> ${worldValueSilver(s)}`);
  check('zero-mint live: the only gold movement is the crew\'s real daily wage, paid in silver', (s.salarySystem.monthDueSilver ?? 0) > 0 && (s.salarySystem.monthPaidSilver ?? 0) === (s.salarySystem.monthDueSilver ?? 0),
    `due=${s.salarySystem.monthDueSilver} paid=${s.salarySystem.monthPaidSilver} gold ${gold0} -> ${s.gold}`);
}

// ---------- 6. Offline: conservation across a full month boundary ----------
{
  let s = createFreshGameState(15);
  s = placeLawful(s, 'sea');
  s = placeLawful(s, 'shop');
  const total0 = totalWorldSilver(s);
  const savedAt = Date.now();
  const persisted = serializeGameState(s, savedAt);
  // 10 real days = 30 game days: crosses exactly one monthly processor run
  const { restored } = simulateOfflineProgress(persisted, savedAt + 10 * 24 * 3600 * 1000);
  const back = hydrateGameState(restored);
  // Gold-meter fix (B64 spec B): asserted on the corrected SILVER
  // meter — the monthly run can settle an estate into silver purses
  // that gold counters alone cannot see (the phantom -1).
  check('offline 30d: total world value conserved (silver meter)', totalWorldSilver(back) === total0,
    `before=${total0} after=${totalWorldSilver(back)}`);
  check('offline 30d: no negative balances',
    back.gold >= 0 && back.citizenWealth >= 0 && back.palaceOfPeople.gold >= 0 && back.peoplesBank.gold >= 0);
}

console.log(`\n==== GOLD RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
