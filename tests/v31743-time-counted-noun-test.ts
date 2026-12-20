// V3.1743 — time faces printed a fixed counted noun for
// every count: «باقي 3 ساعة و5 دقيقة», «لعبت 3/60 دقيقة»,
// «كل 210 ثانية», «منذ 2 دقيقة», while 3-10 takes the
// plural, 2 the dual (genitive after منذ/قبل/بعد) and
// 11-99 accusative singular. Now via hoursCountAr /
// minutesCountAr / secondsCountAr / sinceMinutesCountAr
// (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { formatDurationArabic, STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1743, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31743-time-counted-noun-test.ts'"));

const hoursCountAr = (countNoun as any).hoursCountAr as
  ((n: number) => string) | undefined;
const minutesCountAr = (countNoun as any).minutesCountAr as
  ((n: number) => string) | undefined;
const secondsCountAr = (countNoun as any).secondsCountAr as
  ((n: number) => string) | undefined;
const sinceMinutesCountAr = (countNoun as any).sinceMinutesCountAr as
  ((n: number) => string) | undefined;
ok('time helpers exist',
  [hoursCountAr, minutesCountAr, secondsCountAr, sinceMinutesCountAr]
    .every((f) => typeof f === 'function'));
if (hoursCountAr && minutesCountAr && secondsCountAr && sinceMinutesCountAr) {
  ok('hour forms',
    hoursCountAr(1) === '1 ساعة' && hoursCountAr(2) === '2 ساعتان'
    && hoursCountAr(3) === '3 ساعات' && hoursCountAr(11) === '11 ساعة',
    [1, 2, 3, 11].map(hoursCountAr).join(' / '));
  ok('minute forms',
    minutesCountAr(1) === '1 دقيقة' && minutesCountAr(2) === '2 دقيقتان'
    && minutesCountAr(5) === '5 دقائق' && minutesCountAr(11) === '11 دقيقة',
    [1, 2, 5, 11].map(minutesCountAr).join(' / '));
  ok('second forms',
    secondsCountAr(1) === '1 ثانية' && secondsCountAr(2) === '2 ثانيتان'
    && secondsCountAr(3) === '3 ثوانٍ' && secondsCountAr(210) === '210 ثوانٍ'
    && secondsCountAr(11) === '11 ثانية',
    [1, 2, 3, 210, 11].map(secondsCountAr).join(' / '));
  ok('since-minute genitive dual',
    sinceMinutesCountAr(2) === '2 دقيقتين'
    && sinceMinutesCountAr(5) === '5 دقائق'
    && sinceMinutesCountAr(11) === '11 دقيقة',
    [2, 5, 11].map(sinceMinutesCountAr).join(' / '));
}

ok('duration counted',
  formatDurationArabic(2 * 3600 + 3 * 60) === '2 ساعتان و 3 دقائق'
  && formatDurationArabic(5 * 3600) === '5 ساعات'
  && formatDurationArabic(2 * 60) === '2 دقيقتان'
  && formatDurationArabic(11 * 60) === '11 دقيقة',
  [2 * 3600 + 3 * 60, 5 * 3600, 2 * 60, 11 * 60]
    .map(formatDurationArabic).join(' / '));
ok('seconds remaining counted',
  STRINGS.inspector.secondsRemaining(2) === '2 ثانيتان متبقيتان'
  && STRINGS.inspector.secondsRemaining(3) === '3 ثوانٍ متبقية'
  && STRINGS.inspector.secondsRemaining(58) === '58 ثانية متبقية',
  [2, 3, 58].map((s) => STRINGS.inspector.secondsRemaining(s)).join(' / '));

const faces: Array<[string, string[]]> = [
  ['src/game/inviteView.ts', ['${remainingHours} ساعة', '${remainingMinutes} دقيقة']],
  ['src/game/kingsCoin.ts', ['${playedMin} دقيقة']],
  ['src/game/mosqueView.ts', ['${next.minutesUntil} دقيقة',
    '${PRAYER_SESSION_MAX_MINUTES} دقيقة', '${PRAYER_BUFF_DURATION_MINUTES} دقيقة']],
  ['src/game/openGoals.ts', ['${hourDef.target} دقيقة', '${remainingMin} دقيقة']],
  ['src/game/saveIndicator.ts', ['} دقيقة`']],
  ['src/net/worldTypes.ts', ['${minutes} دقيقة']],
  ['src/components/BuildingInfoCard.tsx', ['${info.cycleSeconds} ثانية']],
  ['src/game/buildingInfo.ts', ['cycleSeconds} ثانية']],
  ['src/game/strings.ts', ['${hours} ساعة', '${minutes} دقيقة', '} ثانية متبقية']],
];
for (const [path, needles] of faces) {
  const src = readFileSync(path, 'utf8');
  ok(`${path} time counted`, needles.every((n) => !src.includes(n)),
    needles.filter((n) => src.includes(n)).join(' | '));
}

for (const line of [
  'كود صديق: الصندوق مفتوح، باقي 3 ساعات و5 دقائق.',
  'باب الصلاة يقفل بعد 30 دقيقة مملكة.',
  'لعبت 3/60 دقيقة.',
]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

let state = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
