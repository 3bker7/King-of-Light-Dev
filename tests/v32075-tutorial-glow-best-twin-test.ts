// V3.2075 — ready AUD candidate: pickGlowTarget took the FIRST
// candidate passing the quarter-visible rule, even a half-clipped
// chip, when a fully visible twin of the same place stood later
// in DOM order — the ring lit the clipped edge the player can
// barely press instead of the whole button. Among passers the
// most-visible now wins (visible area fraction), ties keep the
// first; the quarter rule itself is unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2075', Number(GAME_VERSION.replace('V3.','')) >= 2075, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32075-tutorial-glow-best-twin-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const VW = 390, VH = 844;
const cand = (id: string, x: number, y: number, w = 60, h = 44,
  extra: any = {}) => ({ id, label: 'بطاقة بناء مقبرة', x, y, w, h,
  vw: VW, vh: VH, insideTutorial: false, ...extra });
const pick = (cs: any[]) => tut.pickGlowTarget(cs, 'بطاقة بناء مقبرة');
// Right-half chip first (360..420, half shown), full twin later.
let partial = cand('partial-right', 360, 100);
let full = cand('full', 20, 100);
ok('full twin beats earlier half chip',
  pick([partial, full]) === full, pick([partial, full])?.id);
// Bottom-half chip first, full twin later.
partial = cand('partial-bottom', 20, 822);
ok('full twin beats earlier bottom chip',
  pick([partial, full]) === full, pick([partial, full])?.id);
// More-visible partial later beats less-visible partial first:
// 45/60 shown (0.75) over 20/60 shown (0.33, still >= quarter).
const less = cand('less', 370, 100);
const more = cand('more', 345, 100);
ok('more visible partial wins', pick([less, more]) === more,
  pick([less, more])?.id);
// Corner partial (half x half = quarter area) loses to an
// edge partial showing half its area.
const corner = cand('corner', 360, 822);
const edge = cand('edge', 360, 100);
ok('edge partial beats corner partial',
  pick([corner, edge]) === edge, pick([corner, edge])?.id);
// Ties keep DOM order: two full twins, two equal partials.
const full2 = cand('full2', 120, 100);
ok('full tie keeps first', pick([full, full2]) === full);
const edge2 = cand('edge2', 360, 300);
ok('partial tie keeps first', pick([edge, edge2]) === edge);
// Equal area, balanced wins: 25%x100% strip vs 50%x50% corner
// (team research) — either DOM order picks the corner.
const strip = cand('strip', 365, 100, 100, 44);
const balanced = cand('balanced', 360, 822);
ok('balanced beats equal-area strip',
  pick([strip, balanced]) === balanced,
  pick([strip, balanced])?.id);
ok('strip never displaces balanced',
  pick([balanced, strip]) === balanced);
// NaN geometry is present-but-broken, never "fully shown".
const nan = cand('nan', NaN, 100);
ok('NaN candidate rejected', pick([nan]) === null &&
  pick([nan, edge]) === edge);
// Quarter rule unchanged: a 2px sliver never wins, and a lone
// sliver still yields no ring (direction hint territory).
const sliver = cand('sliver', 388, 100);
ok('sliver skipped for passer', pick([sliver, edge]) === edge);
ok('lone sliver no ring', pick([sliver]) === null);
ok('hint fires for lone sliver',
  tut.tutorialOffscreenHint([sliver], 'بطاقة بناء مقبرة')?.dir ===
  'right');
// A full twin that is not really the place never wins:
// inside the tutorial, folded 0x0, or another label.
ok('inside-tutorial twin ignored',
  pick([edge, cand('inside', 20, 100, 60, 44,
    { insideTutorial: true })]) === edge);
ok('folded twin ignored',
  pick([edge, cand('folded', 20, 100, 0, 0)]) === edge);
ok('other-label twin ignored',
  pick([edge, { ...full, id: 'other', label: 'بطاقة بناء بيت' }]) ===
  edge);
// Legacy candidate without geometry counts as fully shown:
// it beats an earlier partial, and ties keep it first.
const legacy = { id: 'legacy', label: 'بطاقة بناء مقبرة', w: 60,
  h: 44, insideTutorial: false };
ok('geometry-less twin beats partial',
  pick([edge, legacy]) === legacy, pick([edge, legacy])?.id);
ok('geometry-less tie keeps first',
  pick([legacy, full]) === legacy);
// 390x844 measurement: ring around the chosen full twin is the
// whole padded button inside the screen, not a clipped strip.
const hit = pick([cand('chip', 360, 100), full]);
const ring = tut.clampGlowRing({ x: hit.x - 6, y: hit.y - 6,
  w: hit.w + 12, h: hit.h + 12 }, VW, VH);
ok('ring hugs full twin inside 390x844',
  ring.x === 14 && ring.y === 94 && ring.w === 72 && ring.h === 56,
  JSON.stringify(ring));
// Source: selection compares visible fraction, not first-match.
const src = readFileSync('src/game/tutorial.ts', 'utf8');
const pickAt = src.indexOf('export function glowBounds');
const body = src.slice(pickAt, src.indexOf('export function pickTypedGlowTarget'));
ok('picker ranks by visible fraction',
  body.includes('fraction') && !body.includes('candidates.find'));
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
