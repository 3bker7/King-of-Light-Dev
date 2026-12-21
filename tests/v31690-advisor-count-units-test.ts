// V3.1690 — advisor counts printed bare with no unit named:
// surplus reserve («يبقى احتياطي 20»), rich/investors
// («الأغنياء والمستثمرون 3 من 16»), last-month human-need
// requests («طلبات الشهر الماضي 14؛ وصل 9؛ بديل 2») and
// monthly other ledger movements («حركات أخرى 5: ...»),
// while the daily twin already names «حركات» and neighbouring
// lines name «مرة»/«مواطنًا». Name the unit on each count.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1690, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31690-advisor-count-units-test.ts'"));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('surplus reserve names units',
  advisor.includes('يبقى احتياطي ${surplus.reserve} ${countedNounAr(surplus.reserve,'));
ok('rich and investors name citizens',
  advisor.includes("${citizensCountAr(dist.rich + dist.investor)} من ${citizensObjectCountAr(totalCitizens)}."));
ok('human-need requests name requests',
  advisor.includes("${countedVerbAr(input.lastMonthStats.humanNeedObserved, 'طلب الشهر الماضي', 'طلبا الشهر الماضي', 'طلبات الشهر الماضي')} ${input.lastMonthStats.humanNeedObserved} ${countedNounAr(input.lastMonthStats.humanNeedObserved,"));
ok('monthly other movements name movements like daily twin',
  advisor.includes("${countedVerbAr(restCount, 'حركة أخرى', 'حركتان أخريان', 'حركات أخرى')}: ${formatAdvisorBriefGoldAr(restTotal)} (${movementsCountAr(restCount)})."));
ok('no bare surplus reserve',
  !advisor.includes('يبقى احتياطي ${surplus.reserve}.'));
ok('no bare rich/investor counts',
  !advisor.includes('الأغنياء والمستثمرون ${dist.rich + dist.investor} من ${totalCitizens}.'));
ok('no bare human-need counts',
  !advisor.includes('طلبات الشهر الماضي ${input.lastMonthStats.humanNeedObserved}؛'));
ok('no bare monthly other movements',
  !advisor.includes('حركات أخرى ${rest.reduce((s, [, g]) => s + g.count, 0)}:'));

const samples = [
  'بِع 5 وحدات خبز بالبورصة؛ يبقى احتياطي 20 وحدة.',
  'الأغنياء والمستثمرون 3 مواطنين من 16 مواطنًا.',
  'طلبات الشهر الماضي 14 طلبًا؛ وصل 9 طلبًا؛ بديل 2 طلبًا.',
  'حركات أخرى: 12 ذهب (5 حركات).',
];
ok('named lines under 12 words',
  samples.every((s) => s.split(/\s+/).length < 12),
  samples.map((s) => s.split(/\s+/).length).join(','));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31690 OK ${pass}/${pass}` : `v31690 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
