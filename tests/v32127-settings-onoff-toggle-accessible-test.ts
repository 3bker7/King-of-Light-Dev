// V3.2127 — Settings on/off toggles:
// sound button (Modals.tsx) aria-label
// «تبديل المؤثرات الصوتية» hides its
// action text (اكتمها/شغّلها) and carried
// no pressed state; perf overlay button
// (perf.tsx) named only مفعّل/مخفي with
// no pressed state. Screen reader could
// not tell whether sound / overlay is
// on. Now both carry aria-pressed bound
// to the real state (sound on = !muted,
// overlay on = overlayEnabled) plus a
// visible check mark when on. Sound
// aria-label kept literal: it is the
// settings-step glow target. No press
// finishes settings-used (V3.2087).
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
    "'tests/v32127-settings-onoff-toggle-accessible-test.ts'"));
// Sound toggle chunk.
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const sAt = modals.indexOf('aria-label="تبديل المؤثرات الصوتية"');
const sChunk = sAt >= 0 ? modals.slice(Math.max(0, sAt - 120), sAt + 700) : '';
ok('sound toggle found', sAt >= 0 && sChunk.includes('onClick={onToggleMute}'));
ok('sound aria-pressed bound to sound-on state',
  sChunk.includes('aria-pressed={!muted}'), sChunk);
ok('sound check mark when on',
  sChunk.includes("{!muted ? '✓ ' : ''}"), sChunk);
ok('sound glow aria-label kept literal',
  sChunk.includes('aria-label="تبديل المؤثرات الصوتية"'));
ok('sound action text unchanged',
  sChunk.includes('STRINGS.modals.soundUnmuteAction') &&
  sChunk.includes('STRINGS.modals.soundMuteAction'));
// Perf overlay toggle chunk.
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const pAt = perf.indexOf('إظهار الأداء أثناء اللعب');
const pChunk = pAt >= 0 ? perf.slice(pAt, pAt + 700) : '';
ok('perf toggle found', pAt >= 0 && pChunk.includes('onClick={onToggleOverlay}'));
ok('perf aria-pressed bound to overlay state',
  pChunk.includes('aria-pressed={overlayEnabled}'), pChunk);
ok('perf check mark when on',
  pChunk.includes("{overlayEnabled ? '✓ ' : ''}"), pChunk);
ok('perf state text unchanged',
  pChunk.includes("{overlayEnabled ? 'مفعّل' : 'مخفي'}"));
ok('perf aria-label names the feature',
  pChunk.includes('aria-label="إظهار الأداء أثناء اللعب"'), pChunk);
// Tutorial caution: sound label is the
// settings use target; no generic press
// finishes settings-used.
const tut: any = await import('../src/game/tutorial');
ok('no generic press finishes settings-used',
  tut.tutorialUsePressCounts('settings-used', 'تبديل المؤثرات الصوتية') === false &&
  tut.tutorialUsePressCounts('settings-used', 'مفعّل') === false);
// Card placement 390x844 zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 420, w: 110, h: 44 };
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
