// V3.1421 — tutorial practice must count only the player's own
// working building: App passed every cube theme, so a
// maintenance-stopped well (or a neutral village shop) finished
// «ابنِ بئرًا شغالًا» and paid the grant with nothing working.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1421, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31421-tutorial-practice-working-test.ts'"));

const tut: any = await import('../src/game/tutorial');
ok('practice themes helper exists',
  typeof tut.practiceBuildingThemes === 'function');

let cubeId = 0;
const cube = (owner: string, themeId: any, secondThemeId: any = null,
  degraded = false) => ({ id: ++cubeId, owner, themeId, secondThemeId, degraded });
const themes = typeof tut.practiceBuildingThemes === 'function'
  ? tut.practiceBuildingThemes([
      cube('player', 'well', null, true),       // stopped: no count
      cube('neutral', 'shop'),                  // not player's
      cube('bank', 'house'),                    // not player's
      cube('player', null, 'clinic'),           // second half counts
      cube('player', 'school', 'house', true),  // stopped both halves
    ], 10, []) : [];
ok('degraded well not counted', !themes.includes('well'), themes.join(','));
ok('neutral shop not counted', !themes.includes('shop'));
ok('bank house not counted', !themes.includes('house'));
ok('working second half counts', themes.includes('clinic'));
ok('degraded school not counted', !themes.includes('school'));

const well = tut.TUTORIAL_STEPS.find((s: any) => s.id === 'water-well');
ok('stopped well does not finish step',
  !tut.practiceDone(well, themes));
ok('working well finishes step',
  tut.practiceDone(well, ['well']));

const app = readFileSync('src/App.tsx', 'utf8');
ok('app feeds filtered themes',
  app.includes('practiceBuildingThemes(state.cubes, state.population, state.citizens)'));
ok('app no raw all-cube themes',
  !app.includes('buildingThemes={state.cubes'));

// Reward once forever; simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'water-well' } as any);
ok('press grants light gold', claimed.gold === s.gold + well.rewardGold);
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'water-well' } as any);
ok('never re-grants', again.gold === claimed.gold);
let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
