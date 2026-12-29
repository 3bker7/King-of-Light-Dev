// Causes UI (واجهة الأسباب) — gate suite (sandbox/causes-ui).
// Run from the sandbox root: bun sandbox-tests/causes-ui-test.ts
//
// Proves the Chain-4 follow-up #2 contract (defects ع-3, ع-4, ع-8):
//  A/B. The food-shortage causes the engine computes are RECORDED with
//       their roots (index-aligned), transport causes rootless.
//  C.   The advisor renders every recorded cause VERBATIM, each with
//       the deep-link action of its own computed root (B8) — and
//       degrades honestly on pre-causes-UI records.
//  D.   A rejection reason chosen in the picker round-trips through
//       the real reducer into citizen state (and through save/load);
//       no reason chosen -> the engine default, never reason-less.
//  E.   The unemployment detector's raw theme ids are translated to
//       the player's theme names at the display layer.
//  F.   Source scans pin the UI wiring (picker, readback, panel).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { makeSlotKey } from '../src/game/production';
import { explainFoodShortage, listFoodPointsOfSale } from '../src/game/foodChannel';
import { runCitizenSpending, type CitizenSpendingResult } from '../src/game/spending';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { LAND_REJECTION_REASONS } from '../src/game/citizens';
import { runMizanDetectors } from '../src/game/mizanDetectors';
import { STRINGS, translateQuotedThemeIds } from '../src/game/strings';
import { serializeGameState } from '../src/game/save';
import type { Citizen, Cube, GameState, LandRequest, MizanMonthSnapshot, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const TM = 24;
const PRICES = createInitialPrices();
const BALANCED = {
  generosity: 'balanced', sociability: 'balanced', ambition: 'balanced',
  honesty: 'balanced', piety: 'balanced',
} as const;

let nextTestId = 7000;
function mkCitizen(state: GameState, over: Partial<Citizen>): Citizen {
  const template = state.citizens[0];
  return {
    ...template,
    id: nextTestId++,
    spouseId: null, parentIds: null, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null, homeCubeId: null,
    householdId: 9000 + nextTestId, wealth: 0, memories: [],
    opinionOfKing: 0, mood: undefined, preferredVenueCubeId: null,
    cvFiled: false, cvFiledMonth: null, housingRequestMonth: null,
    marriedMonth: null, birthMonth: TM - 30, traits: { ...BALANCED },
    ...over,
  } as Citizen;
}

function placeBuildings(state: GameState, themes: ThemeId[]): Map<ThemeId, Cube> {
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  const out = new Map<ThemeId, Cube>();
  themes.forEach((t, i) => {
    const cube = empty[i];
    cube.themeId = t;
    cube.builtAt = 1;
    out.set(t, cube);
  });
  return out;
}

function spend(state: GameState, citizens: Citizen[], staffed: Set<string>): CitizenSpendingResult {
  return runCitizenSpending({
    cubes: state.cubes,
    warehouse: state.warehouse,
    gold: state.gold,
    population: citizens.length,
    inflationIndex: 100,
    prices: PRICES,
    citizens,
    totalMonths: TM,
    lastSpentMonth: TM - 1,
    palaceOfPeople: state.palaceOfPeople,
    staffedSlots: staffed,
    chains: state.chains,
  });
}

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState();
  check('anchor: fresh satisfaction is exactly 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
}

// ---------- A. explainFoodShortage: the computed root, per configuration ----------
{
  const s = createFreshGameState();
  const noFarmCubes = s.cubes.map((c) =>
    c.themeId === 'farm' || c.secondThemeId === 'farm'
      ? { ...c, themeId: c.themeId === 'farm' ? null : c.themeId, secondThemeId: c.secondThemeId === 'farm' ? null : c.secondThemeId }
      : c
  );
  const emptyWarehouse = { ...s.warehouse, crops: 0, fish: 0, fruit: 0, lamb: 0, beef: 0, bread: 0, wheat: 0 };
  const missing = explainFoodShortage({
    good: 'crops', cubes: noFarmCubes, warehouse: emptyWarehouse,
    chains: s.chains, posList: [],
  });
  check('A: missing producer -> root is the producer theme (farm)', missing.rootThemeId === 'farm', String(missing.rootThemeId));
  check('A: missing-producer sentence names the farm', missing.sentenceAr.includes('المزرعة'), missing.sentenceAr);

  const stockedWarehouse = { ...emptyWarehouse, crops: 40 };
  const transport = explainFoodShortage({
    good: 'crops', cubes: noFarmCubes, warehouse: stockedWarehouse,
    chains: s.chains, posList: [],
  });
  check('A: warehouse stocked, shelf empty -> transport cause, root null', transport.rootThemeId === null && transport.sentenceAr.includes('نقل'), transport.sentenceAr);
}

// ---------- B. Spending records sentences AND roots, index-aligned ----------
let transportStats: CitizenSpendingResult['lastMonthStats'] | null = null;
let producerStats: CitizenSpendingResult['lastMonthStats'] | null = null;
{
  // Transport: private shop stands staffed, warehouse holds crops,
  // shelf empty, and the owner cannot pay the wholesale restock —
  // a crown shelf would restock from the warehouse by current law.
  let s = createFreshGameState();
  const shop = placeBuildings(s, ['shop']).get('shop')!;
  s = { ...s, gold: 1000, warehouse: { ...s.warehouse, crops: 40, fish: 0, fruit: 0, lamb: 0, beef: 0, bread: 0, wheat: 0 } };
  const solo = mkCitizen(s, { wealth: 0, householdId: 8181 });
  shop.privateOwnerId = solo.id;
  const res = spend(s, [solo], new Set([makeSlotKey(shop.id, 0)]));
  transportStats = res.lastMonthStats;
  const causes = res.lastMonthStats.foodShortageCauses ?? [];
  const roots = res.lastMonthStats.foodShortageCauseRoots ?? [];
  check('B: transport run is unmet with a recorded cause', res.lastMonthStats.unmetFood === 1 && causes.length >= 1, JSON.stringify(causes));
  check('B: roots array is index-aligned with causes', roots.length === causes.length, `causes=${causes.length} roots=${roots.length}`);
  const tIdx = causes.findIndex((c) => c.includes('نقل'));
  check('B: the transport cause records root null', tIdx >= 0 && roots[tIdx] === null, JSON.stringify(roots));
}
{
  // Producer missing: shop stands staffed, warehouse AND treasury empty.
  let s = createFreshGameState();
  placeBuildings(s, ['shop']);
  s = { ...s, gold: 0, warehouse: { ...s.warehouse, crops: 0, fish: 0, fruit: 0, lamb: 0, beef: 0, bread: 0, wheat: 0 } };
  const solo = mkCitizen(s, { wealth: 100, householdId: 8182 });
  const staffed = new Set(s.cubes.filter((c) => c.themeId === 'shop').map((c) => makeSlotKey(c.id, 0)));
  const res = spend(s, [solo], staffed);
  producerStats = res.lastMonthStats;
  const causes = res.lastMonthStats.foodShortageCauses ?? [];
  const roots = res.lastMonthStats.foodShortageCauseRoots ?? [];
  check('B: bare kingdom run is unmet with a recorded cause', res.lastMonthStats.unmetFood >= 1 && causes.length >= 1, JSON.stringify(causes));
  check('B: roots aligned in the bare kingdom too', roots.length === causes.length, `causes=${causes.length} roots=${roots.length}`);
  check('B: the producer cause records the farm root', roots.some((r) => r === 'farm'), JSON.stringify(roots));
}

// ---------- C. Advisor: recorded causes rendered verbatim, actions from roots ----------
function briefingWith(stats: Record<string, unknown>) {
  const s = createFreshGameState();
  return computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0, ...stats } as never,
    citizens: [], totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: PRICES, gold: 0, citizenWealth: 0, population: 10, satisfaction: 85,
  });
}
{
  const causes = producerStats?.foodShortageCauses ?? [];
  const roots = producerStats?.foodShortageCauseRoots ?? [];
  const b = briefingWith({ unmetFood: producerStats?.unmetFood ?? 1, foodShortageCauses: causes, foodShortageCauseRoots: roots });
  const head = b.lines.find((l) => l.textAr.includes('غذاءً كافياً'));
  check('C: headcount line present', Boolean(head), JSON.stringify(b.lines.map((l) => l.textAr)));
  for (let i = 0; i < causes.length; i++) {
    const line = b.lines.find((l) => l.textAr === causes[i]);
    check(`C: cause ${i} rendered VERBATIM from the record`, Boolean(line), causes[i]);
    if (line) {
      const expected = roots[i]
        ? { type: 'arm_theme', themeId: roots[i] }
        : { type: 'none' };
      check(`C: cause ${i} action is its own computed root`, JSON.stringify(line.action) === JSON.stringify(expected), JSON.stringify(line.action));
    }
  }
  check('C: headcount carries no generic action when causes render', head?.action.type === 'none', JSON.stringify(head?.action));
}
{
  const causes = transportStats?.foodShortageCauses ?? [];
  const roots = transportStats?.foodShortageCauseRoots ?? [];
  const b = briefingWith({ unmetFood: 1, foodShortageCauses: causes, foodShortageCauseRoots: roots });
  const line = b.lines.find((l) => causes.includes(l.textAr));
  check('C: transport cause renders with NO button (no lying generic link)', Boolean(line) && line!.action.type === 'none', JSON.stringify(line));
}
{
  // Legacy record (pre-causes-UI save): no causes at all.
  const b = briefingWith({ unmetFood: 3 });
  const head = b.lines.find((l) => l.textAr.includes('لم يجدوا غذاءً كافياً'));
  check('C: legacy record keeps the headcount + farm deep link, adds nothing', Boolean(head) && head!.action.type === 'arm_theme' && (head!.action as { themeId?: string }).themeId === 'farm', JSON.stringify(head));
  // Causes recorded but roots absent (partial old record): text renders, no actions invented.
  const b2 = briefingWith({ unmetFood: 1, foodShortageCauses: ['سبب مسجل بلا جذر'] });
  const line = b2.lines.find((l) => l.textAr === 'سبب مسجل بلا جذر');
  check('C: rootless record renders verbatim with no invented action', Boolean(line) && line!.action.type === 'none', JSON.stringify(line));
}

