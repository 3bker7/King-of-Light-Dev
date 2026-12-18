// Board queue #2 — UNFREEZE CONSTRUCTION (board vote V3 winner):
// the palace valve funds construction (reserve floor + monthly cap,
// payroll senior), the People's Bank commissions buildings by
// ISTISNA' (sheikh audit 2026-11-30 item 4: the bank commissions,
// bears delivery risk, owns at delivery, sells at the declared
// deferred price — cost + a margin amount known at contract; the
// price NEVER grows with delay), and the offline batch window is
// capped at the chain engine's 12h production window (fish flood).
import { readFileSync } from 'node:fs';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { stampSaveIntegrity } from '../src/game/saveIntegrity';
import {
  applyConstructionFunding,
  computeIstisnaCapacity,
  computeIstisnaMarginRate,
  computeValveConstructionRoom,
  createConstructionIstisna,
  planConstructionFunding,
  processIstisnaMonth,
} from '../src/game/construction';
import {
  ISTISNA_TERM_MONTHS,
  PALACE_CONSTRUCTION_RESERVE,
  THEMES,
  VALVE_CONSTRUCTION_MONTHLY_CAP,
} from '../src/game/constants';
import { runLaborMatching } from '../src/game/laborOffice';
import { getSeaFishOutput } from '../src/game/production';
import type { ConstructionIstisna, GameState } from '../src/game/types';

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
  return { ...s, ...over };
}

function readyIstisna(over: Partial<ConstructionIstisna> = {}): ConstructionIstisna {
  return { ...createConstructionIstisna(), status: 'ready', ...over };
}


// V3.910: genesis layout moved — the only empty owned plot (143)
// is corridor-blocked by neighbours and the sea objective traps
// builds. Funding cases prep a lawful plot: pair objectives done,
// neighbouring genesis buildings cleared. Funding law unchanged.
function prepFunding(s: GameState): GameState {
  return {
    ...s,
    objectives: s.objectives.map((o) =>
      o.id === 'build_farm' || o.id === 'build_sea' ? { ...o, completed: true } : o
    ),
    cubes: s.cubes.map((c) =>
      c.owner === 'player' ? { ...c, themeId: null, secondThemeId: null } : c
    ),
  };
}

