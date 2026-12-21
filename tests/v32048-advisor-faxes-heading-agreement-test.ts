// V3.2048 — advisor fax-tab heading printed fixed plural header
// «برقيات الدواوين وتحليل المستشار (1 برقية)» / «(2 برقيتان)» /
// «(11 برقية)» while the counted noun itself agrees; header now
// counted via countedVerbAr, matching counted headers
// V3.2013–V3.2047. Display only; no fax rule or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { countedVerbAr, faxesCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2048, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32048-advisor-faxes-heading-agreement-test.ts'"));

const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('source faxes header counted',
  src.includes(
    "countedVerbAr(state.officeFaxes.length, 'برقية الدواوين وتحليل المستشار', 'برقيتا الدواوين وتحليل المستشار', 'برقيات الدواوين وتحليل المستشار')"));
ok('source fixed plural gone',
  !src.includes('برقيات الدواوين وتحليل المستشار ({faxesCountAr'));

const head = (n: number) =>
  `${countedVerbAr(n, 'برقية الدواوين وتحليل المستشار', 'برقيتا الدواوين وتحليل المستشار', 'برقيات الدواوين وتحليل المستشار')} (${faxesCountAr(n)})`;

ok('0 plural header kept',
  head(0) === 'برقيات الدواوين وتحليل المستشار (0 برقية)', head(0));
ok('1 singular header',
  head(1) === 'برقية الدواوين وتحليل المستشار (1 برقية)', head(1));
ok('2 dual header',
  head(2) === 'برقيتا الدواوين وتحليل المستشار (2 برقيتان)', head(2));
ok('3 plural header kept',
  head(3) === 'برقيات الدواوين وتحليل المستشار (3 برقيات)', head(3));
ok('11 singular header',
  head(11) === 'برقية الدواوين وتحليل المستشار (11 برقية)', head(11));
ok('lines under 12 words',
  [0, 1, 2, 3, 11].every((n) => words(head(n)) < 12));

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
