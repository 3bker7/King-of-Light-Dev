// V3.1744 — palace offices face printed a fixed counted
// noun for every count: «16 مواطن», «3 باحث», «(3 سنة)»,
// «انتظار 3 شهر», «3 مقعد شاغر · 3 منتظر», «3 أبناء»,
// «3 أعزب/عزباء», «3 عقد», «3 قيد», «3 إعلان», while
// 3-10 takes the plural, 2 the dual and 11-99 accusative
// singular. Now via citizens/seekers/years/months/
// vacantSeats/waiters/sons/singles/contracts/records/ads
// CountAr (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1744, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31744-palace-offices-counted-noun-test.ts'"));

const waitersCountAr = (countNoun as any).waitersCountAr as
  ((n: number) => string) | undefined;
const sonsCountAr = (countNoun as any).sonsCountAr as
  ((n: number) => string) | undefined;
const singlesCountAr = (countNoun as any).singlesCountAr as
  ((n: number) => string) | undefined;
const adsCountAr = (countNoun as any).adsCountAr as
  ((n: number) => string) | undefined;
ok('palace helpers exist',
  [waitersCountAr, sonsCountAr, singlesCountAr, adsCountAr]
    .every((f) => typeof f === 'function'));
if (waitersCountAr && sonsCountAr && singlesCountAr && adsCountAr) {
  ok('waiter forms',
    waitersCountAr(1) === '1 منتظر' && waitersCountAr(2) === '2 منتظران'
    && waitersCountAr(3) === '3 منتظرين' && waitersCountAr(11) === '11 منتظرًا',
    [1, 2, 3, 11].map(waitersCountAr).join(' / '));
  ok('son forms',
    sonsCountAr(1) === '1 ابن' && sonsCountAr(2) === '2 ابنان'
    && sonsCountAr(3) === '3 أبناء' && sonsCountAr(11) === '11 ابنًا',
    [1, 2, 3, 11].map(sonsCountAr).join(' / '));
  ok('single forms',
    singlesCountAr(1) === '1 أعزب/عزباء'
    && singlesCountAr(2) === '2 أعزبان/عزباوان'
    && singlesCountAr(3) === '3 عزّاب/عازبات'
    && singlesCountAr(11) === '11 أعزبًا/عزباءً',
    [1, 2, 3, 11].map(singlesCountAr).join(' / '));
  ok('ad forms',
    adsCountAr(1) === '1 إعلان' && adsCountAr(2) === '2 إعلانان'
    && adsCountAr(3) === '3 إعلانات' && adsCountAr(11) === '11 إعلانًا',
    [1, 2, 3, 11].map(adsCountAr).join(' / '));
}
ok('existing palace forms',
  countNoun.citizensCountAr(3) === '3 مواطنين'
  && countNoun.seekersCountAr(3) === '3 باحثين'
  && countNoun.yearsCountAr(3) === '3 سنوات'
  && countNoun.monthsCountAr(3) === '3 أشهر'
  && countNoun.vacantSeatsCountAr(3) === '3 مقاعد شاغرة'
  && countNoun.contractsCountAr(3) === '3 عقود'
  && countNoun.recordsCountAr(3) === '3 قيود');

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const needles = [
  '{citizens.length} مواطن', '{activeCvs.length} باحث',
  '({age} سنة)', '({rec.ageAtDeath} سنة)',
  '({rec.ageAtDeparture} سنة)',
  'انتظار {cv.waitingMonths} شهر',
  'انتظار {item.waitingMonths} شهر',
  '{line.vacant} مقعد شاغر', '{line.waiters} منتظر',
  '${item.children} أبناء',
  '{marriageView.withPossiblePartner} أعزب/عزباء',
  '{thisMonthMarriages.length} عقد',
  '{visaHistory.length} قيد', '{eternalRecord.length} قيد',
  '{departureRecord.length} قيد',
  '{state.privateAds.length} إعلان',
];
ok('palace face counted', needles.every((n) => !src.includes(n)),
  needles.filter((n) => src.includes(n)).join(' | '));
ok('palace face uses helpers',
  ['citizensCountAr(citizens.length)', 'seekersCountAr(activeCvs.length)',
    'yearsCountAr(age)', 'monthsCountAr(cv.waitingMonths)',
    'vacantSeatsCountAr(line.vacant)', 'waitersCountAr(line.waiters)',
    'sonsCountAr(item.children)',
    'singlesCountAr(marriageView.withPossiblePartner)',
    'contractsCountAr(thisMonthMarriages.length)',
    'recordsCountAr(visaHistory.length)',
    'recordsCountAr(eternalRecord.length)',
    'recordsCountAr(departureRecord.length)',
    'adsCountAr(state.privateAds.length)',
  ].every((n) => src.includes(n)));

for (const line of [
  'الشهر 12 · 16 مواطنًا',
  '3 مقاعد شاغرة · 3 منتظرين',
  'اللي ليهم شريك ممكن حالياً 3 عزّاب/عازبات',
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
