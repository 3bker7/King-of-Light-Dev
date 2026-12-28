// V3.2504 — Instinct live V3.2497: after cancelling
// placement (Escape) the tutorial text stayed on
// «حطه على علامة زرقاء» with no marks and no ring,
// because theme-chosen latches forever. Live
// activeBuildTheme now governs the choose beat:
// cancelled placement returns to choose/open, real
// placement never regresses, legacy flag law kept
// when live state is undefined.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { TUTORIAL_STEPS, tutorialBeats,
  currentTutorialBeat } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const step = (id: string) =>
  TUTORIAL_STEPS.find((s) => s.id === id)!;

ok('version at least V3.2504', Number(GAME_VERSION.replace('V3.', '')) >= 2504);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32504-cancel-placement-beat-test.ts'));

// build-menu: chose well, then cancelled (live null),
// sheet still open on food -> back to choose card.
const flags = ['build-opened:food', 'theme-chosen:well',
  'build-used'];
const cancelled = tutorialBeats(step('build-menu'), [],
  flags, 1, false, 'food', null);
ok('cancel returns to choose beat',
  currentTutorialBeat(cancelled)?.id === 'choose');
ok('cancel text names the card again',
  currentTutorialBeat(cancelled)?.labelAr ===
    'اختر بطاقة بئر ماء');
// Sheet also closed -> back to open door, ringable.
const closed = tutorialBeats(step('build-menu'), [],
  flags, 1, false, null, null);
ok('cancel + sheet closed returns to open',
  currentTutorialBeat(closed)?.id === 'open');
// Still placing the well -> place beat, mark theme well.
const placing = tutorialBeats(step('build-menu'), [],
  flags, 1, false, 'food', 'well');
ok('placing well stays place beat',
  currentTutorialBeat(placing)?.id === 'place' &&
  currentTutorialBeat(placing)?.target.kind === 'place' &&
  (currentTutorialBeat(placing)?.target as
    { theme: string }).theme === 'well');
// Freedom: placing a different building counts, and
// the fly/mark target follows the live theme.
const other = tutorialBeats(step('build-menu'), [],
  flags, 1, false, 'food', 'house');
ok('placing other building place theme follows live',
  currentTutorialBeat(other)?.id === 'place' &&
  (currentTutorialBeat(other)?.target as
    { theme: string }).theme === 'house');
// Placed for real: never regresses on cancel state.
const placed = tutorialBeats(step('build-menu'),
  ['well'], [...flags, 'build-placed'], 1, false,
  null, null);
ok('placed never regresses',
  currentTutorialBeat(placed) === null);
// Legacy caller (live undefined): flag law unchanged.
const legacy = tutorialBeats(step('build-menu'), [],
  flags, 1, false, 'food');
ok('legacy flag law kept',
  currentTutorialBeat(legacy)?.id === 'place');

// Generic theme step (water-well): cancel regresses,
// placing an unrelated theme does not fake chosen.
const wellFlags = ['theme-chosen:well'];
ok('theme step cancel returns to choose/open',
  currentTutorialBeat(tutorialBeats(step('water-well'),
    [], wellFlags, 1, false, 'food', null))?.id ===
    'choose');
ok('theme step unrelated placing not chosen',
  currentTutorialBeat(tutorialBeats(step('water-well'),
    [], wellFlags, 1, false, 'food', 'house'))?.id ===
    'choose');
ok('theme step placing well is place',
  currentTutorialBeat(tutorialBeats(step('water-well'),
    [], wellFlags, 1, false, 'food', 'well'))?.id ===
    'place');

// Bread chain: missing wheat_farm chosen then
// cancelled -> choose again, not place on no marks.
const chain = tutorialBeats(step('chain-build'), [],
  ['theme-chosen:wheat_farm'], 1, false, 'food', null);
ok('chain cancel returns to choose',
  currentTutorialBeat(chain)?.id === 'choose');
const chainPlacing = tutorialBeats(step('chain-build'),
  [], ['theme-chosen:wheat_farm'], 1, false, 'food',
  'wheat_farm');
ok('chain placing missing link is place',
  currentTutorialBeat(chainPlacing)?.id === 'place');

// Wiring: App passes live theme, overlay forwards it.
ok('app passes activeBuildTheme to overlay',
  read('src/App.tsx').includes(
    'activeBuildTheme={activeBuildTheme}\n' +
    '        markKind={placementMarkKind}\n' +
    '        getMarkRect'));
ok('overlay forwards live theme to beats',
  read('src/components/TutorialOverlay.tsx')
    .includes('openBuildCategory, activeBuildTheme, markKind)'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
