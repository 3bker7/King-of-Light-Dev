// V3.2126 — Live practice finish hung
// the tutorial card in celebration
// forever. The advance timer was local
// to the practice effect with a cleanup
// clearing it, and the effect depends on
// practiceFlags — a fresh array identity
// on every App render. The claim itself
// changes game state (gold + claimed),
// so App re-renders inside the one-second
// celebration, cleanup kills the timer,
// and the re-run returns early on
// baselineDone: celebrating stays true,
// فهمت/تخطي stay disabled, card stuck on
// «أحسنت يا ملك!». The فهمت press path
// already stores its timer in
// celebrateTimer with no such cleanup.
// Fix mirrors it: live-finish timer lives
// in celebrateTimer; step-switch and
// unmount cleanups already clear it, so
// no ghost timer crosses steps. Claim
// once and baseline guards unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32126-tutorial-live-celebration-timer-test.ts'"));
const src = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const at = src.indexOf('V3.1416 real practice');
const end = src.indexOf('if (!active || !step) return null;', at);
const chunk = at >= 0 && end > at ? src.slice(at, end) : '';
ok('live practice effect found',
  chunk.includes('baselineDone.current = true') &&
  chunk.includes('onClaim(step.id)'));
ok('live timer stored in celebrateTimer ref',
  chunk.includes(
    'celebrateTimer.current = window.setTimeout('), chunk);
ok('no local timer cleanup killing advance',
  !chunk.includes('const t = window.setTimeout') &&
  !chunk.includes('return () => window.clearTimeout(t)'), chunk);
ok('celebration still one beat before advance',
  chunk.includes('}, TUTORIAL_CELEBRATION_MS);') &&
  chunk.includes('setCelebrating(false)'));
ok('claim-once baseline guard unchanged',
  chunk.includes('tutorialLiveCelebrationDue(') &&
  chunk.includes('baselineDone.current, active, builtNow'));
// Step-switch and unmount cleanups clear
// the same ref: no ghost timer.
ok('step-switch cleanup clears celebrateTimer',
  (src.match(/window\.clearTimeout\(celebrateTimer\.current\)/g)
    ?? []).length >= 2);
ok('press path still uses celebrateTimer',
  (src.match(/celebrateTimer\.current = window\.setTimeout/g)
    ?? []).length === 2);
// Root chain pinned literally: App makes
// a fresh practiceFlags array per render
// and the claim changes game state, so
// the old cleanup really fired mid-beat.
const app = readFileSync('src/App.tsx', 'utf8');
ok('App practiceFlags fresh identity per render',
  app.includes('practiceFlags={[...openedFlags,'));
const gs = readFileSync('src/game/gameState.ts', 'utf8');
const cAt = gs.indexOf("case 'CLAIM_TUTORIAL_REWARD'");
const claim = cAt >= 0 ? gs.slice(cAt, cAt + 700) : '';
ok('claim changes state once, repeat is no-op',
  claim.includes('if (claimed.includes(step.id)) return state;') &&
  claim.includes('gold: state.gold + step.rewardGold'));
// Buttons really lock while celebrating:
// the hang was player-visible, not cosmetic.
ok('understood/skip disabled while celebrating',
  (src.match(/disabled=\{celebrating\}/g) ?? []).length >= 2);
// Card placement 390x844: zero overlap
// with a practice target ring, inside
// screen. Geometric, no live DOM.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 150, y: 700, w: 90, h: 56 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 150 },
  obstacles: [{ x: 0, y: 760, w: 390, h: 84 }], target });
ok('390x844 zero overlap card target ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
