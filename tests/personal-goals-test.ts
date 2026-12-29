// Infinite optional personal levels (احمد, 2026-12-09): goals rotate
// across every real system, adapt to the kingdom, never lock free play.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import {
  PERSONAL_GOAL_CATEGORIES,
  personalGoalChoices,
  personalGoalMetric,
  sanitizePersonalGoalState,
} from '../src/game/personalGoals';
import { serializeGameState } from '../src/game/save';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);

// Choices cover many systems over rotation, not one kind.
const seen = new Set<string>();
for (let level = 1; level <= 12; level++) {
  const s: GameState = {
    ...fresh,
    personalGoal: { level, chosen: null, deferred: false, history: [], completed: level - 1 },
  };
  for (const c of personalGoalChoices(s)) seen.add(c.category);
}
check('choices rotate across all real systems',
  PERSONAL_GOAL_CATEGORIES.every((c) => seen.has(c)),
  [...seen].join(','));
check('at least 11 goal systems exist', PERSONAL_GOAL_CATEGORIES.length >= 11);

// Every choice is tied to a real current number and an adaptive target.
const choices = personalGoalChoices(fresh);
check('four choices offered', choices.length === 4, String(choices.length));
check('every choice has real current/target/reason',
  choices.every((c) => c.current === personalGoalMetric(fresh, c.category)
    && c.target > c.current && c.labelAr.length > 3 && c.reasonAr.length > 3),
  JSON.stringify(choices));

// Two different kingdoms get different adaptive targets for same category.
const rich: GameState = { ...fresh, gold: fresh.gold + 5000, population: fresh.population + 80 };
const econFresh = personalGoalChoices({ ...fresh, personalGoal: { level: 3, chosen: null, deferred: false, history: [], completed: 2 } });
const econRich = personalGoalChoices({ ...rich, personalGoal: { level: 3, chosen: null, deferred: false, history: [], completed: 2 } });
check('targets adapt to kingdom numbers',
  JSON.stringify(econFresh.map((c) => c.target)) !== JSON.stringify(econRich.map((c) => c.target)));

// Choose, change, defer: free play never locks, no punishment.
let s = gameReducer(fresh, { type: 'CHOOSE_PERSONAL_GOAL', category: choices[0].category });
check('player chooses a personal goal', s.personalGoal?.chosen?.category === choices[0].category);
const other = choices.find((c) => c.category !== choices[0].category)!;
s = gameReducer(s, { type: 'CHOOSE_PERSONAL_GOAL', category: other.category });
check('player changes goal freely', s.personalGoal?.chosen?.category === other.category);
s = gameReducer(s, { type: 'DEFER_PERSONAL_GOAL' });
check('player defers without penalty', s.personalGoal?.chosen === null && s.personalGoal?.deferred === true
  && s.gold === fresh.gold);

// Completion advances beyond any cap: level 99 -> 100 -> choices still exist.
let high: GameState = {
  ...fresh,
  personalGoal: { level: 99, chosen: null, deferred: false, history: [], completed: 98 },
};
const highChoice = personalGoalChoices(high).find((c) => c.category === 'economy')
  ?? personalGoalChoices(high)[0];
high = gameReducer(high, { type: 'CHOOSE_PERSONAL_GOAL', category: highChoice.category });
const target = high.personalGoal!.chosen!.target;
high = { ...high, gold: target + 1000, satisfaction: 100, reputation: 100, population: target + 1000 };
high = gameReducer(high, { type: 'TOGGLE_MUTE' });
check('completion waits manual claim', high.personalGoal?.level === 99
  && high.personalGoal?.readyClaim === true, JSON.stringify(high.personalGoal));
high = gameReducer(high, { type: 'CLAIM_PERSONAL_GOAL_REWARD' });
check('claim opens next infinite level', high.personalGoal?.level === 99 && (high.personalGoal?.xp ?? 0) > 0
  && high.personalGoal?.chosen === null, JSON.stringify(high.personalGoal));
check('choices still generated at high level', personalGoalChoices(high).length === 4);

// Save/load compatible and forged values bounded.
const saved = serializeGameState(high, 1_700_000_100_000);
const loaded = hydrateGameState(saved);
check('personal level survives save/load', loaded.personalGoal?.level === 99);
const forged = sanitizePersonalGoalState({
  level: 1e12, completed: 1e12, deferred: 'yes',
  chosen: { category: 'economy', target: 1e12, baseline: -5, labelAr: 'x'.repeat(500) },
  history: Array.from({ length: 500 }, () => 'economy'),
});
check('forged save bounded', !!forged && forged.level <= 100000 && forged.history.length <= 24
  && (forged.chosen?.target ?? 0) <= 1e9, JSON.stringify(forged));

// Interest weights learn gradually; suggestions follow the player.
let learner = gameReducer(fresh, { type: 'CHOOSE_PERSONAL_GOAL', category: choices[0].category });
check('interest weight rises on choose',
  (learner.personalGoal?.interests?.[choices[0].category] ?? 0) === 2);
check('chosen goal carries state snapshot month',
  learner.personalGoal?.chosenMonth === fresh.totalMonths
  && learner.personalGoal?.chosen?.current === choices[0].current);
learner = gameReducer(learner, { type: 'DEFER_PERSONAL_GOAL' });
check('defer lowers interest, no punishment',
  (learner.personalGoal?.interests?.[choices[0].category] ?? 0) === 1
  && learner.gold === fresh.gold);
const tradeFan: GameState = { ...fresh, personalGoal: { level: 1, chosen: null, deferred: false, history: [], completed: 0, interests: { trade: 10 } } };
check('suggestions differ by player interest',
  personalGoalChoices(tradeFan)[0].category === 'trade');
const recentDone: GameState = { ...fresh, personalGoal: { level: 5, chosen: null, deferred: false, history: ['food', 'housing', 'work', 'economy', 'trade', 'welfare'], completed: 4 } };
check('no unjustified repeat of recent systems',
  personalGoalChoices(recentDone).every((c) => !recentDone.personalGoal!.history.includes(c.category)));
let ignorer = fresh;
for (let i = 0; i < 5; i++) ignorer = gameReducer(ignorer, { type: 'DEFER_PERSONAL_GOAL' });
check('ignoring every goal never stops play',
  ignorer.personalGoal?.level === 1 && personalGoalChoices(ignorer).length === 4);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
