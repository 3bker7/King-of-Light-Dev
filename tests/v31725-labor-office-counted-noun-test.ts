// V3.1725 — labor-office face printed one fixed counted form
// for every seat/worker/citizen/seeker/month/point count
// («المطلوب 3 مقعد · معيّن 3 عاملًا», «و2 نقطة لكل شهر»,
// «أطول انتظار 3 شهر»), while the counted noun 3-10 takes
// the plural and 2 the dual. Now via countedNounAr
// («3 مقاعد», «3 عمال», «2 نقطتان», «3 أشهر»). Display only.
import { readFileSync } from 'node:fs';
import {
  citizensCountAr, countedVerbAr, monthsCountAr, pointsCountAr, seatsCountAr,
  seekersCountAr, staleRecordsCountAr, unemployedCountAr,
  workersCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1725, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31725-labor-office-counted-noun-test.ts'"));

ok('seats 1/2/3/11',
  seatsCountAr(1) === '1 مقعد' && seatsCountAr(2) === '2 مقعدان'
  && seatsCountAr(3) === '3 مقاعد' && seatsCountAr(11) === '11 مقعدًا');
ok('workers 2/3/11',
  workersCountAr(2) === '2 عاملان' && workersCountAr(3) === '3 عمال'
  && workersCountAr(11) === '11 عاملًا');
ok('citizens 2/3/11',
  citizensCountAr(2) === '2 مواطنان' && citizensCountAr(3) === '3 مواطنين'
  && citizensCountAr(11) === '11 مواطنًا');
ok('seekers 1/2/3/11',
  seekersCountAr(1) === '1 باحث' && seekersCountAr(2) === '2 باحثان'
  && seekersCountAr(3) === '3 باحثين' && seekersCountAr(11) === '11 باحثًا');
ok('months 2/3/11',
  monthsCountAr(2) === '2 شهران' && monthsCountAr(3) === '3 أشهر'
  && monthsCountAr(11) === '11 شهر');
ok('points 2/3/11',
  pointsCountAr(2) === '2 نقطتان' && pointsCountAr(3) === '3 نقاط'
  && pointsCountAr(11) === '11 نقطة');
ok('unemployed 2/3/11',
  unemployedCountAr(2) === '2 عاطلان' && unemployedCountAr(3) === '3 عاطلين'
  && unemployedCountAr(11) === '11 عاطلًا');
ok('stale records 1/2/3/11',
  staleRecordsCountAr(1) === '1 قيد عمل قديم'
  && staleRecordsCountAr(2) === '2 قيدا عمل قديمان'
  && staleRecordsCountAr(3) === '3 قيود عمل قديمة'
  && staleRecordsCountAr(11) === '11 قيد عمل قديمًا');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths);
const lines = view.linesAr;
const has = (frag: string) => lines.some((l) => l.includes(frag));

ok('needed/appointed/vacant counted',
  has(`المطلوب ${seatsCountAr(view.counts.needed)}`)
  && has(`الشاغر ${seatsCountAr(view.counts.vacant)}`),
  lines.join(' | '));
ok('crown/private workers counted',
  has(`منهم ${workersCountAr(view.crownWorkers)} بمنشآت المملكة`)
  && has(`و${workersCountAr(view.privateWorkers)} عند مواطنين`),
  lines.join(' | '));
ok('staffed capacity counted',
  has(`مقاعد التشغيل ${seatsCountAr(view.counts.staffedCapacity)}:`),
  lines.join(' | '));
ok('waiting bonus dual points',
  has('و2 نقطتان لكل شهر انتظار'), lines.join(' | '));
ok('working age counted citizens',
  has(`سن الشغل ١٨–٦٤: ${citizensCountAr(view.counts.workingAge)}`),
  lines.join(' | '));
ok('seekers counted',
  has(`${countedVerbAr(view.seekers, 'باحث', 'باحثان', 'باحثون')} بسيرة نشطة: ${seekersCountAr(view.seekers)}`),
  lines.join(' | '));
ok('skilled/master workers counted',
  has(`حاليًا ${workersCountAr(view.skilledWorkers)}`)
  && has(`بالحد الكامل ${workersCountAr(view.masterWorkers)}`),
  lines.join(' | '));
ok('skill cap counted points/months',
  has(`الحد ${pointsCountAr(100)} بعد ${monthsCountAr(25)}`),
  lines.join(' | '));

const src = readFileSync('src/game/laborOffice.ts', 'utf8');
ok('no raw counted forms in labor face',
  !src.includes('} مقعد') && !src.includes('} عاملًا')
  && !src.includes('} مواطنًا') && !src.includes('} باحثًا')
  && !src.includes('} شهر.') && !src.includes('} نقطة')
  && !src.includes('} عاطل لسه') && !src.includes('} قيد عمل قديم,'));

ok('every labor line under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
