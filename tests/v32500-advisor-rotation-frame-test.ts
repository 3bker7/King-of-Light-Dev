// V3.2500 — advisor rotation framing: crossing the
// tall/wide line in updateSize refit only the desired
// frustum height; the advisor-including target shift
// composed for the old orientation was never
// recomputed, so a rotation could leave the advisor
// outside the new frame until recenter. Fix: store
// the framed centre + included point + framed target,
// and on an orientation crossing recompute the shift
// for the new aspect — only while the desired target
// is still the framed target (a player pan/focus/
// follow is never yanked back).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { framedFrustumHeight, targetIncludingPoint }
  from '../src/world3d/framingCamera';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2500', Number(GAME_VERSION.replace('V3.', '')) >= 2500);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32500-advisor-rotation-frame-test.ts'));

// --- Engine wiring ---
const engine = read('src/world3d/WorldEngine.ts');
ok('framed centre stored', engine.includes('framedCenter'));
ok('framed include point stored',
  engine.includes('framedInclude'));
ok('framed target stored', engine.includes('framedTarget'));
const size = engine.slice(
  engine.indexOf('private updateSize()'),
  engine.indexOf('private updateCameraProjection()'));
ok('rotation recomputes advisor shift',
  size.includes('V3.2500') &&
  size.includes('targetIncludingPoint'));
ok('player-panned target never yanked',
  size.includes('framedTarget') &&
  size.includes('followAgentId'));
ok('exact equality guard, no epsilon',
  size.includes(
    'this.desiredTarget.x === this.framedTarget.x') &&
  size.includes(
    'this.desiredTarget.z === this.framedTarget.z'));
ok('framed target refreshed after recompute',
  size.includes('this.framedTarget = { x: shifted.x'));

// --- Numeric: rotation leaves advisor out, recompute
// --- brings him back in, both directions ---
const center = { x: 0, z: 0 };
const span = 60;
const project = (dx: number, dz: number) => ({
  px: (dx - dz) / Math.SQRT2,
  py: (dx + dz) / Math.SQRT2
    * Math.sin(32 * Math.PI / 180),
});
const inFrame = (
  t: { x: number; z: number },
  p: { x: number; z: number },
  fh: number, aspect: number) => {
  const q = project(p.x - t.x, p.z - t.z);
  return Math.abs(q.px) <= fh * aspect / 2 &&
    Math.abs(q.py) <= fh / 2;
};

// Landscape -> portrait: advisor 30u along screen-x
// needs no shift wide, sits outside portrait halfW.
{
  const adv = { x: 30 / Math.SQRT2, z: -30 / Math.SQRT2 };
  const aWide = 844 / 390, aTall = 390 / 844;
  const fhWide = framedFrustumHeight(span, aWide);
  const fhTall = framedFrustumHeight(span, aTall);
  const tWide = targetIncludingPoint(
    center, adv, fhWide, aWide);
  ok('wide: advisor in frame, no shift needed',
    inFrame(tWide, adv, fhWide, aWide) &&
    tWide.x === 0 && tWide.z === 0);
  ok('rotate tall: stale target leaves him out',
    !inFrame(tWide, adv, fhTall, aTall));
  const tTall = targetIncludingPoint(
    center, adv, fhTall, aTall);
  ok('rotate tall: recomputed target includes him',
    inFrame(tTall, adv, fhTall, aTall));
}

// Portrait -> landscape: advisor 30u along screen-y
// fits tall safeH, sits outside wide halfH.
{
  const sinEl = Math.sin(32 * Math.PI / 180);
  const d = 30 * Math.SQRT2 / (2 * sinEl);
  const adv = { x: d, z: d };
  const aWide = 844 / 390, aTall = 390 / 844;
  const fhWide = framedFrustumHeight(span, aWide);
  const fhTall = framedFrustumHeight(span, aTall);
  const tTall = targetIncludingPoint(
    center, adv, fhTall, aTall);
  ok('tall: advisor in frame, no shift needed',
    inFrame(tTall, adv, fhTall, aTall) &&
    tTall.x === 0 && tTall.z === 0);
  ok('rotate wide: stale target leaves him out',
    !inFrame(tTall, adv, fhWide, aWide));
  const tWide = targetIncludingPoint(
    center, adv, fhWide, aWide);
  ok('rotate wide: recomputed target includes him',
    inFrame(tWide, adv, fhWide, aWide));
}

// Round trip from the stored centre never
// accumulates: wide -> tall -> wide returns the
// original target exactly.
{
  const adv = { x: 30 / Math.SQRT2, z: -30 / Math.SQRT2 };
  const aWide = 844 / 390, aTall = 390 / 844;
  const t0 = targetIncludingPoint(center, adv,
    framedFrustumHeight(span, aWide), aWide);
  const t1 = targetIncludingPoint(center, adv,
    framedFrustumHeight(span, aTall), aTall);
  const t2 = targetIncludingPoint(center, adv,
    framedFrustumHeight(span, aWide), aWide);
  ok('round trip returns original target',
    t2.x === t0.x && t2.z === t0.z && t1.x !== t0.x);
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