// ---------- D. Rejection reasons round-trip through the real reducer ----------
{
  for (const reason of LAND_REJECTION_REASONS) {
    const s = createFreshGameState();
    const applicant = mkCitizen(s, { wealth: 5000 });
    const req: LandRequest = {
      id: `rq-${reason.id}`, citizenId: applicant.id, cubeId: 0, price: 100,
      month: TM, businessThemeId: 'bakery', signal: 'food',
      source: 'food_shortage' as never, reasonAr: 'طلب اختبار',
      selfContribution: 500, totalCost: 1000, crewNeeded: 2,
    };
    const withReq: GameState = { ...s, citizens: [...s.citizens, applicant], landRequests: [req] };
    const next = gameReducer(withReq, {
      type: 'RESOLVE_LAND_REQUEST', requestId: req.id, approve: false, rejectReason: reason.id,
    } as never);
    const cit = next.citizens.find((c) => c.id === applicant.id)!;
    check(`D: chosen reason '${reason.id}' round-trips into citizen state`,
      cit.deniedLandReason === reason.id && cit.deniedLandTheme === 'bakery' && cit.deniedLandMonth === s.totalMonths,
      JSON.stringify({ r: cit.deniedLandReason, t: cit.deniedLandTheme, m: cit.deniedLandMonth }));
    check(`D: '${reason.id}' rejection consumes the request + records the memory`,
      !next.landRequests.some((r) => r.id === req.id) && cit.memories.some((m) => m.kind === 'land_denied'));
    if (reason.id === 'land_reserved') {
      const restored = hydrateGameState(serializeGameState(next, 1_700_000_000_000));
      const rc = restored.citizens.find((c) => c.id === applicant.id)!;
      check('D: recorded reason survives save/load', rc.deniedLandReason === 'land_reserved', String(rc.deniedLandReason));
    }
  }
  // No reason passed (the old card's behaviour): default, never reason-less.
  const s = createFreshGameState();
  const applicant = mkCitizen(s, { wealth: 5000 });
  const req: LandRequest = {
    id: 'rq-none', citizenId: applicant.id, cubeId: 0, price: 100, month: TM,
    businessThemeId: 'farm', signal: 'food', source: 'food_shortage' as never,
    reasonAr: 'طلب اختبار', selfContribution: 500, totalCost: 1000, crewNeeded: 2,
  };
  const next = gameReducer({ ...s, citizens: [...s.citizens, applicant], landRequests: [req] }, {
    type: 'RESOLVE_LAND_REQUEST', requestId: req.id, approve: false,
  } as never);
  const cit = next.citizens.find((c) => c.id === applicant.id)!;
  check('D: no reason chosen -> engine default not_needed (never reason-less)', cit.deniedLandReason === 'not_needed', String(cit.deniedLandReason));
}

