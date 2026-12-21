// V3.1854 — personal-goal claim refusal printed progress as a
// bare ratio («وصلت 2 من 11») while the sibling choice reason
// names the unit («الآن 2 مواطنان، والهدف 11 مواطنًا»).
// The refusal now names the same unit/scale. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1854, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31854-personal-goal-refusal-progress-count-test.ts'"));

const T = Date.UTC(2026, 11, 21, 4);
const refusal = (mutate: (st: any) => void, category: string, target: number) => {
  const st: any = createFreshGameState(T, 4242);
  mutate(st);
  st.personalGoal = {
    ...st.personalGoal,
    chosen: { category, labelAr: 'هدف', reasonAr: '', current: 0, target },
    readyClaim: false,
  };
  const out: any = gameReducer(st, { type: 'CLAIM_PERSONAL_GOAL_REWARD' });
  return out.toasts[out.toasts.length - 1]?.message ?? '';
};

const pop = refusal((st) => { st.population = 2; }, 'population', 11);
ok('citizens named dual/plural', pop.includes('وصلت 2 مواطنان، والهدف 11 مواطنًا'), pop);
const pop3 = refusal((st) => { st.population = 3; }, 'population', 11);
ok('citizens named few', pop3.includes('وصلت 3 مواطنين، والهدف 11 مواطنًا'), pop3);
const eco = refusal((st) => { st.gold = 2; }, 'economy', 500);
ok('gold named both sides', eco.includes('وصلت 2 ذهب، والهدف 500 ذهب'), eco);
const sat = refusal((st) => { st.satisfaction = 2; }, 'satisfaction', 11);
ok('scale named of 100', sat.includes('وصلت إلى 2 من 100، والهدف 11 من 100'), sat);
for (const [name, msg] of [['pop', pop], ['pop3', pop3], ['eco', eco], ['sat', sat]] as const) {
  ok(`${name} no bare ratio`, !/وصلت \d+ من\n?\d+/.test(msg), msg);
  for (const line of msg.split('\n')) {
    ok(`${name} line under 12 words: ${line}`, words(line) < 12, line);
  }
}

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('no bare refusal source', !src.includes('وصلت ${current} من'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
