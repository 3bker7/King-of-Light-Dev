// V3.1680 — people/building/clothing counts printed bare («صافي
// الزيادة 2», «سكانها 175», «العمال: 3 / 5», «أطقم 5 وأحذية 3»,
// «أضفت بئر إلى المملكة ×3») while neighbouring lines name
// «مواطنًا»/«عاملًا». Name the unit everywhere. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { populationCausesLinesAr } from '../src/game/family';
import { neighbourKingdomLineAr } from '../src/game/worldDemand';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1680, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31680-people-count-units-test.ts'"));

// Population movement: net and emigrated counts name citizens.
const up = populationCausesLinesAr(
  { births: 3, arrivals: 0, deaths: 0, emigrated: 1 });
ok('net increase names citizens',
  up.some((l) => l === 'صافي الزيادة 2 مواطنان'), up.join(' | '));
ok('emigrated names citizens',
  up.some((l) => l === '1 مواطن غادر المملكة'), up.join(' | '));
const down = populationCausesLinesAr(
  { births: 0, arrivals: 0, deaths: 2, emigrated: 1 });
ok('net decrease names citizens',
  down.some((l) => l === 'صافي النقصان 3 مواطنين'), down.join(' | '));
ok('population lines under 12 words',
  [...up, ...down].every((l) => words(l) < 12), [...up, ...down].join(' | '));

// Neighbour kingdom population names citizens.
const neighbour = neighbourKingdomLineAr({
  id: 'mountain', nameAr: 'مملكة الجبل', population: 175,
  treasurySilver: 0, citizenSilver: 0,
  specialtyAr: 'حجر ومعدن وصناعة', stock: {},
} as never);
ok('neighbour population names citizens',
  neighbour.includes('سكانها 175 مواطنًا'), neighbour);
ok('neighbour line under 12 words', words(neighbour) < 12, neighbour);

// Workers ratio names workers on both sides.
const ratio = STRINGS.people.workersRatio(3, 5);
ok('workers ratio names workers',
  ratio.includes('3 عمال') && ratio.includes('5 عمال'), ratio);
ok('workers ratio under 12 words', words(ratio) < 12, ratio);

// Clothing sold counts and advisor building delta name their unit.
const clothing = readFileSync('src/game/clothingView.ts', 'utf8');
ok('clothing sold counts name unit',
  clothing.includes('countedNounAr(soldOutfitsKingdom, OUTFIT_COUNT_FORMS_AR)')
    && clothing.includes('countedNounAr(soldShoesKingdom, SHOES_COUNT_FORMS_AR)'),
  'bare clothing counts');
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor added buildings name unit',
  advisor.includes('إلى المملكة: ${themeName(themeId)} ${buildingsCountAr(delta)}'), 'bare added delta');
ok('advisor removed buildings name unit',
  advisor.includes('من المملكة: ${themeName(themeId)} ${buildingsCountAr(-delta)}'), 'bare removed delta');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31680 OK ${pass}/${pass}` : `v31680 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
