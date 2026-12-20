// V3.1449 — a claimed tutorial gift stays claimed across a
// reload. The claim lived only in memory: serializeGameState
// never wrote tutorialClaimed and hydrate never restored it,
// so after every reload the guide replay / restart paid the
// same light gold again, against «once per step forever».
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer, hydrateGameState } =
  await import('../src/game/gameState');
const { serializeGameState } = await import('../src/game/save');
const { stampSaveIntegrity } = await import('../src/game/saveIntegrity');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1449, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31449-tutorial-claimed-save-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const claimed: any = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'water-well' } as any);
ok('gift paid once by press', claimed.gold === s.gold + 2,
  `${s.gold} -> ${claimed.gold}`);
ok('claim recorded in memory',
  (claimed.tutorialClaimed ?? []).includes('water-well'));

const save: any = serializeGameState(claimed, 1_700_000_000_000);
ok('claim written into the save',
  Array.isArray(save.tutorialClaimed) &&
  save.tutorialClaimed.includes('water-well'),
  JSON.stringify(save.tutorialClaimed));

const back: any = hydrateGameState(save);
ok('claim restored after reload',
  (back.tutorialClaimed ?? []).includes('water-well'),
  JSON.stringify(back.tutorialClaimed));
const again: any = gameReducer(back,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'water-well' } as any);
ok('no second gift after reload', again.gold === back.gold,
  `${back.gold} -> ${again.gold}`);

// A forged save cannot invent claims or duplicates.
const forged: any = hydrateGameState(stampSaveIntegrity({ ...save,
  tutorialClaimed: ['water-well', 'water-well', 'no-such-step', 7] }));
ok('forged claims cleaned to real steps once',
  JSON.stringify(forged.tutorialClaimed) === '["water-well"]',
  JSON.stringify(forged.tutorialClaimed));

// An unclaimed save stays without the field (legacy identical).
const plain: any = serializeGameState(s, 1_700_000_000_000);
ok('unclaimed save carries no claim field',
  !('tutorialClaimed' in plain));

let sim: any = back;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
