// V3.1417 — tutorial phase 3: full curriculum, still phased.
// Every game system gets one short step: core growth lessons in
// the main chapters, place-bound systems just-in-time on first
// open of their place. Never all back to back, reward once.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1417, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31417-tutorial-full-curriculum-test.ts'"));

const tut: any = await import('../src/game/tutorial');
const steps = tut.TUTORIAL_STEPS ?? [];
const byId = (id: string) => steps.find((x: any) => x.id === id);

// Core growth lessons join the main chapters (no trigger).
for (const id of ['build-conditions', 'services-faith',
  'clothing-family', 'level-growth', 'night-bridge']) {
  const s = byId(id);
  ok(`main lesson ${id}`, !!s && !s.trigger, JSON.stringify(s));
}
// Place-bound systems wait for first open of their place.
for (const [id, trigger] of [
  ['bank-wages', 'bank'], ['stock-warehouse', 'stock'],
  ['search-place', 'search'], ['embassy-ally', 'embassy'],
  ['land-expansion', 'provinces'], ['diamond-referral', 'diamond'],
  ['palace-offices', 'palace'], ['alerts-guide', 'notifications'],
  ['world-map', 'worldmap'],
] as const) {
  const s = byId(id);
  ok(`${id} just-in-time ${trigger}`, s?.trigger === trigger,
    JSON.stringify(s));
  ok(`${id} first open lookup`,
    tut.justInTimeStep?.(trigger, [])?.id === id);
  ok(`${id} seen never repeats`,
    tut.justInTimeStep?.(trigger, [id]) === null);
}
ok('curriculum covers all systems', steps.length >= 27, String(steps.length));
ok('main stays short phased sequence',
  tut.TUTORIAL_MAIN_STEPS.length <= 16 &&
  tut.TUTORIAL_MAIN_STEPS.every((s: any) => !s.trigger),
  String(tut.TUTORIAL_MAIN_STEPS.length));
ok('every line under 12 words', steps.every((s: any) =>
  s.textAr.trim().split(/\s+/).length < 12 &&
  s.titleAr.trim().split(/\s+/).length < 12));
ok('welcome once no reward', byId('welcome-treasury')?.rewardGold === 0);
ok('light reward learned steps', steps
  .filter((s: any) => s.id !== 'welcome-treasury')
  .every((s: any) => s.rewardGold >= 2 && s.rewardGold <= 4));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('skip all with confirm', overlay.includes('تخطي الكل') &&
  overlay.includes('confirmSkipAll'));
ok('restart current chapter only', overlay.includes('إعادة المرحلة') &&
  overlay.includes('chapterStart'));
ok('calm glow with arrow', overlay.includes('tutorial-arrow'));
ok('respect mute', overlay.includes('muted'));
ok('respect reduced motion', overlay.includes('prefers-reduced-motion'));
ok('unique step ids', new Set(steps.map((s: any) => s.id)).size === steps.length);

// App wires every new first-open trigger.
const app = readFileSync('src/App.tsx', 'utf8');
for (const [state, trigger] of [
  ['bankOverlayOpen', 'bank'], ['stockOpen', 'stock'],
  ['searchPanelOpen', 'search'], ['embassyOverlayOpen', 'embassy'],
  ['provincesOpen', 'provinces'], ['designsStoreOpen', 'diamond'],
  ['palacePanelOpen', 'palace'], ['notificationsOpen', 'notifications'],
  ['worldMapOpen', 'worldmap'],
] as const) {
  ok(`app wires ${trigger}`, app.includes(state) && app.includes(`'${trigger}'`));
}

// Reward once forever for a new just-in-time step; forged grants 0.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const bank = byId('bank-wages');
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: bank?.id } as any);
ok('new step press grants light gold',
  claimed.gold === s.gold + (bank?.rewardGold ?? -1));
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: bank?.id } as any);
ok('new step never re-grants', again.gold === claimed.gold);
const forged = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'forged-step' } as any);
ok('forged step grants nothing', forged.gold === s.gold);

let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