// ---------- E. Detector theme ids -> player language at the display layer ----------
{
  const snap = (month: number): MizanMonthSnapshot => ({
    totalMonths: month, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
    silverRatioPct: null, arrearsSilver: 0, entities: [],
    waitingByTheme: { bakery: 6 }, vacantThemes: ['farm'],
  });
  const reports = runMizanDetectors([snap(3), snap(4)]);
  const unemp = reports.find((r) => r.id === 'profession_unemployment')!;
  check('E: detector fires on the crafted queue', unemp.active, JSON.stringify(unemp));
  check('E: raw detector text speaks theme ids (the defect)', unemp.detailAr.includes('«bakery»') && unemp.detailAr.includes('«farm»'), unemp.detailAr);
  const shown = translateQuotedThemeIds(unemp.detailAr);
  check('E: displayed text names the bakery in Arabic', shown.includes(`«${STRINGS.themes.bakery.name}»`), shown);
  check('E: displayed text names the farm in Arabic', shown.includes(`«${STRINGS.themes.farm.name}»`), shown);
  check('E: no raw theme id survives translation', !shown.includes('«bakery»') && !shown.includes('«farm»'), shown);
  check('E: unknown ids pass through untouched', translateQuotedThemeIds('طابور «zzz» طويل') === 'طابور «zzz» طويل');
  check('E: unquoted ids are not rewritten', translateQuotedThemeIds('bakery بلا أقواس') === 'bakery بلا أقواس');
}