function emptyOwnedCube(s: GameState) {
  const palaceId = s.cubes.find((c) => c.themeId === 'palace')?.id;
  const empty = s.cubes.filter(
    (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== palaceId
  );
  // Farm-spacing fix round 2: the first empty cube (117) is a
  // genesis pair-trap plot for a first house/market, refused
  // before funding is reached; these cases test FUNDING, so
  // they build on cube 141, which leaves farm+sea achievable.
  return empty.find((c: { id: number }) => c.id === 141) ?? empty[0];
}

// ── 1. Funding plan math ──────────────────────────────────────────
{
  const s = base({ gold: 1000 });
  const p = planConstructionFunding(s, 300);
  check('plan: treasury covers all when it can', p.ok && p.fromTreasury === 300 && p.fromValve === 0 && p.fromIstisna === 0);
}
{
  // Palace 2,000: reserve room 1,500 but monthly cap 600 binds.
  const s = base({ gold: 0, palaceOfPeople: { gold: 2000, heldEstates: 0 } });
  const p = planConstructionFunding(s, 900);
  check('plan: valve capped by monthly cap', p.fromValve === VALVE_CONSTRUCTION_MONTHLY_CAP, `valve=${p.fromValve}`);
  check('plan: shortfall reported honestly', !p.ok && p.shortfall === 300, `shortfall=${p.shortfall}`);
}
{
  // Palace at the reserve: no construction release at all.
  const s = base({ gold: 0, palaceOfPeople: { gold: PALACE_CONSTRUCTION_RESERVE, heldEstates: 0 } });
  check('plan: reserve floor is absolute', computeValveConstructionRoom(s) === 0);
}
{
  // Monthly cap already spent this month -> nothing; last month -> reset.
  const spent = base({
    gold: 0,
    palaceOfPeople: { gold: 3000, heldEstates: 0 },
    valveConstructionMonth: 5,
    valveConstructionReleased: VALVE_CONSTRUCTION_MONTHLY_CAP,
    totalMonths: 5,
  });
  check('plan: monthly cap spent -> room 0', computeValveConstructionRoom(spent) === 0);
  const rolled = { ...spent, totalMonths: 6 };
  check('plan: new month resets the cap room', computeValveConstructionRoom(rolled) === VALVE_CONSTRUCTION_MONTHLY_CAP);
}
{
  // Istisna capacity: bank 5,000, reserve 1,000, no income history ->
  // floor 200 binds. With income 1,000/mo -> 2,000 binds below bank room.
  const noIncome = base({ constructionIstisna: readyIstisna() });
  check('capacity: floor binds without income history', computeIstisnaCapacity(noIncome) === 200, `cap=${computeIstisnaCapacity(noIncome)}`);
  const withIncome = base({
    constructionIstisna: readyIstisna(),
    lastMonthStats: { ...noIncome.lastMonthStats, foodRevenue: 600, businessTax: 400 },
  });
  check('capacity: income multiple binds', computeIstisnaCapacity(withIncome) === 2000, `cap=${computeIstisnaCapacity(withIncome)}`);
  const dormant = base({ constructionIstisna: createConstructionIstisna() });
  check('capacity: zero until activated (the king chooses)', computeIstisnaCapacity(dormant) === 0);
  const frozen = base({ constructionIstisna: readyIstisna({ status: 'frozen', principal: 100, margin: 4, repayable: 104 }) });
  check('capacity: zero while frozen', computeIstisnaCapacity(frozen) === 0);
}
{
  // Margin rate: par 4%, basket 150 -> 4% + 50*0.2% = 14% -> capped 12%; basket 0 -> floored 2%.
  check('margin rate: par', computeIstisnaMarginRate(100) === 0.04);
  check('margin rate: cap', computeIstisnaMarginRate(150) === 0.12);
  check('margin rate: floor', computeIstisnaMarginRate(0) === 0.02);
}

// ── 2. Reducer integration: valve-funded build ────────────────────
{
  let s = prepFunding(base({ gold: 0, palaceOfPeople: { gold: 2000, heldEstates: 0 } }));
  const cube = s.cubes[143];
  const before = worldGold(s);
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const placed = s.cubes[cube.id].themeId === 'house' || s.cubes[cube.id].secondThemeId === 'house';
  check('valve build: placement succeeds on empty treasury', placed);
  check('valve build: world gold conserved', worldGold(s) === before, `${before} -> ${worldGold(s)}`);
  check(
    'valve build: ledger names the valve release',
    s.ledger.some((e) => e.labelAr.includes('صمام قصر الشعب — تمويل بناء'))
  );
  check(
    'valve build: toast names the source (no silent funding)',
    s.toasts.some((t) => t.message.includes('صمام قصر الشعب موّل'))
  );
  check(
    'valve build: monthly release counter recorded',
    s.valveConstructionReleased === Math.min(THEMES.house.cost, VALVE_CONSTRUCTION_MONTHLY_CAP),
    `released=${s.valveConstructionReleased} cost=${THEMES.house.cost}`
  );
  check(
    'valve build: palace never below reserve after release leg',
    s.palaceOfPeople.gold >= PALACE_CONSTRUCTION_RESERVE - THEMES.house.cost /* payment leg returns the cost to the palace */,
    `palace=${s.palaceOfPeople.gold}`
  );
}

// ── 3. Istisna'-funded build: identities ──────────────────────────
// Eligibility gate (owner 2026-11-30): the king contributes 25% of
// the house cost (25) = 7 gold from his own treasury first; the bank
// commissions only the remaining 18.
{
  let s = base({
    gold: 7,
    palaceOfPeople: { gold: PALACE_CONSTRUCTION_RESERVE, heldEstates: 0 },
    constructionIstisna: readyIstisna(),
    lastMonthStats: undefined as never,
  });
  s = prepFunding({ ...s, lastMonthStats: { ...createFreshGameState(1).lastMonthStats, foodRevenue: 1000 } });
  const cube = s.cubes[143];
  const bankBefore = s.peoplesBank.gold;
  const before = worldGold(s);
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const placed = s.cubes[cube.id].themeId === 'house' || s.cubes[cube.id].secondThemeId === 'house';
  const m = s.constructionIstisna;
  check('istisna build: placement succeeds', placed);
  check('istisna build: world gold conserved', worldGold(s) === before, `${before} -> ${worldGold(s)}`);
  check('istisna build: bank paid the manufacturing cost', bankBefore - s.peoplesBank.gold === m.principal, `bank ${bankBefore}->${s.peoplesBank.gold} principal=${m.principal}`);
  check('istisna build: principal is the cost minus the self-contribution', m.principal === THEMES.house.cost - 7, `principal=${m.principal} cost=${THEMES.house.cost}`);
  check('istisna build: margin is a known amount fixed at contract', m.margin === Math.round((THEMES.house.cost - 7) * 0.04), `margin=${m.margin}`);
  check('istisna build: repayable = cost + margin (the deferred sale price)', m.repayable === m.principal + m.margin);
  check('istisna build: contract active', m.status === 'active');
  check(
    'istisna build: ledger names the istisna payment to the manufacturer',
    s.ledger.some((e) => e.labelAr.includes('دفع الاستصناع للمصنّع'))
  );
  check(
    'istisna build: toast declares the sale + known profit',
    s.toasts.some((t) => t.message.includes('استصناع') && t.message.includes('ربح'))
  );
}

// ── 4. Sheikh's failure clause: undelivered build = no payment, no debt ──
{
  const mk = () =>
    base({
      gold: 0,
      palaceOfPeople: { gold: PALACE_CONSTRUCTION_RESERVE, heldEstates: 0 },
      constructionIstisna: readyIstisna(),
    });
  // (a) building on a collateral (mortgaged) cube is refused by the reducer.
  let s = mk();
  const cube = emptyOwnedCube(s);
  s = { ...s, cubes: s.cubes.map((c) => (c.id === cube.id ? { ...c, collateralLoanId: 'loan-x' } : c)) };
  const bankBefore = s.peoplesBank.gold;
  const after = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  check(
    'failure clause: refused placement -> bank untouched, no debt',
    after.peoplesBank.gold === bankBefore && after.constructionIstisna.principal === 0 && after.constructionIstisna.repayable === 0
  );
  // (b) buying a non-purchasable cube is refused before funding.
  const wild = s.cubes.find((c) => c.owner === 'bank') ?? s.cubes.find((c) => c.owner !== 'player')!;
  const after2 = gameReducer(s, { type: 'BUY_CUBE', cubeId: wild.id });
  check(
    'failure clause: refused land purchase -> bank untouched, no debt',
    after2.peoplesBank.gold === bankBefore && after2.constructionIstisna.repayable === 0
  );
}

// ── 5. Land purchase via funding (bulk, one plan) ─────────────────
{
  let s = base({ gold: 0, palaceOfPeople: { gold: 2000, heldEstates: 0 } });
  const ownedList = s.cubes.filter((c) => c.owner === 'player');
  const cand = s.cubes
    .filter((c) => c.owner === 'neutral' && !c.isVillage && ownedList.some((o) => Math.abs(o.row - c.row) + Math.abs(o.col - c.col) === 1))
    .slice(0, 2)
    .map((c) => c.id);
  check('bulk land: two purchasable neighbours exist at genesis', cand.length === 2, `cand=${cand.length}`);
  const before = worldGold(s);
  const ownedBefore = s.cubes.filter((c) => c.owner === 'player').length;
  s = gameReducer(s, { type: 'BUY_CUBES_BULK', cubeIds: cand });
  check('bulk land: purchases land on empty treasury via valve', s.cubes.filter((c) => c.owner === 'player').length === ownedBefore + cand.length);
  check('bulk land: world gold conserved', worldGold(s) === before);
}

// ── 6. Spam / tier ceiling (hacker lens + eligibility condition 5) ──
{
  // A contract already at 190 principal with a fresh credit record
  // (tier cap 200): a draw may add at most 10 of principal, and a
  // build that needs more is refused, naming the ceiling.
  const s = base({
    gold: 0,
    palaceOfPeople: { gold: 700, heldEstates: 0 },
    constructionIstisna: {
      ...createConstructionIstisna(),
      status: 'active',
      principal: 190,
      margin: 8,
      repayable: 198,
      startMonth: 0,
    },
    lastMonthStats: { ...createFreshGameState(1).lastMonthStats, foodRevenue: 100000 },
  });
  const before = worldGold(s);
  const plan = planConstructionFunding(s, 210, 'grand_market');
  check('tier ceiling: leg capped at the record headroom (10)', plan.fromIstisna === 10, `leg=${plan.fromIstisna}`);
  const planBig = planConstructionFunding(s, 260, 'grand_market');
  check(
    'tier ceiling: an over-ceiling ask names the ceiling as its block',
    planBig.fromIstisna === 10 && planBig.istisnaBlock?.reason === 'tier_ceiling' && !planBig.ok
  );
  const applied = applyConstructionFunding(s, plan, 'build', 'بناء سوق');
  check('tier ceiling: applied principal lands exactly on the cap', applied !== null && applied.state.constructionIstisna.principal === 200);
  check('tier ceiling: world gold conserved by the capped draw', applied !== null && worldGold(applied.state) === before);
  check(
    'tier ceiling: repayable identity holds',
    applied !== null &&
      applied.state.constructionIstisna.repayable ===
        applied.state.constructionIstisna.principal + applied.state.constructionIstisna.margin
  );
  // Reducer level: level 3 + a full warehouse, so the refusal that
  // fires is the FUNDING refusal (not level/materials/placement).
  const rich: GameState = {
    ...s,
    // Farm-spacing fix round 2: a first grand_market on genesis
    // land strands farm+sea and is refused before funding; this
    // case tests the FUNDING ceiling, so the pair objectives
    // are complete here.
    objectives: s.objectives.map((o: GameState['objectives'][number]) =>
      o.id === 'build_farm' || o.id === 'build_sea'
        ? { ...o, completed: true }
        : o
    ),
    level: 3,
    warehouse: Object.fromEntries(
      Object.entries(s.warehouse).map(([k, v]) => [k, typeof v === 'number' ? 9999 : v])
    ) as GameState['warehouse'],
  };
  const richPrepped = prepFunding(rich);
  const cube = richPrepped.cubes[143];
  const refused = gameReducer(richPrepped, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'grand_market' });
  check(
    'tier ceiling: an over-ceiling build is refused and names the ceiling',
    refused.cubes[cube.id].themeId !== 'grand_market' &&
      refused.toasts.some((t) => t.message.includes('سقف سدادك')),
    `principal=${refused.constructionIstisna.principal} toasts=${JSON.stringify(refused.toasts.map((t) => t.message))}`
  );
  check('tier ceiling: refusal changed no money', worldGold(refused) === worldGold(richPrepped) && refused.constructionIstisna.principal === 190);
}

