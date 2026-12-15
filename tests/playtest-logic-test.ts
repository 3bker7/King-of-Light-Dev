// Noor Al-Shaab — playtest logic fixes (2026-12-09)
// Run: bun tests/playtest-logic-test.ts
//
// Pins the four playtest defects so they cannot recur silently:
//  1. Market sell form opens on submittable defaults, names every
//     refusal reason up front (developer block first), and explains
//     the reservation before publishing.
//  2. Worker numbers come from ONE source (workerCounts.ts) with
//     each quantity labelled for what it is; stale job records
//     count nowhere.
//  3. The advisor never contradicts the warehouse/staffing engine:
//     flour is not food, an unstaffed farm is not a food source,
//     and a «surplus» is only stock above a real reserve.
//  4. Level-locked cards name their condition; developer mode opens
//     them actually. PRO tier is untouched by any of this.
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../src/game/constants';
import {
  advisorFoodDaysLeft,
  foodSourceState,
  pickAdvisorSurplusResource,
} from '../src/game/advisor';
import { resolveLevelGate } from '../src/game/developerMode';
import { computeWorkerCounts, workersAtSlot } from '../src/game/workerCounts';
import {
  getDefaultListingForm,
  getListingPriceBounds,
  MARKET_RESERVATION_EXPLANATION_AR,
  validateListingForm,
} from '../src/net/worldMarket';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const read = (rel: string) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// ── 1. Market defaults + early refusal + reservation ────────────────
for (const resource of TRADED_RESOURCES) {
  const bounds = getListingPriceBounds(resource);
  for (const stock of [0, 1, 3, 10, 250]) {
    const d = getDefaultListingForm(resource, stock);
    const okQty = stock === 0 ? d.qty === 0 : d.qty >= 1 && d.qty <= stock;
    const okPrice = d.unitPriceSilver >= bounds.min && d.unitPriceSilver <= bounds.max;
    if (!okQty || !okPrice) {
      check(`market default ${resource} stock=${stock}`, false, JSON.stringify(d));
    }
  }
}
check('market: defaults valid for every resource/stock', true);
check(
  'market: small stock opens at stock, not fixed 10',
  getDefaultListingForm('wheat', 3).qty === 3
);
check(
  'market: zero stock opens at honest 0',
  getDefaultListingForm('wheat', 0).qty === 0
);

const baseForm = {
  isOnline: true,
  busy: false,
  developerMarketBlocked: false,
  activeListings: 0,
  resource: 'wheat' as const,
  qty: 3,
  unitPriceSilver: BASE_BUY_PRICES.wheat,
  stock: 3,
};
check('market: valid form has no refusal reasons', validateListingForm(baseForm).length === 0);
const devReasons = validateListingForm({ ...baseForm, developerMarketBlocked: true });
check(
  'market: developer refused EARLY with named reason',
  devReasons.length === 1 && devReasons[0].includes('حساب المطوّر'),
  JSON.stringify(devReasons)
);
check(
  'market: qty above stock named',
  validateListingForm({ ...baseForm, qty: 99 }).some((r) => r.includes('الكمية'))
);
check(
  'market: zero stock named',
  validateListingForm({ ...baseForm, qty: 0, stock: 0 }).some((r) =>
    r.includes('لا مخزون')
  )
);
check(
  'market: price out of bounds named',
  validateListingForm({ ...baseForm, unitPriceSilver: 99999 }).some((r) =>
    r.includes('سعر الوحدة')
  )
);
check(
  'market: reservation explains hold, no auto-sale, return',
  MARKET_RESERVATION_EXPLANATION_AR.includes('تُحجز') &&
    MARKET_RESERVATION_EXPLANATION_AR.includes('لا بيع تلقائي') &&
    MARKET_RESERVATION_EXPLANATION_AR.includes('عادت')
);
{
  const overlay = read('src/components/MarketOverlay.tsx');
  check(
    'market wiring: overlay uses defaults/validation/reservation/dev-block',
    overlay.includes('getDefaultListingForm') &&
      overlay.includes('validateListingForm') &&
      overlay.includes('MARKET_RESERVATION_EXPLANATION_AR') &&
      overlay.includes('developerMarketBlocked')
  );
}

