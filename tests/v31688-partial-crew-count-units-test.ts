// V3.1688 — partial-crew counts printed bare
// («طاقمه ناقص: 1 من 3») with no unit named, while the
// neighbouring workers line names «العمال: 3 عاملًا من
// 5 عاملًا». Name «عاملًا» on both counts, splitting the
// remedy/stock onto its own rendered line where the named
// line would reach 12 words. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1688, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31688-partial-crew-count-units-test.ts'"));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('food step crew names workers',
  advisor.includes('مصدر الطعام طاقمه ناقص: ${food.partialCrew} عاملًا من ${food.neededCrew} عاملًا.'));
ok('shop step crew names workers, remedy own line',
  advisor.includes('${shop.idleNameAr} طاقمه ناقص: ${shop.partialCrew} عاملًا من ${shop.neededCrew} عاملًا.\\nزوّد عاملًا.'));
ok('monthly crew names workers, stock own line',
  advisor.includes('مصدر طعام طاقمه ناقص: ${foodSource.partialCrew} عاملًا من ${foodSource.neededCrew} عاملًا.\\nالمخزون ${daysLeft} أيام، مخزون أسرة ما بيغذي غيرها.'));
ok('idle workplace crew names workers, remedy own line',
  advisor.includes('${name} طاقمه ناقص: ${partial} عاملًا من ${workers} عاملًا.\\nزوّد عاملًا.'));
ok('daily crew names workers, stock own line',
  advisor.includes('مصدر طعام طاقمه ناقص: ${foodSourceStateNow.partialCrew} عاملًا من ${foodSourceStateNow.neededCrew} عاملًا.\\nالمخزون ${daysLeft} أيام، مخزون أسرة ما بيغذي غيرها.'));
ok('hunger crew names workers, counts own line',
  advisor.includes('الشعب جائع اليوم — مصدر طعام طاقمه ناقص:\\n${foodSourceStateNow.partialCrew} عاملًا من ${foodSourceStateNow.neededCrew} عاملًا'));
ok('no bare crew counts in advisor',
  !/طاقمه ناقص: \$\{[^}]+\} من \$\{/.test(advisor));

const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('food advice crew names workers, remedy own line',
  hud.includes('${idleFoodPoint.nameAr} طاقمه ناقص: ${idleFoodPoint.partialCrew} عاملًا من ${idleFoodPoint.neededCrew} عاملًا.\\nزوّد عاملًا.'));
ok('daily-life advice crew names workers, remedy own line',
  hud.includes('${idleShopMarket.nameAr} طاقمه ناقص: ${idleShopMarket.partialCrew} عاملًا من ${idleShopMarket.neededCrew} عاملًا.\\nزوّد عاملًا.'));
ok('no bare crew counts in hud details',
  !/طاقمه ناقص: \$\{[^}]+\} من \$\{/.test(hud));

// Every rendered line of the named forms stays under 12 words
// (longest building name here is two words, e.g. السوق الكبير).
const samples = [
  'مصدر الطعام طاقمه ناقص: 1 عاملًا من 3 عاملًا.',
  'زوّد عاملًا يكمل الطاقم.',
  'السوق الكبير طاقمه ناقص: 1 عاملًا من 3 عاملًا.',
  'زوّد عاملًا.',
  'مصدر طعام طاقمه ناقص: 1 عاملًا من 3 عاملًا.',
  'المخزون 5 أيام، مخزون أسرة ما بيغذي غيرها.',
  'الشعب جائع اليوم — مصدر طعام طاقمه ناقص:',
  '1 عاملًا من 3 عاملًا',
];
ok('named lines under 12 words',
  samples.every((s) => s.split(/\s+/).length < 12),
  samples.map((s) => s.split(/\s+/).length).join(','));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31688 OK ${pass}/${pass}` : `v31688 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
