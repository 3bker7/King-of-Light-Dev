// V3.1941 — the market-story solvency causes printed the
// consecutive-day counters bare («أيام قصور متتالية: 2»,
// «أيام صافٍ سالب متتالية: 3»), while the sibling cash-cover
// cause in the same block names its days via the countedNounAr
// family (V3.1689, V3.1788). Both counters now name their days
// via daysCountAr. Display only; no solvency threshold, counter,
// or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createEmptyChainState } from '../src/game/chains';
import { daysCountAr } from '../src/game/countNounAr';
import { runDailySolvencyPass } from '../src/game/insolvency';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, PrivateAd } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1941, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31941-insolvency-cause-days-counted-noun-test.ts'"));

// One private farm business through the real daily pass.
// Illiquid: cash 20 under a filled 500-wage seat (short), equity
// positive, prev shortDays 1 => illiquid transition today.
// Insolvent: cash 0, recorded unpaid wages 100 (equity negative),
// prev negEquityDays 2 => insolvent transition today.
const causeLineFor = (kind: 'illiquid' | 'insolvent'): string => {
  const state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
  const owner = state.citizens[0];
  const worker = state.citizens[1];
  const citizens = state.citizens.map((c) =>
    c.id === owner.id
      ? { ...c, wealth: kind === 'illiquid' ? 20 : 0, wageSilver: 0 }
      : c);
  const cube = state.cubes.find((c) => !c.themeId) ?? state.cubes[0];
  const cubes: Cube[] = state.cubes.map((c) =>
    c.id === cube.id
      ? {
          ...c, owner: 'player' as const, privateOwnerId: owner.id,
          themeId: 'farm' as const,
          privateBooks: { sales: 0, purchases: 0, wages: 100, upkeep: 0 },
          privateSolvency: {
            state: (kind === 'illiquid' ? 'solvent' : 'illiquid') as const,
            shortDays: kind === 'illiquid' ? 1 : 0,
            negEquityDays: kind === 'illiquid' ? 0 : 2,
            cashCoverDays: 0, lastEquity: 0, sinceDay: 1, lastDay: 9,
          },
        }
      : c);
  const ads: PrivateAd[] = kind === 'illiquid'
    ? [{
        id: 'ad-short', ownerId: owner.id, cubeId: cube.id,
        themeId: 'farm', wage: 500, filledBy: worker.id,
      }]
    : [{
        id: 'ad-debt', ownerId: owner.id, cubeId: cube.id,
        themeId: 'farm', wage: 0, filledBy: null,
        unpaidWage: 100, unpaidWorkerId: worker.id,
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
  const entry = res.story.find((s) => s.kind === kind);
  const prefix = kind === 'illiquid' ? 'أيام قصور' : 'أيام صافٍ';
  return entry?.causes.find((l) => l.startsWith(prefix)) ?? '';
};

const illiquidLine = causeLineFor('illiquid');
ok('short days named dual',
  illiquidLine === 'أيام قصور متتالية: 2 يومان', illiquidLine);
const insolventLine = causeLineFor('insolvent');
ok('negative-equity days named plural',
  insolventLine === 'أيام صافٍ سالب متتالية: 3 أيام', insolventLine);

// The helper forms the face relies on (1/11 never reach the
// transition face, but the family forms stay pinned).
ok('day forms 1/2/3/11',
  daysCountAr(1) === '1 يوم' && daysCountAr(2) === '2 يومان' &&
  daysCountAr(3) === '3 أيام' && daysCountAr(11) === '11 يوم');

const src = readFileSync('src/game/insolvency.ts', 'utf8');
ok('no bare short-days template left',
  !src.includes('أيام قصور متتالية: ${record.shortDays}'));
ok('no bare neg-equity-days template left',
  !src.includes('أيام صافٍ سالب متتالية: ${record.negEquityDays}'));
ok('face uses daysCountAr',
  src.includes('daysCountAr(record.shortDays)') &&
  src.includes('daysCountAr(record.negEquityDays)'));

for (const line of [illiquidLine, insolventLine]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31941 OK ${pass}/${pass}` : `v31941 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
