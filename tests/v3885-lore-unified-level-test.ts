// V3.885 — ChatGPT audit V3.884: deriveLoreChapters read the
// XP level (personalGoal.level) alone, while HUD, entry story,
// bourse and advisor read the unified playerLevelFromState.
// A player who reached kingdom level 2 via main objectives
// (state.level=2, personalGoal.level=1) saw the advisor lore
// line «مقفل — يفتح عند المستوى 2 (مستواك 1)» while the bar
// and entry story already treated him as level 2.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveLoreChapters } from '../src/game/ingobiaLore';
import { playerLevelFromState } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const base = createFreshGameState(1767225600000, 11, createSeededRng(11));
const pg = (level: number) => ({
  level, chosen: null, deferred: false, history: [], completed: 0,
});

// Kingdom level ahead of XP level (main-objectives path).
const kingdomAhead = { ...base, level: 2, personalGoal: pg(1) };
check(playerLevelFromState(kingdomAhead) === 2,
  'unified level is 2 when kingdom level is 2');
const chK = deriveLoreChapters(kingdomAhead);
check(!chK[1].locked && chK[1].pages.length === 7,
  'chapter 1 part 2 open at kingdom level 2', chK[1].lockAr);
check(chK[2].locked && chK[2].lockAr.includes('مستواك 2'),
  'chapter 3 lock names unified level 2', chK[2].lockAr);

// XP level ahead of kingdom level (goal-claim path) still opens.
const xpAhead = { ...base, level: 1, personalGoal: pg(3) };
const chX = deriveLoreChapters(xpAhead);
check(!chX[1].locked && !chX[2].locked,
  'chapters open at XP level 3', chX[2].lockAr);

// Controls: true level 1 keeps part 2 locked, no text leak.
const lvl1 = { ...base, level: 1, personalGoal: pg(1) };
const ch1 = deriveLoreChapters(lvl1);
check(ch1[1].locked && ch1[1].pages.length === 0 &&
  ch1[1].lockAr.includes('مستواك 1'),
  'part 2 locked at true level 1', ch1[1].lockAr);

check(Number(GAME_VERSION.replace('V3.', '')) >= 885, 'version at least V3.885', GAME_VERSION);

console.log(`\n==== V3.885 LORE UNIFIED LEVEL: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
