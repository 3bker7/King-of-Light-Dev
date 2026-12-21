// V3.2047 — advisor panel headings printed fixed plural headers
// before every count («طلبات استثمار المواطنين (1 طلب)»,
// «عقود استثمار المواطنين (2 عقدان)») while the
// counted nouns themselves agree; headers now counted via
// countedVerbAr, matching counted headers V3.2013–V3.2046.
// Display only; no investment rule or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { countedVerbAr, requestsCountAr, contractsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2047, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32047-advisor-headings-agreement-test.ts'"));

const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('source requests header counted',
  src.includes(
    "countedVerbAr(state.landRequests.length, 'طلب استثمار المواطنين', 'طلبا استثمار المواطنين', 'طلبات استثمار المواطنين')"));
ok('source contracts header counted',
  src.includes(
    "countedVerbAr((state.investmentContracts ?? []).length, 'عقد استثمار المواطنين', 'عقدا استثمار المواطنين', 'عقود استثمار المواطنين')"));
ok('source fixed plurals gone',
  !src.includes('طلبات استثمار المواطنين ({requestsCountAr') &&
  !src.includes('عقود استثمار المواطنين ({contractsCountAr'));

const req = (n: number) =>
  `${countedVerbAr(n, 'طلب استثمار المواطنين', 'طلبا استثمار المواطنين', 'طلبات استثمار المواطنين')} (${requestsCountAr(n)})`;
const con = (n: number) =>
  `${countedVerbAr(n, 'عقد استثمار المواطنين', 'عقدا استثمار المواطنين', 'عقود استثمار المواطنين')} (${contractsCountAr(n)})`;

ok('1 singular headers',
  req(1) === 'طلب استثمار المواطنين (1 طلب)' &&
  con(1) === 'عقد استثمار المواطنين (1 عقد)',
  `${req(1)} | ${con(1)}`);
ok('2 dual headers',
  req(2) === 'طلبا استثمار المواطنين (2 طلبان)' &&
  con(2) === 'عقدا استثمار المواطنين (2 عقدان)',
  `${req(2)} | ${con(2)}`);
ok('3 plural headers kept',
  req(3) === 'طلبات استثمار المواطنين (3 طلبات)' &&
  con(3) === 'عقود استثمار المواطنين (3 عقود)',
  `${req(3)} | ${con(3)}`);
ok('11 singular headers',
  req(11) === 'طلب استثمار المواطنين (11 طلبًا)' &&
  con(11) === 'عقد استثمار المواطنين (11 عقدًا)',
  `${req(11)} | ${con(11)}`);
ok('lines under 12 words',
  [0, 1, 2, 3, 11].every((n) =>
    words(req(n)) < 12 && words(con(n)) < 12));

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
