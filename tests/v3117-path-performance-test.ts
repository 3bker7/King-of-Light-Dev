// V3.117 path performance (احمد): prevent similarity by making
// player effects change the path — tune decisions/performance of
// everything as different paths, like swordsman/mage/warrior, all
// strong but different in kind; same in economic performance.
// V3.115/116 coefficients moved production ~2%: kingdoms converged.
// Now deviation-from-third (zero-sum) drives material channels.
import {
  createKingdomPathState, economicPathShares, evolveKingdomPathMonth, pathEffects,
} from '../src/game/pathMemory';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`);
};

// Pushed kingdoms: same total stocks, different allocation.
function pushed(kind: 'sustenance' | 'craft' | 'trade'): any {
  const s: any = createKingdomPathState();
  if (kind === 'sustenance') {
    s.institutions.welfareCapacity = 95; s.culture.solidarity = 90;
    s.institutions.coercion = 5; s.institutions.openness = 30;
    s.institutions.marketTrust = 35; s.externalReputation = 35;
    s.culture.enterprise = 30; s.specialization = {};
  } else if (kind === 'craft') {
    s.institutions.welfareCapacity = 30; s.culture.solidarity = 35;
    s.institutions.coercion = 30; s.institutions.openness = 35;
    s.institutions.marketTrust = 45; s.externalReputation = 40;
    s.culture.enterprise = 95; s.specialization = { cloth: 95 };
  } else {
    s.institutions.welfareCapacity = 30; s.culture.solidarity = 35;
    s.institutions.coercion = 30; s.institutions.openness = 95;
    s.institutions.marketTrust = 90; s.externalReputation = 90;
    s.culture.enterprise = 45; s.specialization = {};
  }
  return s;
}
const S = pushed('sustenance'), C = pushed('craft'), T = pushed('trade');
for (const [k, st] of [['sustenance', S], ['craft', C], ['trade', T]] as const) {
  const sh = economicPathShares(st);
  check(`${k} kingdom dominant in its path`, sh[k] > 0.45, JSON.stringify(sh));
  const devSum = Object.values(sh).reduce((a, v) => a + v - 1 / 3, 0);
  check(`${k} deviation budget zero-sum (equal total power)`,
    Math.abs(devSum) < 1e-9, String(devSum));
}
const fxS = pathEffects(S), fxC = pathEffects(C), fxT = pathEffects(T);

// Each path wins its domain materially (>4% production gap)...
check('sustenance wins bread production',
  fxS.productionMultiplier('bread' as never) > fxT.productionMultiplier('bread' as never) + 0.04,
  `${fxS.productionMultiplier('bread' as never)} vs ${fxT.productionMultiplier('bread' as never)}`);
check('craft wins cloth production',
  fxC.productionMultiplier('cloth' as never) > fxS.productionMultiplier('cloth' as never) + 0.04,
  `${fxC.productionMultiplier('cloth' as never)} vs ${fxS.productionMultiplier('cloth' as never)}`);
check('trade wins wood production + external demand',
  fxT.productionMultiplier('wood' as never) > fxS.productionMultiplier('wood' as never) + 0.04
  && fxT.tradeDemandMultiplier > fxS.tradeDemandMultiplier + 0.08,
  `${fxT.tradeDemandMultiplier} vs ${fxS.tradeDemandMultiplier}`);
// ...and pays outside it (no dominant path).
check('sustenance pays: founder threshold higher, trade demand lower',
  fxS.founderThresholdMultiplier > fxT.founderThresholdMultiplier + 0.05
  && fxS.tradeDemandMultiplier < fxT.tradeDemandMultiplier);
check('trade pays: satisfaction + migration below sustenance',
  fxT.satisfactionPull < fxS.satisfactionPull - 1
  && fxT.migrationPull < fxS.migrationPull - 0.1,
  `${fxT.satisfactionPull}/${fxT.migrationPull} vs ${fxS.satisfactionPull}/${fxS.migrationPull}`);
check('craft pays: bread below sustenance, satisfaction below sustenance',
  fxC.productionMultiplier('bread' as never) < fxS.productionMultiplier('bread' as never)
  && fxC.satisfactionPull < fxS.satisfactionPull);
// Genesis stays near-even: nobody born dominant.
const gen = pathEffects(createKingdomPathState());
check('genesis no dominant path (all shares 20-45%)',
  Object.values(gen.pathShares).every((v) => v > 0.2 && v < 0.45),
  JSON.stringify(gen.pathShares));
check('genesis production near 1 (no free power)',
  Math.abs(gen.productionMultiplier('bread' as never) - 1) < 0.05,
  String(gen.productionMultiplier('bread' as never)));

// Decision moves path in 12 months of monthly evidence (measured
// cert seed11: welfare ruler was trade-dominant before V3.117).
{
  const base: any = { grantsPaidGold: 0, taxWithheldGold: 0, exportUnits: 1500,
    importUnits: 500, privateBusinesses: 7, privateEmployees: 14,
    landApprovals: 1, landRejections: 0, monopolyShare: 0.2, marketHHI: 0.3,
    specialization: { wheat: 0.3 }, welfareBuildings: 1, coerciveBuildings: 0,
    arrearsGold: 0, satisfaction: 70, borderOpen: true };
  const run = (ev: any) => { let st = createKingdomPathState();
    for (let m = 1; m <= 12; m++) st = evolveKingdomPathMonth(st, ev, m);
    return economicPathShares(st); };
  const welfare = run({ ...base, taxMode: 'grant', taxPercent: 20, grantsPaidGold: 60 });
  const notax = run({ ...base, taxMode: 'none', taxPercent: 0 });
  check('grant ruler sustenance share beats no-tax by >5pts in 12mo',
    welfare.sustenance > notax.sustenance + 0.05,
    `${JSON.stringify(welfare)} vs ${JSON.stringify(notax)}`);
  check('no-tax ruler trade share beats grant ruler',
    notax.trade > welfare.trade, `${notax.trade} vs ${welfare.trade}`);
}
console.log(`v3117: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
