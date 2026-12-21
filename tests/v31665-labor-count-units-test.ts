// V3.1665 — labor-office counts printed bare with no unit:
// appointed/vacant, crown/private workers, staffed capacity,
// working-age/unemployed, seekers, skilled/master workers and
// the skill/replacement point caps all ended in naked numbers,
// while the seat line beside them names «مقعد» and the waiting
// bonus names «نقطة». Name workers/seats/citizens/seekers/points.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1665, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31665-labor-count-units-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = jobsSkillUnemploymentView(
  fresh.citizens, fresh.cubes, fresh.population, fresh.totalMonths);
const lines = view.linesAr;
ok('appointed and vacant name unit',
  lines.some((l) => /^المطلوب \d+ (مقعد|مقعدان|مقاعد|مقعدًا) · معيّن \d+ (عامل|عاملان|عمال|عاملًا) · الشاغر \d+ (مقعد|مقعدان|مقاعد|مقعدًا)$/.test(l)),
  lines.join(' | '));
ok('crown and private workers name unit',
  lines.some((l) => /^منهم \d+ (عامل|عاملان|عمال|عاملًا) بمنشآت المملكة و\d+ (عامل|عاملان|عمال|عاملًا) عند مواطنين\.$/.test(l)),
  lines.join(' | '));
ok('staffed capacity names seats',
  lines.some((l) => /^مقاعد التشغيل \d+ (مقعد|مقعدان|مقاعد|مقعدًا): سعة تشغيل مش عدد ناس\.$/.test(l)),
  lines.join(' | '));
ok('working age and unemployed name citizens',
  lines.some((l) => /^سن الشغل ١٨–٦٤: \d+ (مواطن|مواطنان|مواطنين|مواطنًا) · بلا مكان: \d+ (مواطن|مواطنان|مواطنين|مواطنًا)$/.test(l)),
  lines.join(' | '));
ok('seekers name unit',
  lines.some((l) => /^نسبة التشغيل \d+٪ · (باحث|باحثان|باحثون) بسيرة نشطة: \d+ (باحث|باحثان|باحثين|باحثًا)$/.test(l)),
  lines.join(' | '));
ok('skill cap names points',
  lines.some((l) => /^الحد \d+ نقطة بعد \d+ شهر؛ السرعة لحد \+٥٠٪\.$/.test(l)),
  lines.join(' | '));
ok('skilled and master workers name unit',
  lines.some((l) => /^(ممارس|ممارسان|ممارسون) حاليًا \d+ (عامل|عاملان|عمال|عاملًا) · بالحد الكامل \d+ (عامل|عاملان|عمال|عاملًا)$/.test(l)),
  lines.join(' | '));
ok('replacement tenure cap names points',
  lines.some((l) => /\(لحد \d+ نقطة\)\.$/.test(l)),
  lines.join(' | '));
ok('every labor line under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));

// 60-tick simulation stays sound.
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
