// V3.1857 — main-objective progress in Objectives printed a bare
// ratio («2 / 25 · 8%») for food/satisfaction/population/lands/gold
// while sibling goal faces name the counted noun. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { objectiveDisplay, objectiveProgressAr } from '../src/game/objectiveDisplay';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1857, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31857-main-objective-progress-count-test.ts'"));

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const disp = (s: GameState, id: string) =>
  objectiveDisplay(s, s.objectives.find((o) => o.id === id)!).progressText;

// Population: dual/plural/many citizens named on both sides.
for (const [pop, want] of [
  [2, '2 مواطنان من 25 مواطنًا'],
  [3, '3 مواطنين من 25 مواطنًا'],
  [11, '11 مواطنًا من 25 مواطنًا'],
] as const) {
  const got = disp({ ...fresh, population: pop }, 'reach_25_pop');
  ok(`pop named: ${want}`, got === want, got ?? 'null');
  ok(`line under 12 words: ${got}`, !!got && words(got) < 12, got ?? 'null');
}

// Satisfaction: of-100 scale named, target named.
{
  const got = disp({ ...fresh, satisfaction: 2 }, 'reach_60_satisfaction');
  ok('satisfaction scale named',
    got === 'رضاك 2 من 100، والهدف 60 من 100', got ?? 'null');
  ok('satisfaction line under 12 words', !!got && words(got) < 12, got ?? 'null');
}

// Gold: gold named both sides, half gold as silver, never bare fraction.
for (const [gold, want] of [
  [2, '2 ذهب من 200 ذهب'],
  [2.5, '2 ذهب و50 فضة من 200 ذهب'],
] as const) {
  const got = disp({ ...fresh, gold }, 'hold_200_gold');
  ok(`gold named: ${want}`, got === want, got ?? 'null');
  ok(`line under 12 words: ${got}`, !!got && words(got) < 12, got ?? 'null');
}

// Lands: owned lands counted (cubes are lands on the player's face).
{
  const cubes = fresh.cubes.map((c, i) => ({ ...c, owner: i < 2 ? 'player' as const : 'neutral' as const }));
  const got = disp({ ...fresh, cubes }, 'own_15_cubes');
  ok('lands named', got === '2 أرضان من 15 أرضًا', got ?? 'null');
  ok('lands line under 12 words', !!got && words(got) < 12, got ?? 'null');
}

// Food: reachable food units named on both sides (formatter is the
// exact face objectiveDisplay renders; farm-placement construction
// is broken on the V3.1856 base, objective-display-test identical).
for (const [value, want] of [
  [2, 'طعامك 2 وحدتان من 150 وحدة'],
  [100, 'طعامك 100 وحدة من 150 وحدة'],
] as const) {
  const got = objectiveProgressAr('hold_30_food', value, 150);
  ok(`food units named: ${want}`, got === want, got ?? 'null');
  ok(`food line under 12 words: ${got}`, !!got && words(got) < 12, got ?? 'null');
}

const src = readFileSync('src/game/objectiveDisplay.ts', 'utf8');
ok('no bare ratio progressText', !src.includes('`${fmt(m.value)} / ${m.target}`'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
