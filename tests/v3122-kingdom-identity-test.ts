// V3.122 kingdom identity (research/discussion R-001..R-092,
// amended verdict R-092): central problem per path, dependence
// network removal test by beneficial owner, similarity per
// family over time raw <15% no averaging, justice independent
// stop, convergence = design failure never player punishment.
import {
  CENTRAL_PROBLEMS, auditDependenceNetwork, judgeSimilarityFamilies,
  judgeJusticeStop, describeKingdomIdentityAr,
} from '../src/game/kingdomIdentity';

let pass = 0; let fail = 0;
const check = (n: string, ok: boolean) => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n}`); };

const problems = Object.values(CENTRAL_PROBLEMS).map((c) => c.problemAr);
check('three paths, three different central problems', new Set(problems).size === 3);
check('every path names bottleneck network + recovery + knowledge',
  Object.values(CENTRAL_PROBLEMS).every((c) => c.bottleneckAr.includes('شبكة') && c.recoveryAr && c.knowledgeAr));

// Removal test: three shops, one beneficial owner = one alternative.
const shells = auditDependenceNetwork([
  { from: 'bakery', to: 'shop1', share: 0.3, beneficialOwner: 'noble' },
  { from: 'bakery', to: 'shop2', share: 0.3, beneficialOwner: 'noble' },
  { from: 'bakery', to: 'shop3', share: 0.3, beneficialOwner: 'noble' },
  { from: 'bakery', to: 'shop4', share: 0.1, beneficialOwner: 'farmer' },
]);
check('shells under one owner count once', shells.distinctOwners === 2);
check('removal of top owner loses 90%', Math.abs(shells.removalLoss - 0.9) < 1e-9 && shells.singlePointOfFailure);
const diverse = auditDependenceNetwork([
  { from: 'bakery', to: 'a', share: 0.34, beneficialOwner: 'a' },
  { from: 'bakery', to: 'b', share: 0.33, beneficialOwner: 'b' },
  { from: 'bakery', to: 'c', share: 0.33, beneficialOwner: 'c' },
]);
check('diverse network has no single point', !diverse.singlePointOfFailure && diverse.distinctOwners === 3);
check('empty network reads zero, not safe-by-default claim',
  auditDependenceNetwork([]).distinctOwners === 0);

// Similarity: raw, per family, over time; 15.000 fails; no averaging.
check('all families below 15 pass', judgeSimilarityFamilies([
  { family: 'buildings', readingsPct: [90, 40, 14.9] },
  { family: 'jobs', readingsPct: [80, 14.99] },
]).pass === false); // history crossed: worst reading counts
check('clean series below 15 passes', judgeSimilarityFamilies([
  { family: 'buildings', readingsPct: [14.9, 12] },
  { family: 'jobs', readingsPct: [14.999] },
]).pass);
const crossed = judgeSimilarityFamilies([{ family: 'classes', readingsPct: [15.0] }]);
check('15.000 fails strictly', !crossed.pass && crossed.crossingFamilies.includes('classes'));
check('crossing verdict: design failure, no player punishment',
  crossed.verdictAr.includes('فشل تصميم') && crossed.verdictAr.includes('لا ذنب لاعب'));
check('no data never passes', !judgeSimilarityFamilies([]).pass);

// Justice stop independent of similarity.
check('arrears stop', judgeJusticeStop({ arrearsGold: 1, seatCaptureShare: 0, informationCaptureShare: 0, classImpoverished: false }).stop);
check('seat capture stop', judgeJusticeStop({ arrearsGold: 0, seatCaptureShare: 0.6, informationCaptureShare: 0, classImpoverished: false }).stop);
check('impoverished class stop', judgeJusticeStop({ arrearsGold: 0, seatCaptureShare: 0, informationCaptureShare: 0, classImpoverished: true }).stop);
check('clean justice passes', !judgeJusticeStop({ arrearsGold: 0, seatCaptureShare: 0.3, informationCaptureShare: 0.3, classImpoverished: false }).stop);

const desc = describeKingdomIdentityAr('craft', { sustenance: 0.2, craft: 0.55, trade: 0.25 });
check('advisor description names problem and no-punishment', desc.includes('مشكلتها المركزية') && desc.includes('لا تُعاقب'));

console.log(`v3122: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