// ── 7. Installments: settle in full, debt never grows ─────────────
function contractState(over: Partial<GameState> = {}): GameState {
  return base({
    gold: 100000,
    constructionIstisna: {
      ...createConstructionIstisna(),
      status: 'active',
      principal: 600,
      margin: 24,
      repayable: 624,
      startMonth: 0,
    },
    ...over,
  });
}
{
  let st = contractState();
  const bankBefore = st.peoplesBank.gold;
  for (let mth = 1; mth <= ISTISNA_TERM_MONTHS; mth++) {
    const r = processIstisnaMonth({
      constructionIstisna: st.constructionIstisna,
      peoplesBank: st.peoplesBank,
      gold: st.gold,
      bankTrust: st.bankTrust,
      totalMonths: mth,
      day: mth * 30,
    });
    st = { ...st, constructionIstisna: r.constructionIstisna, peoplesBank: r.peoplesBank, gold: r.gold, bankTrust: r.bankTrust };
  }
  check('installments: paid in full over the term', st.constructionIstisna.paidSoFar === 624, `paid=${st.constructionIstisna.paidSoFar}`);
  check('installments: contract settled', st.constructionIstisna.status === 'settled');
  check('installments: bank received exactly the deferred price', st.peoplesBank.gold - bankBefore === 624, `bank delta=${st.peoplesBank.gold - bankBefore}`);
  check('installments: trust rose on settlement', st.bankTrust === Math.min(100, createFreshGameState(42).bankTrust + 10) || st.bankTrust > createFreshGameState(42).bankTrust, `trust=${st.bankTrust}`);
}
{
  // Three broke live months: the price must not move a single unit.
  let st = contractState({ gold: 0 });
  const repayable0 = st.constructionIstisna.repayable;
  let trust = st.bankTrust;
  for (let mth = 1; mth <= 3; mth++) {
    const r = processIstisnaMonth({
      constructionIstisna: st.constructionIstisna,
      peoplesBank: st.peoplesBank,
      gold: 0,
      bankTrust: trust,
      totalMonths: mth,
      day: mth * 30,
    });
    st = { ...st, constructionIstisna: r.constructionIstisna };
    trust = r.bankTrust;
  }
  const m = st.constructionIstisna;
  check('default: THE PRICE NEVER GROWS with delay', m.repayable === repayable0, `${repayable0} -> ${m.repayable}`);
  check('default: nothing was paid from an empty treasury', m.paidSoFar === 0);
  check('default: deferred is capped by what is owed', m.deferredDue > 0 && m.deferredDue <= repayable0, `deferred=${m.deferredDue}`);
  check('default: frozen after repeated misses', m.status === 'frozen', `status=${m.status} misses=${m.missedCount}`);
  check('default: trust fell per miss', trust === createFreshGameState(42).bankTrust - 15, `trust=${trust}`);
  // Recovery: a funded month pays the deferred + scheduled, unfreezes.
  const r = processIstisnaMonth({
    constructionIstisna: m,
    peoplesBank: st.peoplesBank,
    gold: 100000,
    bankTrust: trust,
    totalMonths: 4,
    day: 120,
  });
  check('recovery: payment clears deferral and unfreezes', r.constructionIstisna.deferredDue === 0 && r.constructionIstisna.status === 'active' && r.constructionIstisna.missedCount === 0);
  check('recovery: price still frozen after recovery', r.constructionIstisna.repayable === repayable0);
}
{
  // Offline hardship defers silently: no miss, no trust loss, no growth.
  const st = contractState({ gold: 0 });
  const r = processIstisnaMonth({
    constructionIstisna: st.constructionIstisna,
    peoplesBank: st.peoplesBank,
    gold: 0,
    bankTrust: st.bankTrust,
    totalMonths: 1,
    day: 30,
    isOffline: true,
  });
  check(
    'offline default: deferral without miss, trust loss, or growth',
    r.constructionIstisna.missedCount === 0 &&
      r.bankTrust === st.bankTrust &&
      r.constructionIstisna.repayable === 624 &&
      r.constructionIstisna.deferredDue > 0
  );
}
{
  // Early full repayment via the reducer.
  let st = contractState({ gold: 1000 });
  const bankBefore = st.peoplesBank.gold;
  st = gameReducer(st, { type: 'REPAY_ISTISNA_FULL' });
  check('early repay: settled', st.constructionIstisna.status === 'settled');
  check('early repay: bank received the remaining price', st.peoplesBank.gold - bankBefore === 624);
  const poor = contractState({ gold: 10 });
  const rejected = gameReducer(poor, { type: 'REPAY_ISTISNA_FULL' });
  check('early repay: rejected when treasury cannot cover', rejected.constructionIstisna.status === 'active' && rejected.peoplesBank.gold === poor.peoplesBank.gold);
}
{
  // Activation is the king's choice; bank at reserve cannot activate.
  let st = base();
  st = gameReducer(st, { type: 'ACTIVATE_ISTISNA' });
  check('activation: none -> ready', st.constructionIstisna.status === 'ready');
  const dry = base({ peoplesBank: { gold: 1000, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null } });
  const dryAfter = gameReducer(dry, { type: 'ACTIVATE_ISTISNA' });
  check('activation: refused when the bank holds only its reserve', dryAfter.constructionIstisna.status === 'none');
}

