// V3.1855 — XP faces printed points bare («خبرتك 2 من 100.»,
// «باقي 98 خبرة.», «مجموع خبرتك: 3.», Objectives «خبرتك: 2 / 100»)
// while the TopBar level badge (V3.1843) names points. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { levelXpUnlockView } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1855, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31855-xp-points-count-test.ts'"));

const T = Date.UTC(2026, 11, 21, 4);
const view = (xp: number, totalXp: number) => {
  const st: any = createFreshGameState(T, 4242);
  st.personalGoal = { ...st.personalGoal, xp, totalXp };
  return levelXpUnlockView(st).linesAr;
};

const lines = view(2, 3);
ok('xp dual named both sides',
  lines.includes('خبرتك 2 نقطتان من 100 نقطة.'), lines.join(' | '));
ok('remaining named', lines.includes('باقي 98 نقطة.'), lines.join(' | '));
ok('total few named',
  lines.includes('مجموع خبرتك: 3 نقاط.'), lines.join(' | '));
const lines11 = view(11, 11);
ok('xp many named',
  lines11.includes('خبرتك 11 نقطة من 100 نقطة.'), lines11.join(' | '));
ok('total many named',
  lines11.includes('مجموع خبرتك: 11 نقطة.'), lines11.join(' | '));
for (const line of [...lines, ...lines11]) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part}`, words(part) < 12, part);
  }
}

const pg = readFileSync('src/game/personalGoals.ts', 'utf8');
ok('no bare xp source', !pg.includes('خبرتك ${xp} من'));
ok('no bare remaining source', !pg.includes('باقي ${xpRemaining} خبرة'));
ok('no bare total source', !pg.includes('مجموع خبرتك: ${totalXp}'));
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('objectives xp names points', obj.includes('pointsCountAr(pg?.xp ?? 0)'));
ok('objectives no bare xp ratio', !obj.includes('خبرتك: {pg?.xp ?? 0} /'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
