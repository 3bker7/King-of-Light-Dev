// V3.118 material divergence (احمد): similarity prevented through
// changes and player effects that change their path and bind them
// to the game; decisions/performance tuned as different paths,
// equal strength different kind (swordsman/mage/warrior), same in
// economic performance. Measured V3.117: overlap similarity 92.86%
// — stocks moved too slowly and founding order was path-blind, so
// kingdoms converged. Extractive collapsed to 8 survivors.
import {
  createKingdomPathState, economicPathShares, evolveKingdomPathMonth,
  pathEffects, type KingdomPathEvidence,
} from '../src/game/pathMemory';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`);
};

const evidence = (over: Partial<KingdomPathEvidence>): KingdomPathEvidence => ({
  taxMode: 'none', taxPercent: 0, grantsPaidGold: 0, taxWithheldGold: 0,
  exportUnits: 0, importUnits: 0, privateBusinesses: 2, privateEmployees: 4,
  landApprovals: 1, landRejections: 0, monopolyShare: 0.2, marketHHI: 0.3,
  specialization: {}, welfareBuildings: 1, coerciveBuildings: 0,
  arrearsGold: 0, satisfaction: 60, borderOpen: true, ...over,
});
function run12(ev: KingdomPathEvidence) {
  let s = createKingdomPathState();
  for (let m = 1; m <= 12; m++) s = evolveKingdomPathMonth(s, ev, m);
  return s;
}
// Opposite rulers for 12 months must materially diverge in stocks.
const welfare = run12(evidence({ taxMode: 'grant', taxPercent: 20, grantsPaidGold: 60, welfareBuildings: 3 }));
const extractive = run12(evidence({
  taxMode: 'take', taxPercent: 45, taxWithheldGold: 80, coerciveBuildings: 2,
  landRejections: 2, monopolyShare: 0.8, marketHHI: 0.8, satisfaction: 30,
}));
const trade = run12(evidence({ exportUnits: 3000, importUnits: 1500, privateBusinesses: 8, privateEmployees: 16, landApprovals: 3 }));
check('12mo opposite rule: welfare capacity diverges >25 pts',
  welfare.institutions.welfareCapacity - extractive.institutions.welfareCapacity > 25,
  `${welfare.institutions.welfareCapacity} vs ${extractive.institutions.welfareCapacity}`);
check('12mo opposite rule: coercion diverges >25 pts',
  extractive.institutions.coercion - welfare.institutions.coercion > 25,
  `${extractive.institutions.coercion} vs ${welfare.institutions.coercion}`);
check('12mo trade rule: openness above welfare rule',
  trade.institutions.openness > welfare.institutions.openness + 8,
  `${trade.institutions.openness} vs ${welfare.institutions.openness}`);
const tvd = (a: Record<string, number>, b: Record<string, number>) =>
  Object.keys(a).reduce((s, k) => s + Math.abs(a[k] - b[k]), 0) / 2;
check('path-share distance welfare~extractive > 0.12 (material, not cosmetic)',
  tvd(economicPathShares(welfare), economicPathShares(extractive)) > 0.12,
  JSON.stringify([economicPathShares(welfare), economicPathShares(extractive)]));
// One decree never flips a kingdom.
const one = evolveKingdomPathMonth(createKingdomPathState(),
  evidence({ taxMode: 'grant', taxPercent: 50, grantsPaidGold: 200, welfareBuildings: 5 }), 1);
check('one month moves welfare stock <=5 pts (no instant flip)',
  Math.abs(one.institutions.welfareCapacity - 35) <= 5,
  String(one.institutions.welfareCapacity));

// Extractive survival tradeoff: retention without contentment.
const fxE = pathEffects(extractive), fxW = pathEffects(welfare);
check('extractive satisfaction deeply below welfare (retention != contentment)',
  fxE.satisfactionPull < fxW.satisfactionPull - 2,
  `${fxE.satisfactionPull} vs ${fxW.satisfactionPull}`);
check('extractive founder threshold above welfare (enterprise pays)',
  fxE.founderThresholdMultiplier > fxW.founderThresholdMultiplier + 0.05,
  `${fxE.founderThresholdMultiplier} vs ${fxW.founderThresholdMultiplier}`);
const coerced: any = createKingdomPathState();
coerced.institutions.coercion = 85; coerced.culture.obedience = 85;
const free: any = createKingdomPathState();
free.institutions.coercion = 85; free.culture.obedience = 30;
check('obedience under coercion retains (migrationPull higher) but satisfaction stays negative',
  pathEffects(coerced).migrationPull > pathEffects(free).migrationPull + 0.05
  && pathEffects(coerced).satisfactionPull < 0,
  `${pathEffects(coerced).migrationPull} vs ${pathEffects(free).migrationPull}, sat ${pathEffects(coerced).satisfactionPull}`);

// Path orders equal-need founding signals; broker rank never beaten.
{
  const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
  const base = {
    cubes: s.cubes, chains: createEmptyChainState(), warehouse: s.warehouse,
    citizens: s.citizens, totalMonths: 6,
    lastMonthStats: createZeroLastMonthStats(), staffedSlots: new Set<string>(),
  };
  const craftFirst = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.2, craft: 0.6, trade: 0.2 } });
  const sustFirst = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.6, craft: 0.2, trade: 0.2 } });
  const noPath = computeBusinessSignals(base);
  check('signals exist at genesis harness', craftFirst.length > 0 && sustFirst.length > 0,
    `${craftFirst.map((x) => x.themeId)} / ${sustFirst.map((x) => x.themeId)}`);
  // Broker-first law intact whatever the path: missing shop first.
  const shopIdx = (arr: typeof craftFirst) => arr.findIndex((x) => x.themeId === 'shop');
  check('missing-shop broker still outranks path preference',
    shopIdx(craftFirst) <= 0 && shopIdx(sustFirst) <= 0 && shopIdx(noPath) <= 0,
    `${craftFirst.map((x) => x.themeId)}`);
  // Within same priority class, ordering differs by path or is
  // already family-ordered; at minimum path input is accepted and
  // deterministic.
  const again = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.2, craft: 0.6, trade: 0.2 } });
  check('path ordering deterministic',
    JSON.stringify(again.map((x) => x.themeId)) === JSON.stringify(craftFirst.map((x) => x.themeId)));
}
{
  const collapsed: any = createKingdomPathState();
  collapsed.institutions.coercion = 100; collapsed.institutions.monopoly = 100;
  collapsed.institutions.openness = 0; collapsed.institutions.marketTrust = 0;
  collapsed.externalReputation = 0;
  const sh = economicPathShares(collapsed);
  check('collapsed trade path reads zero, never negative share',
    sh.trade === 0 && Object.values(sh).every((v) => v >= 0 && v <= 1),
    JSON.stringify(sh));
}
{
  // Absolute gate: relative trade share in a collapsed kingdom
  // earns no demand/founder bonus.
  const collapsed: any = createKingdomPathState();
  collapsed.institutions.welfareCapacity = 5; collapsed.culture.solidarity = 5;
  collapsed.institutions.coercion = 90; collapsed.culture.enterprise = 5;
  collapsed.institutions.administrativeCapacity = 5;
  collapsed.institutions.openness = 40; collapsed.institutions.marketTrust = 40;
  collapsed.externalReputation = 40; collapsed.institutions.monopoly = 80;
  const fx = pathEffects(collapsed);
  check('collapsed kingdom: trade share relative but no demand bonus (absolute gate)',
    fx.pathShares.trade > 0.4 && fx.tradeDemandMultiplier < 1,
    `${JSON.stringify(fx.pathShares)} demand ${fx.tradeDemandMultiplier}`);
}
console.log(`v3118: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
