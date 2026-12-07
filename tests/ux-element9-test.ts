/**
 * Chain Step 3, element 9 (UX/UI) suite: the surfaces the chain's
 * engines were missing —
 *  A. the share-trading panel: wired to the real reducer actions, the
 *     B9 card exists, the palace overlay carries the tab;
 *  B. the pasture herd picker: PLACE_THEME with the cattle choice
 *     stamps the cube (the 3D herd follows), the BuildDock shows the
 *     toggle only for pasture;
 *  C. the tool service speaks in the advisor briefing: unmet repairs /
 *     consumables become measured advice lines with deep actions, and
 *     the processor records the service's truth in lastMonthStats.
 *
 * Run: bun tests/ux-element9-test.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..', 'repo');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

let passed = 0;
let failed = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const { createFreshGameState, gameReducer } = await import('../repo/src/game/gameState');
const { runInheritancePass } = await import('../repo/src/game/inheritance');
const { sumCitizenWealth } = await import('../repo/src/game/citizens');
type CitizenT = import('../repo/src/game/types').Citizen;
type CubeT = import('../repo/src/game/types').Cube;
const { CHAIN_INTRO_CARDS } = await import('../repo/src/game/chains');
const { advisorBriefing } = await import('../repo/src/game/advisor');
const { runMonthlyProcessor } = await import('../repo/src/game/monthlyProcessor');
const { createEmptyWarehouse } = await import('../repo/src/game/constants');

check('anchor: fresh satisfaction EXACTLY 85', createFreshGameState().satisfaction === 85);

// ---------------------------------------------------------------- A
{
  const panel = read('src/components/SharesPanel.tsx');
  const overlay = read('src/components/PalaceOfficesOverlay.tsx');
  const app = read('src/App.tsx');
  check('A: the panel renders records, offers and the shuf\'a window state',
    panel.includes('سجل الأنصبة') && panel.includes('نافذة الشفعة') && panel.includes('بيت المال'));
  check('A: the palace overlay carries the shares tab + panel',
    overlay.includes("'shares'") && overlay.includes('<SharesPanel'));
  check('A: App wires all three share actions to the reducer',
    app.includes("type: 'CREATE_SHARE_OFFER'") &&
      app.includes("type: 'ACCEPT_SHARE_OFFER'") &&
      app.includes("type: 'CANCEL_SHARE_OFFER'"));
  check('A: the B9 share_trading intro card exists with the shuf\'a rule',
    CHAIN_INTRO_CARDS.some((c) => c.id === 'share_trading' && c.helpAr.includes('الشفعة')));

  // A real trade through the exact actions the panel dispatches:
  // a father dies leaving a house + two adult sons (the inheritance
  // suite's fixture pattern); the pass vests the house in an
  // AssetShareRecord, then one son offers his share and the other
  // accepts inside the shuf'a window.
  const fresh = createFreshGameState(21);
  const template = fresh.citizens[0];
  const TM = 400;
  const mkCitizen = (over: Partial<CitizenT>): CitizenT => ({
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 1,
    wealth: 0,
    wageSilver: 0,
    memories: [],
    wardrobe: { outfits: [], current: -1 },
    ...over,
  });
  const houseCube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId)!;
  const sonA = mkCitizen({ id: 901, name: 'الابن الأول', gender: 'm', birthMonth: TM - 300, wealth: 500, parentIds: [900, 999], homeCubeId: houseCube.id, householdId: 7 });
  const sonB = mkCitizen({ id: 902, name: 'الابن الثاني', gender: 'm', birthMonth: TM - 280, wealth: 500, parentIds: [900, 999], homeCubeId: houseCube.id, householdId: 7 });
  const slice = {
    citizens: [sonA, sonB],
    cubes: [{ ...houseCube, themeId: 'house' as const }],
    privateAds: [],
    gold: 0,
    citizenWealth: sumCitizenWealth([sonA, sonB]),
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    peoplesBank: { gold: 0, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    ledger: [],
    day: 1,
    eternalRecord: [],
    estates: [],
    cemetery: { graves: [] },
    inheritanceTrusts: {},
    inheritanceTrustsSilver: {},
    assetShares: [],
    shareOffers: [],
  };
  const deathRecord = {
    citizenId: 900,
    name: 'الأب المتوفى',
    spouseId: null,
    homeCubeId: houseCube.id,
    estateAmount: 0,
    estateOutfits: [],
  };
  const res = runInheritancePass(slice as never, [deathRecord as never], TM, () => 0.5) as unknown as {
    state: typeof slice;
  };
  const st = {
    ...fresh,
    totalMonths: TM,
    citizens: res.state.citizens,
    cubes: fresh.cubes.map((c) => (c.id === houseCube.id ? { ...c, themeId: 'house' as const } : c)),
    assetShares: res.state.assetShares,
    shareOffers: res.state.shareOffers,
  };
  const record = (st.assetShares ?? [])[0];
  check('A: the estate produced a shared record for the panel to show', !!record, JSON.stringify(st.assetShares));
  if (record) {
    const seller = record.shares[0];
    const buyer = record.shares.find((x) => x.citizenId !== seller.citizenId);
    check('A: two sons co-own the house', record.shares.length === 2 && !!buyer, JSON.stringify(record.shares));
    if (buyer) {
      const offered = gameReducer(st as never, {
        type: 'CREATE_SHARE_OFFER',
        sellerId: seller.citizenId,
        cubeId: record.cubeId,
        num: seller.num,
        den: seller.den,
        priceSilver: 100,
      } as never) as unknown as typeof st;
      const offer = (offered.shareOffers ?? [])[0];
      check('A: CREATE_SHARE_OFFER (the panel\'s action) records the offer', !!offer, JSON.stringify(offered.shareOffers));
      if (offer) {
        const before = (id: number) => {
          const c = offered.citizens.find((x) => x.id === id)!;
          return c.wealth * 100 + (c.wageSilver ?? 0);
        };
        const sellerBefore = before(seller.citizenId);
        const buyerBefore = before(buyer.citizenId);
        const accepted = gameReducer(offered as never, {
          type: 'ACCEPT_SHARE_OFFER',
          offerId: offer.id,
          buyerId: buyer.citizenId,
        } as never) as unknown as typeof st;
        const after = (id: number) => {
          const c = accepted.citizens.find((x) => x.id === id)!;
          return c.wealth * 100 + (c.wageSilver ?? 0);
        };
        check('A: acceptance moves exactly the declared 100 silver, spot',
          after(seller.citizenId) - sellerBefore === 100 && buyerBefore - after(buyer.citizenId) === 100,
          `${sellerBefore}->${after(seller.citizenId)} ${buyerBefore}->${after(buyer.citizenId)}`);
        check('A: the record collapses to the buyer\'s sole ownership',
          (accepted.assetShares ?? []).length === 0,
          JSON.stringify(accepted.assetShares));
      }
    }
  }
}

// ---------------------------------------------------------------- B
{
  const dock = read('src/components/BuildDock.tsx');
  const app = read('src/App.tsx');
  check('B: the dock shows the herd toggle only while pasture is armed',
    dock.includes("activeBuildTheme === 'pasture'") && dock.includes('أغنام (لحم ضأن)') && dock.includes('أبقار (لحم بقر)'));
  check('B: App passes the choice into PLACE_THEME',
    app.includes('pastureAnimal: pastureAnimalChoice') && app.includes('onSetPastureAnimal={setPastureAnimalChoice}'));
  let s = createFreshGameState();
  s = {
    ...s,
    level: 2 as const,
    warehouse: { ...s.warehouse, wood: 20, stone: 20 },
    // Farm-spacing gate-fix (2026-12-07): a first pasture on genesis
    // land traps the farm+sea pair; this case tests the herd
    // picker in a progressed kingdom, so the pair objectives are
    // complete here (citizen-life precedent).
    objectives: s.objectives.map((o) =>
      o.id === 'build_farm' || o.id === 'build_sea'
        ? { ...o, completed: true }
        : o
    ),
  };
  const { canPlaceThemeOnCube } = await import('../repo/src/game/production');
  const target = s.cubes.find(
    (c) => c.owner === 'player' && canPlaceThemeOnCube(c, 'pasture', 2).valid
  )!;
  const placed = gameReducer(s as never, {
    type: 'PLACE_THEME',
    cubeId: target.id,
    themeId: 'pasture',
    pastureAnimal: 'cattle',
  } as never) as unknown as typeof s;
  const cube = placed.cubes.find((c) => c.id === target.id)!;
  check('B: a cattle pasture placed from the picker carries cattle',
    cube.themeId === 'pasture' && cube.pastureAnimal === 'cattle',
    JSON.stringify({ t: cube.themeId, a: cube.pastureAnimal }));
}

// ---------------------------------------------------------------- C
{
  const s = createFreshGameState();
  const withStats = {
    ...s,
    lastMonthStats: {
      ...s.lastMonthStats,
      toolRepairsUnmet: 7,
      toolConsumablesUnmet: 3,
    },
  };
  const briefing = advisorBriefing(withStats as never);
  const texts = briefing.lines.map((l) => l.textAr).join('\n');
  check('C: unmet repairs become a measured advisor line with the blacksmith deep action',
    texts.includes('7 صيانة عدّة لم تُنجز') &&
      briefing.lines.some((l) => l.textAr.includes('صيانة عدّة') && (l.action as { themeId?: string } | undefined)?.themeId === 'blacksmith'),
    texts.slice(0, 200));
  check('C: unmet consumables become a measured advisor line',
    texts.includes('3 عدّة مستهلكة لم تجد مخزون أدوات'), texts.slice(0, 200));
  const quiet = advisorBriefing(s as never);
  check('C: a quiet month (no unmet service) adds no tool lines',
    !quiet.lines.some((l) => l.textAr.includes('صيانة عدّة')));

  // The processor records the service truth into lastMonthStats
  // (full input shape copied from the food-channel suite's helper).
  const mp = runMonthlyProcessor({
    cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
    inflationIndex: s.inflationIndex, population: s.population,
    gold: s.gold, arrears: s.arrears, citizenWealth: s.citizenWealth,
    citizens: s.citizens, nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes, policeRecords: s.policeRecords,
    monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests,
    privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth,
    palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust,
    bankLoans: s.bankLoans, peoplesBank: s.peoplesBank,
    dailyBought: s.dailyBought, dailySold: s.dailySold,
    lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth,
    taxPolicy: s.taxPolicy, decrees: s.decrees, advisorBriefing: s.advisorBriefing,
    provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents,
    hungerFlag: s.hungerFlag, isOffline: false,
    eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
    estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts,
    inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares,
    shareOffers: s.shareOffers, decisionLog: s.decisionLog,
    cultureVector: s.cultureVector, cultureLedger: s.cultureLedger,
    mizanSnapshots: s.mizanSnapshots,
    health: s.health,
    chains: s.chains, populationLedger: s.populationLedger,
    salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold,
    satisfaction: s.satisfaction,
    lastMonthStats: s.lastMonthStats,
    priceHistory: s.priceHistory, stockHistory: s.stockHistory,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
  } as never) as unknown as { lastMonthStats: Record<string, number> };
  check('C: the processor writes the tool-service lines into lastMonthStats',
    typeof mp.lastMonthStats.toolRepairsUnmet === 'number' &&
      typeof mp.lastMonthStats.toolRepairCollected === 'number',
    JSON.stringify(mp.lastMonthStats).slice(0, 200));
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failures.length) console.log(`FAILURES: ${failures.join(' | ')}`);
process.exit(failed > 0 ? 1 : 0);