// ── 8. Hydrate fuzz ───────────────────────────────────────────────
{
  const forged = {
    ...serializeGameState(contractState(), 1000),
    constructionIstisna: {
      status: 'active',
      principal: 5000,
      margin: 5000,
      repayable: 1, // forged: owe almost nothing for 10,000 of bank money
      paidSoFar: 0,
      deferredDue: 0,
      monthsElapsed: 0,
      missedCount: 0,
      startMonth: 0,
      totalCommissioned: 5000,
    },
  };
  const h = hydrateGameState(stampSaveIntegrity(forged as never));
  check(
    'fuzz: stored repayable is never trusted — identity recomputed',
    h.constructionIstisna.repayable === 10000,
    `repayable=${h.constructionIstisna.repayable}`
  );
}
{
  const forged = {
    ...serializeGameState(contractState(), 1000),
    constructionIstisna: {
      status: 'active',
      principal: 100,
      margin: 4,
      repayable: 104,
      paidSoFar: 99999,
      deferredDue: 99999,
      monthsElapsed: 0,
      missedCount: 0,
      startMonth: 0,
      totalCommissioned: 100,
    },
    valveConstructionReleased: 999999,
  };
  const h = hydrateGameState(stampSaveIntegrity(forged as never));
  check('fuzz: overpaid contract collapses to settled', h.constructionIstisna.status === 'settled' && h.constructionIstisna.paidSoFar === 104);
  check('fuzz: valve release counter clamped to the monthly cap', h.valveConstructionReleased <= VALVE_CONSTRUCTION_MONTHLY_CAP);
}
{
  const forged = {
    ...serializeGameState(contractState(), 1000),
    constructionIstisna: { status: 'bogus', principal: 10 ** 12, margin: -5, repayable: 10 ** 12 },
  };
  const h = hydrateGameState(stampSaveIntegrity(forged as never));
  check('fuzz: garbage status collapses to none, zeroed', h.constructionIstisna.status === 'none' && h.constructionIstisna.principal === 0);
}
{
  // Honest roundtrip: a real active contract survives serialize->hydrate exactly.
  const st = contractState();
  const h = hydrateGameState(stampSaveIntegrity(serializeGameState(st, 1000) as never));
  check(
    'roundtrip: honest contract preserved',
    h.constructionIstisna.status === 'active' &&
      h.constructionIstisna.principal === 600 &&
      h.constructionIstisna.margin === 24 &&
      h.constructionIstisna.repayable === 624
  );
}

