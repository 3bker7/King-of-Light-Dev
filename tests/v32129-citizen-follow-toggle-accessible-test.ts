// V3.2129 — Citizen follow toggle:
// CitizenCard follow button showed an
// action text تتبع/إيقاف التتبع with
// colour only and no pressed state, so
// a screen reader heard the next action
// but no toggle state. Now a fixed
// aria-label «تتبع المواطن» names the
// feature, aria-pressed is bound to the
// real isFollowing state (pressed =
// following), plus a visible check mark
// when following. The fixed name crosses
// no tutorial target, so no glow ring
// is stolen and no press finishes any
// practice flag.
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
    "'tests/v32129-citizen-follow-toggle-accessible-test.ts'"));
const card = readFileSync(
  'src/components/CitizenCard.tsx', 'utf8');
const at = card.indexOf('onClick={onToggleFollow}');
const chunk = at >= 0
  ? card.slice(Math.max(0, at - 220), at + 650) : '';
ok('follow toggle found', at >= 0, chunk);
ok('fixed aria-label names the feature',
  chunk.includes('aria-label="تتبع المواطن"'), chunk);
ok('aria-pressed bound to isFollowing state',
  chunk.includes('aria-pressed={isFollowing}'), chunk);
ok('check mark when following',
  chunk.includes("{isFollowing ? '✓ ' : ''}"), chunk);
ok('action text unchanged',
  chunk.includes(
    "{isFollowing ? 'إيقاف التتبع' : 'تتبع'}"), chunk);
ok('touch target preserved',
  chunk.includes('min-h-11'), chunk);
ok('live-body-only gate preserved',
  card.includes('citizen.liveAgent !== false'), chunk);
// Tutorial caution: the fixed name and
// both action texts cross no tutorial
// target either way, and no generic
// press finishes any practice flag.
const tut: any = await import('../src/game/tutorial');
const labels = ['تتبع المواطن', 'تتبع', 'إيقاف التتبع',
  '✓ إيقاف التتبع'];
const targets = tut.TUTORIAL_STEPS.flatMap((s: any) =>
  [s.targetAr, s.useTargetAr, s.doorTargetAr].filter(Boolean));
ok('labels cross no tutorial target',
  labels.every((l) => targets.every((t: string) =>
    !l.includes(t) && !t.includes(l))),
  JSON.stringify(targets));
const usedFlags = tut.TUTORIAL_STEPS
  .map((s: any) => s.practiceFlag)
  .filter((f: string) => f && f.endsWith('-used'));
ok('no generic press finishes any used flag',
  usedFlags.length > 0 && usedFlags.every((f: string) =>
    tut.tutorialUsePressCounts(f, 'تتبع المواطن') === false));
// Card placement 390x844 zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 420, w: 342, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 640 }], target });
ok('390x844 zero overlap card toggle ring',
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
