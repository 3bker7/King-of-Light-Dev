// V3.1976 — the labor roster header in palace offices printed
// four bare counts («معيّنون فعليًا 6 · المطلوب 9 · شاغر 3 ·
// مقاعد في منشآت مشغّلة 6») with no counted noun, while the
// sibling labor lines name theirs through countedNounAr
// (V3.1689). Now each count names its workers/seats. Display
// only; no staffing or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import {
  countedVerbAr, seatsCountAr, vacantSeatsCountAr, workersCountAr,
} from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1976, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31976-labor-roster-counts-test.ts'"));

const fresh: any = createFreshGameState(1_700_000_000_000, 4242);
const view = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths ?? 0);
const c = view.counts;
ok('counts are real numbers',
  [c.working, c.needed, c.vacant, c.staffedCapacity]
    .every((n: number) => Number.isFinite(n) && n >= 0),
  JSON.stringify(c));
ok('helper forms workers/seats/vacant',
  workersCountAr(1) === '1 عامل' && workersCountAr(2) === '2 عاملان'
  && workersCountAr(3) === '3 عمال' && workersCountAr(11) === '11 عاملًا'
  && seatsCountAr(2) === '2 مقعدان' && seatsCountAr(11) === '11 مقعدًا'
  && vacantSeatsCountAr(2) === '2 مقعدان شاغران'
  && vacantSeatsCountAr(3) === '3 مقاعد شاغرة',
  [workersCountAr(2), seatsCountAr(2), vacantSeatsCountAr(2)].join(' | '));
const line1 = `${countedVerbAr(c.working, 'معيّن فعليًا', 'معيّنان فعليًا', 'معيّنون فعليًا')}: ${workersCountAr(c.working)} · المطلوب: ${seatsCountAr(c.needed)}`;
const line2 = `الشاغر: ${vacantSeatsCountAr(c.vacant)} · مقاعد منشآت مشغّلة: ${seatsCountAr(c.staffedCapacity)}`;
ok('lines under 12 words',
  line1.split(/\s+/).filter(Boolean).length < 12
  && line2.split(/\s+/).filter(Boolean).length < 12,
  `${line1} // ${line2}`);

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('source names working/needed',
  src.includes("countedVerbAr(workerCounts.working, 'معيّن فعليًا', 'معيّنان فعليًا', 'معيّنون فعليًا')}: {workersCountAr(workerCounts.working)}")
  && src.includes('المطلوب: {seatsCountAr(workerCounts.needed)}'));
ok('source names vacant/staffed',
  src.includes('الشاغر: {vacantSeatsCountAr(workerCounts.vacant)}')
  && src.includes('مقاعد منشآت مشغّلة: {seatsCountAr(workerCounts.staffedCapacity)}'));
ok('no bare counts left',
  !src.includes('معيّنون فعليًا {workerCounts.working}')
  && !src.includes('شاغر {workerCounts.vacant}')
  && !src.includes('مشغّلة {workerCounts.staffedCapacity}'));

let sim: any = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31976 OK ${pass}/${pass}` : `v31976 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