// ── 9. Offline fish flood cap ─────────────────────────────────────
{
  let s = createFreshGameState(13);
  // Genesis layout: no lawful sea plot is owned at founding;
  // buy the adjacent plot 106 first, then place the sea there.
  s = gameReducer({ ...s, gold: 100000 }, { type: 'BUY_CUBE', cubeId: 106 });
  const seaCube = s.cubes[106];
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: seaCube.id, themeId: 'sea' });
  const matched = runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths);
  s = { ...s, citizens: matched.citizens };
  const perCycle = getSeaFishOutput(s.cubes, s.cubes[seaCube.id]).amount;
  const now = 1_700_000_000_000;
  const persisted = serializeGameState(s, now);
  const month = simulateOfflineProgress(persisted, now + 30 * 3600 * 1000);
  const halfDay = simulateOfflineProgress(persisted, now + 43_200 * 1000);
  const fishMonth = month.restored.warehouse.fish - s.warehouse.fish;
  const fishHalfDay = halfDay.restored.warehouse.fish - s.warehouse.fish;
  check('fish cap: a staffed sea still produces offline', fishMonth > 0, `fish=${fishMonth} perCycle=${perCycle}`);
  check(
    'fish cap: 30 offline days produce no more than the 12h window',
    fishMonth <= fishHalfDay,
    `month=${fishMonth} halfDay=${fishHalfDay}`
  );
  check(
    'fish cap: production bounded by 720 cycles x per-cycle output',
    fishMonth <= 720 * Math.max(1, perCycle),
    `fish=${fishMonth} bound=${720 * Math.max(1, perCycle)}`
  );
  check(
    'fish cap: strictly below the old uncapped flood (1800 cycles)',
    fishMonth < 1800 * Math.max(1, perCycle),
    `fish=${fishMonth}`
  );
}

