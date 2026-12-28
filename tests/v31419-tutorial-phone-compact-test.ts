// V3.1419 — tutorial on phone size: the advisor card (z-95)
// covered the phone build sheet (z-30, bottom 56px) and place
// modals (z-50) while the player was sent to really practise
// there. Waiting for practice must shrink the card to a slim
// hint bar, and the advisor figure must be phone-sized.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1419, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31419-tutorial-phone-compact-test.ts'"));

const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
// Slim bar law: advisor stands 3D in world, one short
// instruction (beat.labelAr) over step text, compact while
// waiting/build sheet open, options yield while compact.
ok('advisor in world, slim bar', overlay.includes('beat.labelAr') &&
  overlay.includes('rounded-full'));
ok('waiting compacts card',
  overlay.includes('const compact = waiting || buildSheetOpen'));
ok('compact hides options',
  overlay.includes('showMore && !compact'));
ok('waiting hint still named', overlay.includes('step.textAr'));
// Card never wider than the phone, touch targets stay 44px.
ok('card fits phone width', overlay.includes('inset-x-2') &&
  overlay.includes('max-w-[360px]'));
ok('buttons keep 44px touch', (overlay.match(/min-h-11/g) ?? []).length >= 4);
// Guide sheet fits phone height and scrolls.
ok('guide fits phone', overlay.includes('max-h-[82vh]') &&
  overlay.includes('overflow-y-auto'));

// Every tutorial line still under 12 words.
const tut: any = await import('../src/game/tutorial');
const words = (s: string) => s.trim().split(/\s+/).length;
ok('every line under 12 words', tut.TUTORIAL_STEPS.every((s: any) =>
  words(s.textAr) < 12 && words(s.titleAr) < 12 &&
  (!s.practiceHintAr || words(s.practiceHintAr) < 12)));

// Reward once forever; simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const step = tut.TUTORIAL_STEPS.find((x: any) => x.id === 'water-well');
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: step?.id } as any);
ok('press grants light gold', claimed.gold === s.gold + (step?.rewardGold ?? -1));
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: step?.id } as any);
ok('never re-grants', again.gold === claimed.gold);
let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
