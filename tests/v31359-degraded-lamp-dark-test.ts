// V3.1359 — a built lamp post stopped for unpaid upkeep
// (degraded) still lit its street: computeStreetLampPlacements
// never read `degraded`, so the light pool/halo/point light
// stayed on while every other stopped building serves nobody
// (V3.552 law) and the build summary promised «ينور شارعه
// بالليل» unconditionally. A stopped lamp is dark until its
// upkeep is paid again; a standing lamp lights as before, and
// the automatic every-6 lamps are untouched.
import { readFileSync } from 'node:fs';
import { computeStreetLampPlacements } from '../src/world3d/streetLamps';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1359, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31359-degraded-lamp-dark-test.ts'"));

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const owned = fresh.cubes.filter((c) => c.owner === 'player');
// Put the built lamp on an owned cube the automatic rule would
// not pick first, so only the built-lamp path can light it.
const lampCube = owned[owned.length - 1];
const withLamp = (degraded: boolean, second = false) =>
  fresh.cubes.map((c) => c.id === lampCube.id
    ? {
        ...c,
        themeId: second ? null : ('lamp_post' as never),
        secondThemeId: second ? ('lamp_post' as never) : null,
        degraded,
      }
    : c);
const lit = (cubes: GameState['cubes']) =>
  computeStreetLampPlacements(cubes).some((p) => p.cubeId === lampCube.id);

ok('standing built lamp lights', lit(withLamp(false)));
ok('degraded built lamp is dark', !lit(withLamp(true)),
  JSON.stringify(computeStreetLampPlacements(withLamp(true)).map((p) => p.cubeId)));
ok('standing second-slot lamp lights', lit(withLamp(false, true)));
ok('degraded second-slot lamp is dark', !lit(withLamp(true, true)));

// Automatic every-6 lamps still appear on the fresh kingdom.
const auto = computeStreetLampPlacements(fresh.cubes);
ok('automatic lamps untouched', auto.length >= 1, String(auto.length));

// The build summary names the working condition, under 12 words.
const summary = STRINGS.themes.lamp_post.summary;
ok('summary names working lamp', summary.includes('وهو شغال'), summary);
ok('summary under 12 words', summary.split(/\s+/).length < 12, summary);

let sim: GameState = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31359 ok ${pass}/${pass}`);
if (fail) process.exit(1);
