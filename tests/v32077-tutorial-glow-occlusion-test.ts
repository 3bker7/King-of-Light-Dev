// V3.2077 — owner tutorial defect: glow selection measured
// viewport + scroll clip, never occlusion. A target covered by
// an open modal curtain (BuildingInfoCard fixed inset-0 z-50)
// still rang above the curtain (tutorial z-95, pointer-events
// none) and the player's press landed on the curtain, closing
// the card instead of pressing the lit place. Candidates now
// carry the covered fraction sampled by elementFromPoint over
// the visible part; a mostly covered place gets no ring and
// the hint names the cover, an uncovered twin wins.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2077', Number(GAME_VERSION.replace('V3.','')) >= 2077, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32077-tutorial-glow-occlusion-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const VW = 390, VH = 844;
// 390x844: HUD/build door fully on screen, curtain over it.
const cand = (id: string, extra: any = {}) => ({ id,
  label: 'افتح قائمة البناء', x: 20, y: 700, w: 160, h: 64,
  vw: VW, vh: VH, insideTutorial: false, ...extra });
const pick = (cs: any[]) => tut.pickGlowTarget(cs, 'افتح قائمة البناء');
const hint = (cs: any[]) =>
  tut.tutorialOffscreenHint(cs, 'افتح قائمة البناء');
// Fully covered by the curtain: no ring, hint names the cover.
const covered = cand('curtain', { cover: 1 });
ok('fully covered target gets no ring', pick([covered]) === null,
  pick([covered])?.id);
ok('covered hint names the cover',
  hint([covered])?.textAr.includes('مغطى'), hint([covered])?.textAr);
ok('covered hint under 12 words',
  (hint([covered])?.textAr.split(/\s+/).length ?? 99) < 12);
// Mostly covered (8/9 samples): under a quarter pressable.
const mostly = cand('mostly', { cover: 8 / 9 });
ok('mostly covered target gets no ring', pick([mostly]) === null);
// Quarter pressable exactly (cover 3/4) still rings: a real
// usable part shows, matching the quarter-visible law.
const quarter = cand('quarter', { cover: 0.75 });
ok('quarter pressable still rings', pick([quarter]) === quarter);
// Uncovered twin later in DOM order beats a covered twin.
const free = cand('free', { cover: 0 });
ok('uncovered twin beats covered twin',
  pick([covered, free]) === free, pick([covered, free])?.id);
// Ranking uses pressable fraction: half-covered full target
// loses to a fully pressable twin.
const halfCover = cand('half-cover', { cover: 0.5 });
ok('fully pressable beats half-covered',
  pick([halfCover, free]) === free, pick([halfCover, free])?.id);
// Partially clipped AND covered multiply: half shown, half of
// that covered = quarter pressable of the whole, still rings;
// half shown and 3/4 covered = eighth, no ring.
const clipHalf = { x: 0, y: 700, w: 390, h: 32 };
const clipCoverOk = cand('clip-cover-ok',
  { clip: clipHalf, cover: 0.5 });
ok('half shown half covered rings',
  pick([clipCoverOk]) === clipCoverOk);
const clipCoverBad = cand('clip-cover-bad',
  { clip: clipHalf, cover: 0.75 });
ok('half shown mostly covered no ring',
  pick([clipCoverBad]) === null);
// Legacy candidate without cover measurement rings as before.
const legacy = cand('legacy');
ok('unmeasured candidate still rings', pick([legacy]) === legacy);
// NaN cover is broken geometry, never fully pressable.
const nanCover = cand('nan-cover', { cover: NaN });
ok('NaN cover rejected', pick([nanCover]) === null &&
  pick([nanCover, free]) === free);
// Off-screen covered target keeps its direction hint (the
// swipe is the truth; cover only speaks on screen).
const offCovered = cand('off-covered', { y: 900, cover: 1 });
ok('off-screen covered keeps direction',
  hint([offCovered])?.dir === 'below', hint([offCovered])?.dir);
// Source: overlay samples elementFromPoint, picker uses cover.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay samples elementFromPoint',
  overlay.includes('elementFromPoint'));
const src = readFileSync('src/game/tutorial.ts', 'utf8');
const body = src.slice(src.indexOf('export function pickGlowTarget'),
  src.indexOf('export function tutorialOffscreenHint'));
ok('picker measures cover', body.includes('cover'));
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