// ── 2. Worker counts: one source, stale records excluded ────────────
const cube = (id: number, themeId: string | null): any => ({
  id,
  row: 0,
  col: id,
  owner: 'player',
  themeId,
  secondThemeId: null,
  builtAt: 0,
  secondBuiltAt: null,
  progress: 0,
  secondProgress: 0,
  shortage: null,
  secondShortage: null,
  isRocky: false,
  isVillage: false,
  villageName: null,
  villageLoyaltyDays: 0,
});
const citizen = (id: number, jobCubeId: number | null, jobThemeId: string | null): any => ({
  id,
  name: `c${id}`,
  jobCubeId,
  jobSlot: 0,
  jobThemeId,
  cvFiled: true,
  employerId: null,
});
{
  const cubes = [cube(1, 'farm'), cube(2, 'house')];
  const citizens = [
    citizen(1, 1, 'farm'), // seated, live
    citizen(2, 1, 'sea'), // stale: theme no longer on that cube
    citizen(3, 99, 'farm'), // stale: cube demolished
    citizen(1, 1, 'farm'), // duplicate record of citizen 1
    citizen(4, null, null), // no job
  ];
  const counts = computeWorkerCounts(cubes, citizens, 10);
  check('workers: needed = farm seats (2)', counts.needed === 2, `got ${counts.needed}`);
  check('workers: registered counts only live seated (1)', counts.registered === 1, `got ${counts.registered}`);
  check('workers: stale records named, not counted (2)', counts.staleRecords === 2, `got ${counts.staleRecords}`);
  check('workers: vacant = needed - registered (1)', counts.vacant === 1);
  check(
    'workers: byTheme agrees with registered',
    counts.byTheme.length === 1 && counts.byTheme[0][0] === 'farm' && counts.byTheme[0][1] === 1
  );
  check(
    'workers: slot roster agrees with registered',
    workersAtSlot(counts, 1, 0).length === 1
  );
  const palace = read('src/components/PalaceOfficesOverlay.tsx');
  const inspector = read('src/components/Inspector.tsx');
  check(
    'workers wiring: palace + inspector read the one source',
    palace.includes('computeWorkerCounts') && inspector.includes('computeWorkerCounts')
  );
  check(
    'workers wiring: palace no longer counts bare jobThemeId',
    !palace.includes('counts.set(c.jobThemeId')
  );
}

// ── 3. Advisor truth ─────────────────────────────────────────────────
check(
  'advisor: flour is not food (100 flour, 0 bread, pop 10 -> 0 days)',
  advisorFoodDaysLeft({ flour: 100 } as any, 10) === 0
);
check(
  'advisor: real food days (bread 30, pop 10 -> 3 days)',
  advisorFoodDaysLeft({ bread: 30, flour: 100 } as any, 10) === 3
);
{
  const farm = [cube(1, 'farm')];
  const staffed = foodSourceState(farm, 10, []);
  check('advisor: staffed farm is a working source', staffed.exists && staffed.working);
  const unstaffed = foodSourceState(farm, 1, []);
  check(
    'advisor: unstaffed farm exists but does NOT produce',
    unstaffed.exists && !unstaffed.working && unstaffed.idleCubeId === 1
  );
  const none = foodSourceState([cube(2, 'house')], 10, []);
  check('advisor: no food building -> no source', !none.exists && !none.working);
}
{
  const prices: any = { ...BASE_BUY_PRICES };
  check(
    'advisor: 20 bread feeding 30 people is NOT a surplus',
    pickAdvisorSurplusResource({ bread: 20 } as any, prices, 30) === null
  );
  const surplus = pickAdvisorSurplusResource({ bread: 300 } as any, prices, 10);
  check(
    'advisor: surplus is only above the week reserve (300-70=230)',
    surplus !== null && surplus.surplusQty === 230 && surplus.reserve === 70,
    JSON.stringify(surplus)
  );
  check(
    'advisor: below-base price is never advised for sale',
    pickAdvisorSurplusResource(
      { wood: 500 } as any,
      { ...prices, wood: 1 },
      10
    ) === null
  );
}

// ── 4. Locked cards + developer opening, PRO untouched ──────────────
{
  const locked = resolveLevelGate(2, 1, false);
  check(
    'gate: locked card names its condition',
    !locked.open && locked.reasonAr.includes('المستوى 2')
  );
  const devOpen = resolveLevelGate(2, 1, true);
  check(
    'gate: developer actually opens the level gate',
    devOpen.open && devOpen.openedByDeveloper
  );
  const playerOpen = resolveLevelGate(2, 2, false);
  check('gate: level reached opens normally', playerOpen.open && !playerOpen.openedByDeveloper);

  const bourse = read('src/components/BoursePanel.tsx');
  const dock = read('src/components/BuildDock.tsx');
  const material = read('src/components/MaterialRequirementsCard.tsx');
  check(
    'gate wiring: bourse panel resolves the same gate (dev opens it)',
    bourse.includes('resolveLevelGate(2, state.level, isDeveloper)')
  );
  check(
    'gate wiring: locked buildings stay visible with lock + unlock level (V3.252)',
    dock.includes('lockedAtLevel') && dock.includes('resolveLevelGate') &&
      !dock.includes('openUnlockedThemes')
  );
  check(
    'gate wiring: material card opens for developer',
    material.includes('level < 2 && !isDeveloper')
  );
  check(
    'gate: PRO untouched (no PRO logic in gate surfaces)',
    !bourse.includes('isProTier') &&
      !dock.includes('isProTier') &&
      !material.includes('isProTier')
  );
}

console.log(`\n==== PLAYTEST-LOGIC RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail === 0 ? 0 : 1);