// ── 10. Truth gate: no riba vocabulary in the product surface ─────
{
  const files = [
    '../src/game/construction.ts',
    '../src/game/constants.ts',
    '../src/game/types.ts',
    '../src/game/advisor.ts',
    '../src/components/BankOverlay.tsx',
  ];
  for (const f of files) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8');
    check(`truth: no "interest" in ${f.split('/').pop()}`, !/\binterest\b/i.test(text));
    check(`truth: no «فائدة» in ${f.split('/').pop()}`, !text.includes('فائدة'));
    check(`truth: no «ائتمان» naming in ${f.split('/').pop()}`, !text.includes('ائتمان'));
  }
  const construction = readFileSync(new URL('../src/game/construction.ts', import.meta.url), 'utf8');
  check('truth: the mechanism is named istisna in code', construction.includes('Istisna') && construction.includes('استصناع'));
}

// ── 11. Eligibility gate (owner decision 2026-11-30) ─────────────
import {
  evaluateIstisnaEligibility,
  istisnaTierCap,
} from '../src/game/construction';
import { ISTISNA_COLLATERAL_ID } from '../src/game/constants';
import { getCubePurchasePrice } from '../src/game/production';

function richReady(over: Partial<GameState> = {}): GameState {
  return base({
    gold: 0,
    palaceOfPeople: { gold: 100000, heldEstates: 0 },
    peoplesBank: { gold: 100000, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    constructionIstisna: readyIstisna({ settledContracts: 4 }),
    lastMonthStats: { ...createFreshGameState(1).lastMonthStats, foodRevenue: 100000 },
    ...over,
  });
}
{
  // Regression: the sim found 'ready' collapsed to 'settled' at
  // hydrate (0 >= 0). An activated facility must survive a roundtrip.
  const st = base({ constructionIstisna: readyIstisna() });
  const h = hydrateGameState(stampSaveIntegrity(serializeGameState(st, 1000) as never));
  check('gate regression: ready survives the hydrate roundtrip', h.constructionIstisna.status === 'ready');
  check('gate regression: capacity is live after the roundtrip', computeIstisnaCapacity(h) > 0);
}
{
  const s = richReady();
  const e = evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 0, remaining: 100, themeId: 'farm' });
  check('gate C1: no self-contribution -> no draw', e.maxLeg === 0 && e.block?.reason === 'self_contribution');
  check('gate C1: the refusal names both numbers', e.block !== null && e.block.detailAr.includes('0') && e.block.detailAr.includes('25'));
  const ok = evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 25, remaining: 75, themeId: 'farm' });
  check('gate C1: 25% own money opens the draw', ok.maxLeg === 75, `leg=${ok.maxLeg}`);
}
{
  const s = richReady({ arrears: 45 });
  const e = evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' });
  check('gate C2: wage arrears block any draw', e.maxLeg === 0 && e.block?.reason === 'arrears' && (e.block?.detailAr.includes('45') ?? false));
  const s2 = richReady({
    constructionIstisna: { ...createConstructionIstisna(), status: 'active', principal: 100, margin: 4, repayable: 104, deferredDue: 12 },
  });
  const e2 = evaluateIstisnaEligibility(s2, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' });
  check('gate C2: an overdue installment blocks new draws', e2.maxLeg === 0 && e2.block?.reason === 'overdue');
  const s3 = richReady({ constructionIstisna: { ...createConstructionIstisna(), status: 'frozen', principal: 100, margin: 4, repayable: 104 } });
  check('gate C2: a frozen contract blocks', evaluateIstisnaEligibility(s3, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' }).block?.reason === 'frozen');
  const s4 = richReady({ constructionIstisna: createConstructionIstisna() });
  check('gate: an unactivated facility blocks', evaluateIstisnaEligibility(s4, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' }).block?.reason === 'not_activated');
}
{
  const s = richReady();
  check('gate C4: luxury is refused (theater)', evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'theater' }).block?.reason === 'theme_ineligible');
  check('gate C4: amenity is refused (garden)', evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'garden' }).block?.reason === 'theme_ineligible');
  check('gate C4: land is never commissioned', evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: null }).block?.reason === 'land_ineligible');
  check('gate C4: subsistence passes (clinic)', evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'clinic' }).maxLeg === 50);
  check('gate C4: productive passes (grand_market)', evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'grand_market' }).maxLeg === 50);
}
{
  const s = richReady({ lastMonthStats: { ...createFreshGameState(1).lastMonthStats } });
  const e = evaluateIstisnaEligibility(s, { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' });
  check('gate C3: no recorded income -> no draw', e.maxLeg === 0 && e.block?.reason === 'no_income');
  // Income 300: installment ceiling floor(300/1.5)=200/mo -> 1,200
  // over the term -> leg-by-coverage floor(1200/1.04) = 1,153; the
  // bank formula capacity min(99,000, max(200, 2*300)) = 600 binds
  // last. A pledgeable gem mine (300 >= 25% of 1,153) keeps the
  // collateral condition out of the way so coverage is what binds.
  const gemCube = emptyOwnedCube(richReady());
  const s2base = richReady({ lastMonthStats: { ...createFreshGameState(1).lastMonthStats, foodRevenue: 300 } });
  const s2 = {
    ...s2base,
    cubes: s2base.cubes.map((c) => (c.id === gemCube.id ? { ...c, themeId: 'gem_mine' as const, builtAt: 1 } : c)),
  };
  const e2 = evaluateIstisnaEligibility(s2, { cost: 2000, ownFunds: 600, remaining: 1400, themeId: 'farm' });
  check('gate C3: coverage + bank formula bound the leg (600)', e2.maxLeg === 600, `leg=${e2.maxLeg} block=${e2.block?.reason}`);
  check('gate C3: the binding cap names coverage', e2.block?.reason === 'coverage');
}
{
  check('gate C5: tier caps graduate by settled contracts', istisnaTierCap(0) === 200 && istisnaTierCap(1) === 500 && istisnaTierCap(2) === 1200 && istisnaTierCap(3) === 3000 && istisnaTierCap(4) === Number.POSITIVE_INFINITY);
  const s = richReady({ constructionIstisna: readyIstisna({ settledContracts: 0 }) });
  const e = evaluateIstisnaEligibility(s, { cost: 1000, ownFunds: 600, remaining: 400, themeId: 'farm' });
  check('gate C5: a first facility is small (200)', e.maxLeg === 200 && e.block?.reason === 'tier_ceiling', `leg=${e.maxLeg}`);
}
{
  // Condition 6: crossing 500 of principal needs a pledge worth
  // >= 25% of the principal; without one the leg stops at 500.
  const s = richReady();
  const e = evaluateIstisnaEligibility(s, { cost: 2000, ownFunds: 600, remaining: 1400, themeId: 'farm' });
  check('gate C6: no pledge -> the leg stops at the 500 threshold', e.maxLeg === 500 && e.block?.reason === 'collateral', `leg=${e.maxLeg} block=${e.block?.reason}`);
  // With a pledgeable grand_market (260 >= 25% of 600) the draw proceeds and names the pledge.
  const cube = emptyOwnedCube(s);
  const withPledge = {
    ...s,
    cubes: s.cubes.map((c) => (c.id === cube.id ? { ...c, themeId: 'grand_market' as const, builtAt: 1 } : c)),
  };
  const e2 = evaluateIstisnaEligibility(withPledge, { cost: 1200, ownFunds: 600, remaining: 600, themeId: 'farm' });
  check('gate C6: an adequate pledge lets the draw through', e2.maxLeg === 600 && e2.pledgeCubeId === cube.id, `leg=${e2.maxLeg} pledge=${e2.pledgeCubeId}`);
  // Reducer level: the pledge is recorded on cube + contract.
  const plan = planConstructionFunding(withPledge, 1200, 'farm');
  const applied = applyConstructionFunding(withPledge, plan, 'build', 'بناء مزرعة');
  check(
    'gate C6: the draw records the pledge on both cube and contract',
    applied !== null &&
      applied.state.constructionIstisna.pledgedCubeId === cube.id &&
      applied.state.cubes[cube.id].collateralLoanId === ISTISNA_COLLATERAL_ID
  );
  check('gate C6: world gold conserved by the pledged draw', applied !== null && worldGold(applied.state) === worldGold(withPledge));
}
{
  // Condition 6 lifecycle: default at the freeze point sells the
  // pledge at market price — bank takes only its due, surplus to
  // the king, every leg a transfer.
  const host = base({ gold: 0 });
  const pledgeCube = emptyOwnedCube(host);
  const cubes = host.cubes.map((c) =>
    c.id === pledgeCube.id
      ? { ...c, themeId: 'grand_market' as const, builtAt: 1, collateralLoanId: ISTISNA_COLLATERAL_ID }
      : c
  );
  const price = getCubePurchasePrice(cubes, cubes[pledgeCube.id]) + THEMES.grand_market.cost;
  const r = processIstisnaMonth({
    constructionIstisna: {
      ...createConstructionIstisna(),
      status: 'active',
      principal: 600,
      margin: 24,
      repayable: 624,
      missedCount: 1,
      pledgedCubeId: pledgeCube.id,
    },
    peoplesBank: host.peoplesBank,
    gold: 0,
    bankTrust: host.bankTrust,
    totalMonths: 7,
    day: 210,
    cubes,
    inflationIndex: 100,
  });
  const bankShare = Math.min(price, 624);
  check('gate C6 sale: the pledge cube became the bank\u2019s', r.cubes[pledgeCube.id].owner === 'bank' && r.cubes[pledgeCube.id].collateralLoanId === null);
  check('gate C6 sale: the bank took only what it was owed', r.constructionIstisna.paidSoFar === bankShare, `paid=${r.constructionIstisna.paidSoFar} share=${bankShare}`);
  check('gate C6 sale: the surplus reached the treasury', r.gold === price - bankShare, `gold=${r.gold} surplus=${price - bankShare}`);
  check(
    'gate C6 sale: world gold conserved exactly',
    r.gold + r.peoplesBank.gold === host.gold + host.peoplesBank.gold,
    `${r.gold}+${r.peoplesBank.gold} vs ${host.gold}+${host.peoplesBank.gold}`
  );
  check('gate C6 sale: the pledge is consumed', r.constructionIstisna.pledgedCubeId === null && r.stats.collateralSold === price);
}
{
  // Settlement releases the pledge and grows the credit record.
  const host = base({ gold: 100000 });
  const pledgeCube = emptyOwnedCube(host);
  const s: GameState = {
    ...host,
    cubes: host.cubes.map((c) =>
      c.id === pledgeCube.id
        ? { ...c, themeId: 'grand_market' as const, builtAt: 1, collateralLoanId: ISTISNA_COLLATERAL_ID }
        : c
    ),
    constructionIstisna: {
      ...createConstructionIstisna(),
      status: 'active',
      principal: 600,
      margin: 24,
      repayable: 624,
      pledgedCubeId: pledgeCube.id,
    },
  };
  const after = gameReducer(s, { type: 'REPAY_ISTISNA_FULL' });
  check(
    'gate C5/C6: full settlement releases the pledge and grows the record',
    after.constructionIstisna.status === 'settled' &&
      after.constructionIstisna.settledContracts === 1 &&
      after.constructionIstisna.pledgedCubeId === null &&
      after.cubes[pledgeCube.id].collateralLoanId === null &&
      after.cubes[pledgeCube.id].owner === 'player'
  );
  // Installment settlement also counts (final month of the term).
  const r = processIstisnaMonth({
    constructionIstisna: { ...createConstructionIstisna(), status: 'active', principal: 100, margin: 4, repayable: 104, paidSoFar: 86, monthsElapsed: 5 },
    peoplesBank: host.peoplesBank,
    gold: 100000,
    bankTrust: host.bankTrust,
    totalMonths: 3,
    day: 90,
    cubes: host.cubes,
  });
  check('gate C5: paying the final installment settles and counts', r.constructionIstisna.status === 'settled' && r.constructionIstisna.settledContracts === 1, `status=${r.constructionIstisna.status} paid=${r.constructionIstisna.paidSoFar}`);
}
{
  // The build toast names the binding refusal with its number.
  const s = prepFunding(richReady({ arrears: 45, gold: 0, palaceOfPeople: { gold: PALACE_CONSTRUCTION_RESERVE, heldEstates: 0 } }));
  const cube = s.cubes[143];
  const after = gameReducer(s, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  check(
    'gate truth: a refused build names the arrears and their amount',
    after.cubes[cube.id].themeId !== 'house' && after.toasts.some((t) => t.message.includes('متأخرات أجور مجمعة 45')),
    `toasts=${JSON.stringify(after.toasts.map((t) => t.message))}`
  );
}

console.log(`\n==== CONSTRUCTION (BOARD QUEUE #2) RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
