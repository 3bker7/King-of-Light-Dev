// V3.1439 — market/visit glow rings the explained place.
// The «سوق اللاعبين» step opens from the market overlay and the
// «زيارة الممالك» step opens while visiting, but both glow
// targets were the shared-world chip («العالم المشترك») in the
// top bar — the ring lit a different place than the one
// explained, and the visit banner carried no label to find.
// Ahmed's order: the glow bubble lights the explained place.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as tut from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1439, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31439-tutorial-market-visit-glow-test.ts'"));

const market = tut.tutorialStepById('market-players');
ok('market step exists', !!market);
ok('market step triggered by market', market?.trigger === 'market');
ok('market step rings market panel, not shared-world chip',
  market?.targetAr === 'السوق العالمي', market?.targetAr);
ok('market step text under 12 words',
  (market?.textAr.split(/\s+/).length ?? 99) < 12, market?.textAr);
ok('market step hint under 12 words',
  ((market?.practiceHintAr ?? '').split(/\s+/).length) < 12,
  market?.practiceHintAr);

const visit = tut.tutorialStepById('visit-kingdoms');
ok('visit step exists', !!visit);
ok('visit step triggered by visit', visit?.trigger === 'visit');
ok('visit step rings visit banner, not shared-world chip',
  visit?.targetAr === 'زيارة مملكة', visit?.targetAr);
ok('visit step text under 12 words',
  (visit?.textAr.split(/\s+/).length ?? 99) < 12, visit?.textAr);
ok('visit step hint under 12 words',
  ((visit?.practiceHintAr ?? '').split(/\s+/).length) < 12,
  visit?.practiceHintAr);

// The places carry the labels the ring searches for.
const marketPanel = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('market panel labelled for the ring',
  marketPanel.includes('aria-label="السوق العالمي"'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('visit banner labelled for the ring',
  app.includes('aria-label="زيارة مملكة"'));

// Ring picker: the explained place wins over the shared-world
// chip; folded/absent never rings (V3.1428 law holds).
const cand = (label: string, w: number, h: number, inside = false) =>
  ({ label, w, h, insideTutorial: inside });
ok('ring picks market panel over chip',
  tut.pickGlowTarget(
    [cand('العالم المشترك · محفوظة', 90, 44), cand('السوق العالمي', 320, 480)],
    market?.targetAr ?? '')?.label === 'السوق العالمي');
ok('ring picks visit banner over chip',
  tut.pickGlowTarget(
    [cand('العالم المشترك · محفوظة', 90, 44), cand('زيارة مملكة', 320, 120)],
    visit?.targetAr ?? '')?.label === 'زيارة مملكة');
ok('ring skips folded market panel',
  tut.pickGlowTarget([cand('السوق العالمي', 0, 0)],
    market?.targetAr ?? '') === null);

// No other tutorial step lost its target in this slice.
ok('land step still rings provinces',
  tut.tutorialStepById('land-expansion')?.targetAr === 'الولايات');
ok('bourse step still rings bourse',
  tut.tutorialStepById('bourse-trade')?.targetAr === 'البورصة');

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
