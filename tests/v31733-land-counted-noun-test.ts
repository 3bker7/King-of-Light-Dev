// V3.1733 — land face printed one fixed counted form for every
// count: «3 قطعة ملكك», «2 قطعة خاصة», «3 قرية مستقلة»,
// «3 أرض قابلة للشراء», «لمدة 2 يوم», while the counted noun
// 3-10 takes the plural and 2 the dual (genitive after لمدة/من).
// Now via countedNounAr helpers. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import {
  independentVillagesCountAr,
  neutralPlotsCountAr,
  privatePlotsCountAr,
  purchasableLandsCountAr,
  stepsCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1733, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31733-land-counted-noun-test.ts'"));

ok('village forms',
  independentVillagesCountAr(1) === '1 قرية مستقلة'
  && independentVillagesCountAr(2) === '2 قريتان مستقلتان'
  && independentVillagesCountAr(3) === '3 قرى مستقلة'
  && independentVillagesCountAr(11) === '11 قرية مستقلة');
ok('private plot forms',
  privatePlotsCountAr(2) === '2 قطعتان خاصتان'
  && privatePlotsCountAr(3) === '3 قطع خاصة'
  && privatePlotsCountAr(11) === '11 قطعة خاصة');
ok('neutral plot forms',
  neutralPlotsCountAr(2) === '2 قطعتان محايدتان'
  && neutralPlotsCountAr(3) === '3 قطع محايدة'
  && neutralPlotsCountAr(11) === '11 قطعة محايدة');
ok('purchasable land forms',
  purchasableLandsCountAr(2) === '2 أرضان قابلتان للشراء'
  && purchasableLandsCountAr(3) === '3 أراضٍ قابلة للشراء'
  && purchasableLandsCountAr(11) === '11 أرضًا قابلة للشراء');
ok('step forms',
  stepsCountAr(1) === '1 خطوة'
  && stepsCountAr(2) === '2 خطوتان'
  && stepsCountAr(3) === '3 خطوات'
  && stepsCountAr(11) === '11 خطوة');

const fresh = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
const shaped = structuredClone(fresh);
for (const c of shaped.cubes) {
  c.owner = 'neutral';
  c.isVillage = false;
  c.privateOwnerId = null;
}
shaped.cubes[0].owner = 'player';
shaped.cubes[1].owner = 'player';
shaped.cubes[2].owner = 'player';
shaped.cubes[3].privateOwnerId = shaped.citizens[0].id;
shaped.cubes[4].privateOwnerId = shaped.citizens[0].id;
shaped.cubes[5].isVillage = true;
shaped.cubes[6].isVillage = true;
shaped.cubes[7].isVillage = true;
shaped.cubes[8].owner = 'bank';
shaped.cubes[9].owner = 'bank';
const view = landOwnershipPricePurchaseView(shaped, shaped.cubes[20].id);
const text = view.linesAr.join('\n');
ok('player plots plural', text.includes('منهم 3 قطع ملكك'), text);
ok('private plots dual', text.includes('جواهم 2 قطعتان خاصتان'), text);
ok('villages plural', text.includes('جواهم 3 قرى مستقلة'), text);
ok('bank plots dual', text.includes('و2 قطعتان عند بنك الشعب'), text);
ok('no fixed forms in ownership line',
  !text.includes('3 قطعة ملكك') && !text.includes('2 قطعة خاصة')
  && !text.includes('3 قرية مستقلة') && !text.includes('2 قطعة عند'),
  text);

const village = structuredClone(fresh);
const villageCube = village.cubes.find((c) => c.isVillage)!;
const villageText = landOwnershipPricePurchaseView(village, villageCube.id)
  .linesAr.join('\n');
ok('village duration genitive dual',
  villageText.includes('لمدة 2 يومين'), villageText);
ok('village progress genitive dual',
  villageText.includes('تقدمها دلوقتي 0 يوم من 2 يومين'), villageText);

const land = readFileSync('src/game/landView.ts', 'utf8');
ok('no fixed counted forms left in land face',
  !land.includes('${playerPlots} قطعة')
  && !land.includes('${privatePlots} قطعة')
  && !land.includes('${neutralPlots} قطعة')
  && !land.includes('${villagePlots} قرية')
  && !land.includes('${bankPlots} قطعة')
  && !land.includes('${purchasablePlots} أرض')
  && !land.includes('${BULK_BUY_MAX_CUBES} أرض')
  && !land.includes('${distanceToPalace} خطوة')
  && !land.includes('${VILLAGE_JOIN_REQUIRED_DAYS} يوم')
  && !land.includes('${bankHeldMonths ?? 0}\nشهر'));

for (const line of [...view.linesAr,
  ...landOwnershipPricePurchaseView(village, villageCube.id).linesAr]) {
  for (const s of line.split('\n')) ok('line under 12 words', words(s) < 12, s);
}

let state = fresh;
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
