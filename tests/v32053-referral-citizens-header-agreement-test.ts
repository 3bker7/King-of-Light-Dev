// V3.2053 — referral settings citizen line printed fixed plural
// header «مواطنوك: 11 مواطنًا» (and 1/2), while the counted noun
// itself agrees; header now counted via countedVerbAr, matching
// counted headers V3.2013–V3.2052. Display only; no referral
// reward, cap or frozen-economy number moves. (Entry provinces
// candidate was disproven live: EntryScreen is imported but
// never rendered, so that line never reaches the player.)
import { readFileSync } from 'node:fs';
import { countedVerbAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { referralView } from '../src/game/referral';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2053, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32053-referral-citizens-header-agreement-test.ts'"));

const src = readFileSync('src/game/referral.ts', 'utf8');
ok('source header counted',
  src.includes(
    "countedVerbAr(citizens, 'مواطنك', 'مواطناك', 'مواطنوك')"));
ok('source fixed plural header gone',
  !src.includes('`مواطنوك: ${citizensCountAr(citizens)}'));

const citizenLine = (citizens: number) =>
  referralView({ signedIn: false, citizens }).linesAr
    .find((l) => l.includes('مثالك الآن')) ?? '';
ok('zero plural kept',
  citizenLine(0) === 'مواطنوك: 0 مواطن — مثالك الآن 0 ذهب.',
  citizenLine(0));
ok('one singular header',
  citizenLine(1) === 'مواطنك: 1 مواطن — مثالك الآن 3 ذهب.',
  citizenLine(1));
ok('two dual header',
  citizenLine(2) === 'مواطناك: 2 مواطنان — مثالك الآن 6 ذهب.',
  citizenLine(2));
ok('three plural kept',
  citizenLine(3) === 'مواطنوك: 3 مواطنين — مثالك الآن 9 ذهب.',
  citizenLine(3));
ok('eleven singular header',
  citizenLine(11) === 'مواطنك: 11 مواطنًا — مثالك الآن 33 ذهب.',
  citizenLine(11));

const form = (n: number) =>
  countedVerbAr(n, 'مواطنك', 'مواطناك', 'مواطنوك');
ok('forms 0/1/2/3/11',
  form(0) === 'مواطنوك' && form(1) === 'مواطنك' &&
  form(2) === 'مواطناك' && form(3) === 'مواطنوك' &&
  form(11) === 'مواطنك');
ok('lines under 12 words',
  [0, 1, 2, 3, 11].every((n) => words(citizenLine(n)) < 12));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
