// Which dimensions could move, and how far apart the ones that could are.
//
// Run: npx tsx tests/kingdom-divergence-test.ts
import { readDivergence, describeDivergence, dimensionOverlap } from '../src/game/kingdomDivergence';

let pass = 0;
let fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };

// The measured certification cell: seed 4242, six months, inclusive against extractive.
const CELL = [
  { key: 'population', a: 16, b: 10, start: 10 },
  { key: 'treasury', a: 4278, b: 4503, start: 0 },
  { key: 'satisfaction', a: 86, b: 69, start: 100 },
  { key: 'wealthyShare', a: 0, b: 0, start: 0 },
  { key: 'incomePoverty', a: 0, b: 0, start: 0 },
  { key: 'employment', a: 100, b: 100, start: 100 },
  { key: 'deaths', a: 0, b: 0, start: 0 },
  { key: 'emigration', a: 0, b: 0, start: 0 },
  { key: 'basketIndex', a: 1, b: 1, start: 1 },
  { key: 'topTenthShare', a: 49.62, b: 35.48, start: 100 },
];

// ── 1. The cell that read 90.9% similar ────────────────────────────────────────────────────────────────────
{
  const r = readDivergence(CELL);
  check('six dimensions could not move in this window', r.pinned.length === 6, JSON.stringify(r.pinned));
  check('and they are named, not scored', r.pinned.includes('deaths') && r.pinned.includes('employment'));
  check('four dimensions could move', r.live.length === 4, JSON.stringify(r.live.map((d) => d.key)));
  check('the plain average still reproduces the gate\'s 90.9%', Math.abs(r.allOverlap - 0.9092) < 0.001, `${r.allOverlap}`);
  check('the live average is 77.3%', Math.abs((r.liveOverlap ?? 0) - 0.773) < 0.001, `${r.liveOverlap}`);
  check('so the pair is 22.7% apart, not 9.1%', Math.abs((r.liveDivergence ?? 0) - 0.227) < 0.001, `${r.liveDivergence}`);
  const lines = describeDivergence(r, 'inclusive', 'extractive');
  check('the reading leads with the live divergence', lines[0].startsWith('inclusive against extractive: 22.7% apart'), lines[0]);
  check('and names what gave no evidence', lines.some((l) => l.includes('no evidence from: wealthyShare')), JSON.stringify(lines.slice(-1)));
}

// ── 2. Nothing could move: that is not agreement ───────────────────────────────────────────────────────────
{
  const r = readDivergence([
    { key: 'deaths', a: 0, b: 0, start: 0 },
    { key: 'emigration', a: 0, b: 0, start: 0 },
  ]);
  check('with no live dimension there is no overlap figure', r.liveOverlap === null && r.liveDivergence === null);
  check('and the plain average still reads 100% similar, which is the trap', r.allOverlap === 1);
  const lines = describeDivergence(r);
  check('the reading says no evidence rather than identical', lines[0].startsWith('no evidence either way'), lines[0]);
}

// ── 3. One kingdom moving is enough to make a dimension live ───────────────────────────────────────────────
{
  const r = readDivergence([{ key: 'population', a: 12, b: 10, start: 10 }]);
  check('a dimension moved by one kingdom is live', r.live.length === 1 && r.pinned.length === 0);
  check('and its gap is measured', Math.abs((r.liveDivergence ?? 0) - (1 / 6)) < 1e-9, `${r.liveDivergence}`);
}

// ── 4. Overlap arithmetic ─────────────────────────────────────────────────────────────────────────────────
{
  check('equal values overlap fully', dimensionOverlap(5, 5) === 1);
  check('a value against zero is no overlap', dimensionOverlap(0, 5) === 0);
  check('half the scale apart is half the overlap', Math.abs(dimensionOverlap(10, 5) - 0.5) < 1e-12);
  check('two zeros overlap fully and are still no evidence when pinned', dimensionOverlap(0, 0) === 1);
  check('a missing number is read as zero, not as NaN', dimensionOverlap(NaN, 0) === 1);
}

// ── 5. The order of dimensions does not change the reading ────────────────────────────────────────────────
{
  const forward = readDivergence(CELL);
  const backward = readDivergence(CELL.slice().reverse());
  check('reversing the list leaves the live overlap the same', Math.abs((forward.liveOverlap ?? 0) - (backward.liveOverlap ?? 0)) < 1e-12);
  check('and the same dimensions pinned', forward.pinned.slice().sort().join(',') === backward.pinned.slice().sort().join(','));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
