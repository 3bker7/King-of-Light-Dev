// V3.1756 — citizen decision evidence printed a fixed
// counted noun for every opinion change: «+3 نقطة»,
// «-2 نقطة», while 3-10 take the plural and the dual in
// amount position is «نقطتين». Now via countedNounAr
// family (V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { latestDecisionEvidence } from '../src/game/decisionEvidence';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1756, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31756-decision-points-counted-noun-test.ts'"));

for (const [outcome, expected] of [
  [1, 'تغيّر رأيه في الملك +1 نقطة'],
  [2, 'تغيّر رأيه في الملك +2 نقطتين'],
  [3, 'تغيّر رأيه في الملك +3 نقاط'],
  [4, 'تغيّر رأيه في الملك +4 نقاط'],
  [-1, 'تغيّر رأيه في الملك -1 نقطة'],
  [-2, 'تغيّر رأيه في الملك -2 نقطتين'],
  [-3, 'تغيّر رأيه في الملك -3 نقاط'],
  [-4, 'تغيّر رأيه في الملك -4 نقاط'],
  [11, 'تغيّر رأيه في الملك +11 نقطة'],
] as const) {
  const view = latestDecisionEvidence(
    [{ citizenId: 1, month: 3, action: 'mood_opinion', factors: [], outcome }] as never,
    1,
  );
  ok(`points ${outcome} counted`, view?.outcomeAr === expected,
    view?.outcomeAr ?? '');
  ok(`points ${outcome} under 12 words`,
    words(view?.outcomeAr ?? '') < 12, view?.outcomeAr ?? '');
}

const src = readFileSync('src/game/decisionEvidence.ts', 'utf8');
ok('no fixed point noun left',
  !src.includes('${record.outcome} نقطة'));
ok('decision evidence uses counted helper',
  src.includes('pointsObjectCountAr('));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