// ---------- F. Source scans: the UI wiring is really there ----------
{
  const inspector = readFileSync(join(process.cwd(), 'src/components/Inspector.tsx'), 'utf8');
  check('F: Inspector renders the reason picker from LAND_REJECTION_REASONS',
    inspector.includes('LAND_REJECTION_REASONS.map') && inspector.includes('reason.labelAr'));
  check('F: Inspector passes the CHOSEN reason id through the existing prop',
    inspector.includes('reason.id') && /onResolveLandRequest\([\s\S]{0,140}?false,[\s\S]{0,140}?reason\.id/.test(inspector));
  check('F: the plain reject button now opens the picker instead of resolving',
    inspector.includes('setRejectReasonFor(req.id)'));
  const card = readFileSync(join(process.cwd(), 'src/components/CitizenCard.tsx'), 'utf8');
  check('F: CitizenCard reads the recorded reason back to the king',
    card.includes('deniedLandReason') && card.includes('السبب المسجل') && card.includes('LAND_REJECTION_REASONS'));
  const panel = readFileSync(join(process.cwd(), 'src/components/BoursePanel.tsx'), 'utf8');
  check('F: BoursePanel translates detector text at render',
    panel.includes('translateQuotedThemeIds(d.detailAr)'));
  const advisor = readFileSync(join(process.cwd(), 'src/game/advisor.ts'), 'utf8');
  check('F: advisor reads the recorded causes + roots',
    advisor.includes('foodShortageCauses') && advisor.includes('foodShortageCauseRoots'));
}

console.log(`\n==== CAUSES-UI RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
