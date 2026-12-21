// V3.1931 — adverbial times dual carried a redundant numeral
// («تكرر 2 مرتين», «تعثر 2 مرتين», «زاره أهله 2 مرتين»); the
// dual alone says two, as with «منذ دقيقتين» (V3.1765).
// timesObjectCountAr now prints «مرتين» at 2 and keeps the
// numeral for 1/3/11 («1 مرة», «3 مرات», «11 مرة»). Display
// only; no frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { sanitizeDailyBriefingsOnHydrate } from '../src/game/advisor';
import { timesObjectCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1931, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31931-times-dual-no-numeral-test.ts'"));

ok('dual without numeral', timesObjectCountAr(2) === 'مرتين',
  timesObjectCountAr(2));
ok('one keeps numeral', timesObjectCountAr(1) === '1 مرة',
  timesObjectCountAr(1));
ok('three keeps numeral', timesObjectCountAr(3) === '3 مرات',
  timesObjectCountAr(3));
ok('eleven keeps numeral', timesObjectCountAr(11) === '11 مرة',
  timesObjectCountAr(11));
ok('zero named', timesObjectCountAr(0) === '0 مرة',
  timesObjectCountAr(0));

const line = { severity: 'high', textAr: 'المخبز واقف: لا دقيق.', action: { type: 'none' } };
const grouped = (n: number) => sanitizeDailyBriefingsOnHydrate([
  { day: 4, read: false, events: [], missing: Array.from({ length: n }, () => line), guidance: [] },
] as never)[0].missing;

const two = grouped(2);
ok('two repeats dual alone',
  two[0]?.textAr === 'المخبز واقف: لا دقيق.\nتكرر مرتين.', two[0]?.textAr);
ok('three repeats unchanged',
  grouped(3)[0]?.textAr.endsWith('\nتكرر 3 مرات.'), grouped(3)[0]?.textAr);
ok('eleven repeats unchanged',
  grouped(11)[0]?.textAr.endsWith('\nتكرر 11 مرة.'), grouped(11)[0]?.textAr);
ok('grouped lines under 12 words',
  [two].flat().every((l) => l.textAr.split('\n').every((p) => words(p) < 12)),
  JSON.stringify(two));

const countNoun = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('helper drops dual numeral in source',
  countNoun.includes("n === 2 ? 'مرتين'"), 'dual branch missing');
ok('no redundant dual left in source faces',
  !countNoun.includes('«تكرر 2 مرتين»'), 'stale comment left');

// Predicate face keeps the nominative dual with its numeral.
const alerts = readFileSync('src/game/buildingAlerts.ts', 'utf8');
ok('predicate attempts keep nominative',
  alerts.includes('محاولات البناء الفاشلة المسجلة ${timesCountAr(retries)}'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31931 OK ${pass}/${pass}` : `v31931 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
