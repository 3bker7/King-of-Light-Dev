// V3.1776 — the 50000 monthly-goal reward lines printed bare
// numbers with no units («الجائزة: 5 و45 و2 ماستان.»), while the
// engine pays 5 coins + 45 gold per citizen + 2 diamonds and the
// sibling 35000 line names its units. Display only, no reward
// number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { monthlyRewardsView, openGoalLines } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1776, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31776-monthly-reward-unit-face-test.ts'"));

const WANT = 'الجائزة: 5 عملات و45 ذهبًا/مواطن و2 ماستان.';
const now = 1_700_000_000_000;
const faces: string[] = [];

const open = openGoalLines(undefined, 0);
faces.push(...open);
ok('open goals reward names units', open.includes(WANT),
  open.filter((l) => l.includes('الجائزة')).join(' | '));
ok('open goals no bare reward numbers',
  !open.some((l) => l.includes('5 و45')));

const monthly = monthlyRewardsView(undefined, 0, now).linesAr;
faces.push(...monthly);
ok('monthly rewards reward names units', monthly.includes(WANT),
  monthly.filter((l) => l.includes('الجائزة')).join(' | '));
ok('monthly rewards no bare reward numbers',
  !monthly.some((l) => l.includes('5 و45')));

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('source has no bare reward line', !src.includes('الجائزة: 5 و45'));
ok('source names units twice',
  src.split(WANT.replace('2 ماستان', '${diamondsCountAr(2)}')).length - 1 === 2);
ok('engine reward numbers unchanged',
  src.includes('reward.coins += 5; reward.goldPerCitizen += 45; reward.diamonds += 2;'));

ok('faces under 12 words', faces.every((l) => words(l) < 12),
  faces.filter((l) => words(l) >= 12).join(' | '));

const base: any = createFreshGameState(now, 4242);
let sim: any = base;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31776 OK ${pass}/${pass}` : `v31776 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
