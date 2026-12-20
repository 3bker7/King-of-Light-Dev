// V3.1788 — the market-story solvency causes printed a fixed
// «يوم» for every cash-cover value («تغطية النقد: 2 يوم»,
// «تغطية النقد: 3 يوم»), while 2 takes the dual and 3-10 the
// plural and a fraction the singular. Now via the existing
// daysOrFractionCountAr from the countedNounAr family (V3.1689),
// on the same one-decimal rounding the face always showed.
// Display only, no number changed.
import { readFileSync } from 'node:fs';
import { createEmptyChainState } from '../src/game/chains';
import { runDailySolvencyPass } from '../src/game/insolvency';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, PrivateAd } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1788, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31788-cash-cover-days-counted-noun-test.ts'"));

// Day 10 of the month, books spent 100 => average 10/day, so the
// owner's cash alone sets the cover: 20=>2, 25=>2.5, 30=>3,
// 110=>11. A filled 500-wage seat keeps obligations above cash
// (short), equity stays positive, prev shortDays 1 => illiquid
// transition today, whose story causes carry the cover line.
const coverLineFor = (cash: number): string => {
  const state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
  const owner = state.citizens[0];
  const worker = state.citizens[1];
  const citizens = state.citizens.map((c) =>
    c.id === owner.id ? { ...c, wealth: cash } : c);
  const cube = state.cubes.find((c) => !c.themeId) ?? state.cubes[0];
  const cubes: Cube[] = state.cubes.map((c) =>
    c.id === cube.id
      ? {
          ...c, owner: 'player' as const, privateOwnerId: owner.id,
          themeId: 'farm' as const,
          privateBooks: { sales: 0, purchases: 0, wages: 100, upkeep: 0 },
          privateSolvency: {
            state: 'solvent' as const, shortDays: 1, negEquityDays: 0,
            cashCoverDays: 0, lastEquity: 0, sinceDay: 1, lastDay: 9,
          },
        }
      : c);
  const ads: PrivateAd[] = [{
    id: 'ad-cover', ownerId: owner.id, cubeId: cube.id,
    themeId: 'farm', wage: 500, filledBy: worker.id,
  }];
  const res = runDailySolvencyPass({
    citizens, cubes, privateAds: ads,
    chains: createEmptyChainState(), warehouse: state.warehouse,
    prices: state.prices,
    gold: {
      gold: state.gold, citizenWealth: 0,
      palaceOfPeople: state.palaceOfPeople,
      peoplesBank: state.peoplesBank, ledger: state.ledger,
      day: 10, citizens,
    } as never,
    day: 10, totalMonths: 0,
  });
  const entry = res.story.find((s) => s.kind === 'illiquid');
  return entry?.causes.find((l) => l.startsWith('تغطية النقد')) ?? '';
};

ok('two days dual', coverLineFor(20) === 'تغطية النقد: 2 يومان', coverLineFor(20));
ok('fraction singular', coverLineFor(25) === 'تغطية النقد: 2.5 يوم', coverLineFor(25));
ok('three days plural', coverLineFor(30) === 'تغطية النقد: 3 أيام', coverLineFor(30));
ok('eleven days singular', coverLineFor(110) === 'تغطية النقد: 11 يوم', coverLineFor(110));

const src = readFileSync('src/game/insolvency.ts', 'utf8');
ok('no fixed day face remains',
  !src.includes('fmt1(metrics.cashCoverDays)} يوم'),
  'fixed يوم face still present');
ok('face uses daysOrFractionCountAr',
  src.includes('daysOrFractionCountAr(') &&
  src.includes('metrics.cashCoverDays'));

for (const cash of [20, 25, 30, 110]) {
  const line = coverLineFor(cash);
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
