// V3.1427 — tutorial glow ring lights the explained place:
// bourse step rang the treasury chip and alerts step rang the
// advisor, neither is the place being taught (Ahmed order: the
// bubble glow lights the place it explains).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialStepById } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1427, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31427-tutorial-glow-target-test.ts'"));

const bourse = tutorialStepById('bourse-trade')!;
ok('bourse step rings the bourse', bourse.targetAr === 'البورصة',
  bourse.targetAr);
const alerts = tutorialStepById('alerts-guide')!;
ok('alerts step rings notifications', alerts.targetAr === 'إشعارات',
  alerts.targetAr);

// The ring finds its place by aria-label substring: both buttons
// must carry that exact label in the header.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('bourse button labelled for the ring',
  topBar.includes('aria-label="البورصة"'));
ok('notifications button labelled for the ring',
  topBar.includes('aria-label="إشعارات"'));

for (const line of [bourse.textAr, alerts.textAr]) {
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

// Simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
