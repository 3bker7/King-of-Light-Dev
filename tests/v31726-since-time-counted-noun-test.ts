// V3.1726 — «منذ» time faces printed one fixed counted form
// for every count: visit presence «منذ 2 ساعة» / «منذ 5 ساعة»
// / «منذ 4 يوم», visa reason «يبحث عن عمل منذ 3 شهر», work
// signal «ينتظر منذ 11 أشهر» (+ «3 بالغًا بلا عمل»), illness
// «منذ 2 شهران», while the counted noun 3-10 takes the plural
// and 2 the genitive dual after منذ. Now via countedNounAr
// («منذ ساعتين», «منذ 5 ساعات», «منذ 4 أيام», «منذ 3 أشهر»,
// «منذ 11 شهر», «3 بالغين»). Display only.
import { readFileSync } from 'node:fs';
import {
  adultsCountAr, sinceDaysCountAr, sinceHoursCountAr,
  sinceMonthsCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { presenceStatusAr } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1726, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31726-since-time-counted-noun-test.ts'"));

ok('since hours 1/2/5/11',
  sinceHoursCountAr(1) === '1 ساعة' && sinceHoursCountAr(2) === '2 ساعتين'
  && sinceHoursCountAr(5) === '5 ساعات' && sinceHoursCountAr(11) === '11 ساعة');
ok('since days 1/2/4/11',
  sinceDaysCountAr(1) === '1 يوم' && sinceDaysCountAr(2) === '2 يومين'
  && sinceDaysCountAr(4) === '4 أيام' && sinceDaysCountAr(11) === '11 يوم');
ok('since months 1/2/3/11',
  sinceMonthsCountAr(1) === '1 شهر' && sinceMonthsCountAr(2) === '2 شهرين'
  && sinceMonthsCountAr(3) === '3 أشهر' && sinceMonthsCountAr(11) === '11 شهر');
ok('adults 1/2/3/11',
  adultsCountAr(1) === '1 بالغ' && adultsCountAr(2) === '2 بالغان'
  && adultsCountAr(3) === '3 بالغين' && adultsCountAr(11) === '11 بالغًا');

const now = Date.UTC(2026, 11, 20, 12);
const H = 3_600_000, D = 24 * H;
const label = (ageMs: number) => presenceStatusAr(now - ageMs, now).labelAr;
ok('presence 2h dual', label(2 * H).includes('منذ 2 ساعتين'), label(2 * H));
ok('presence 5h plural', label(5 * H).includes('منذ 5 ساعات'), label(5 * H));
ok('presence 11h singular', label(11 * H).includes('منذ 11 ساعة'), label(11 * H));
ok('presence 2d dual', label(2 * D).includes('منذ 2 يومين'), label(2 * D));
ok('presence 4d plural', label(4 * D).includes('منذ 4 أيام'), label(4 * D));
ok('presence 11d singular', label(11 * D).includes('منذ 11 يوم'), label(11 * D));
ok('presence lines under 12 words',
  [2 * H, 5 * H, 4 * D].every((a) =>
    label(a).split('\n').every((l) => words(l) < 12)),
  label(5 * H));

const worldTypes = readFileSync('src/net/worldTypes.ts', 'utf8');
ok('no raw since forms in presence face',
  !worldTypes.includes('} ساعة`') && !worldTypes.includes('} يوم`'));
const visas = readFileSync('src/game/visas.ts', 'utf8');
ok('visa since-months counted',
  visas.includes('sinceMonthsCountAr') && !visas.includes('} شهر`'));
const signals = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('work signal since-months/adults counted',
  signals.includes('sinceMonthsCountAr') && signals.includes('adultsCountAr')
  && !signals.includes('} أشهر') && !signals.includes('} بالغًا'));
const health = readFileSync('src/game/health.ts', 'utf8');
ok('illness since-months counted',
  health.includes('sinceMonthsCountAr(view.illness.monthsSick)'));

let state = createFreshGameState(now, 7, createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
