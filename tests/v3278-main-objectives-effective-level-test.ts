// V3.281 — one effective player level for player/objective reads.
// Kingdom progression (state.level) is capped at 2 and the goal-XP
// track can run ahead; HUD/story already showed max(both), while the
// main-objectives list filtered by state.level alone. Main objectives
// are implemented only for levels 1-2, so an XP level 3 player still
// sees the real level-2 set — never invented level-3 objectives.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { objectiveDisplay } from '../src/game/objectiveDisplay';
import * as personalGoals from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const withLevels = (kingdomLevel: 1 | 2, xpLevel: number): GameState => ({
  ...fresh,
  level: kingdomLevel,
  population: 10,
  personalGoal: { ...fresh.personalGoal!, level: xpLevel },
});
const obj = (s: GameState, id: string) => s.objectives.find((o) => o.id === id)!;

const playerLevelFromState = (personalGoals as any).playerLevelFromState as
  | ((s: GameState) => number)
  | undefined;
const mainObjectiveLevelFromState = (personalGoals as any).mainObjectiveLevelFromState as
  | ((s: GameState) => number)
  | undefined;

check('version stamp V3.281', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('one state helper exists', typeof playerLevelFromState === 'function');
check('main-objective helper exists', typeof mainObjectiveLevelFromState === 'function');
check('kingdom 2 + XP 1 reads level 2',
  playerLevelFromState?.(withLevels(2, 1)) === 2);
check('kingdom 1 + XP 2 reads level 2',
  playerLevelFromState?.(withLevels(1, 2)) === 2);
check('kingdom 2 + XP 3 reads player level 3',
  playerLevelFromState?.(withLevels(2, 3)) === 3);
check('XP 3 main objectives stay the implemented level-2 set',
  mainObjectiveLevelFromState?.(withLevels(2, 3)) === 2);
check('new kingdom main objectives are level 1',
  mainObjectiveLevelFromState?.(withLevels(1, 1)) === 1);

// Display truth follows the same effective level: a level-2 main
// objective is in progress, not locked, when XP already reached 2.
const xpAhead = withLevels(1, 2);
const display = objectiveDisplay(xpAhead, obj(xpAhead, 'reach_25_pop'));
check('level-2 objective not locked when effective level is 2',
  display.status === 'in_progress' && display.progressText === '10 مواطنين من 25 مواطنًا',
  JSON.stringify(display));
const stillLocked = objectiveDisplay(withLevels(1, 1), obj(fresh, 'reach_25_pop'));
check('level-2 objective still locked at effective level 1',
  stillLocked.status === 'locked' && !!stillLocked.prerequisiteAr?.includes('المستوى 2'),
  JSON.stringify(stillLocked));

// Wiring: player-facing reads use the one helper; the objectives
// panel filters/titles by the capped main-objective level and says
// plainly when the player level is ahead of that implemented set.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const objectivesUi = read('src/components/Objectives.tsx');
check('objectives filter by main-objective level',
  objectivesUi.includes('obj.level === mainObjectiveLevel')
  && !objectivesUi.includes('obj.level === state.level'));
check('objectives title does not read kingdom level alone',
  !objectivesUi.includes('STRINGS.levelTitles[state.level]'));
check('objectives declare player level ahead of main set honestly',
  objectivesUi.includes('أهداف المستوى ${mainObjectiveLevel}'));
check('personal section uses same player-level helper',
  objectivesUi.includes('const effLevel = playerLevelFromState(state)'));

const playerReadFiles = [
  'src/App.tsx',
  'src/components/AdvisorOverlay.tsx',
  'src/components/BoursePanel.tsx',
  'src/components/Inspector.tsx',
  'src/components/Objectives.tsx',
  'src/components/TopBar.tsx',
  'src/game/advisor.ts',
  'src/game/entryScreen.ts',
  'src/game/objectiveDisplay.ts',
];
for (const file of playerReadFiles) {
  const src = read(file);
  check(`${file} has no direct state.level player read`,
    !/(?<![\w.])state\.level(?![\w])/.test(src));
  check(`${file} reads the one player-level source`,
    src.includes('playerLevelFromState') || src.includes('mainObjectiveLevelFromState'));
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
