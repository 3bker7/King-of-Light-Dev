// Noor Al-Shaab — Prompt 8 part 1 (world foundation / spawn / world bourse) checks
// Run: bun tests/world-test.ts
import { pickSpawnCellBFS } from '../repo/src/net/worldSpawn';
import {
  applyVolumeDeltas,
  computeWorldBourseRoll,
  createInitialWorldBourse,
} from '../repo/src/net/worldBourse';
import { firebaseConfig } from '../repo/src/net/firebaseConfig';
import { BASE_BUY_PRICES } from '../repo/src/game/constants';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const cheb = (a: { wx: number; wy: number }, b: { wx: number; wy: number }) =>
  Math.max(Math.abs(a.wx - b.wx), Math.abs(a.wy - b.wy));

// 0. Local mode is the default (Prompts 1-7 untouched until the king configures Firebase)
check('firebaseConfig ships as null (local mode default)', firebaseConfig === null);

// 1. Spawn placement
{
  check('first kingdom spawns at (0,0)', JSON.stringify(pickSpawnCellBFS([])) === JSON.stringify({ wx: 0, wy: 0 }));
  const second = pickSpawnCellBFS([{ wx: 0, wy: 0 }]);
  check('second kingdom is Chebyshev-adjacent to the first', cheb(second, { wx: 0, wy: 0 }) === 1, JSON.stringify(second));
  check('spawn is deterministic', JSON.stringify(pickSpawnCellBFS([{ wx: 0, wy: 0 }])) === JSON.stringify(second));
  check('tie-break (wy, wx) picks (-1,-1)', second.wx === -1 && second.wy === -1, JSON.stringify(second));
  const ring: Array<{ wx: number; wy: number }> = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) ring.push({ wx: x, wy: y });
  const tenth = pickSpawnCellBFS(ring);
  check('with the origin ring full, spawn lands at distance 2, adjacent to a kingdom', cheb(tenth, { wx: 0, wy: 0 }) === 2 && ring.some((c) => cheb(tenth, c) === 1), JSON.stringify(tenth));
}

// 2. World bourse roll (zero noise via rng = 0.5)
{
  const base = BASE_BUY_PRICES.fish;
  const doc = createInitialWorldBourse(0);
  const prev = Math.round(base * 1.5);
  doc.prices = { ...doc.prices, fish: prev };
  const rolled = computeWorldBourseRoll(doc, 0, () => 0.5);
  const expected = Math.round(prev + (base - prev) * 0.1);
  check('mean reversion moves price exactly 10% of the gap toward base', rolled.bourse.prices.fish === expected, `got ${rolled.bourse.prices.fish} want ${expected}`);
  check('roll increments the world day', rolled.bourse.day === doc.day + 1);
  check('roll resets daily volumes', (rolled.bourse.dailyBought.fish ?? 0) === 0 && (rolled.bourse.dailySold.fish ?? 0) === 0);
  // Extreme sell pressure must stay inside the bands and the +-6% pressure clamp
  const doc2 = createInitialWorldBourse(0);
  doc2.prices = { ...doc2.prices, fish: base };
  doc2.dailySold = { ...doc2.dailySold, fish: 100000 };
  const rolled2 = computeWorldBourseRoll(doc2, 0, () => 0.5);
  const floorPrice = Math.max(1, Math.floor(base * 0.6));
  const expectedDrop = base - 1; // one silver step under aggregate sell pressure
  check('sell pressure clamps at -6% even under a 100k dump', rolled2.bourse.prices.fish === Math.max(floorPrice, expectedDrop), `got ${rolled2.bourse.prices.fish} want ${Math.max(floorPrice, expectedDrop)}`);
  check('price never leaves the Level 2 band', rolled2.bourse.prices.fish >= floorPrice && rolled2.bourse.prices.fish <= Math.ceil(base * 1.6));
}

// 3. OPEN BOURSE (owner ruling 2026-12-06 15:06): NO per-kingdom daily
// volume cap. The three checks below previously pinned the abolished
// 500/day cap ("a 1000-unit buy contributes exactly the 500 cap",
// "kingdom count tracks the cap", "further same-day volume from that
// kingdom is refused") — rewritten to the new open behaviour.
{
  const doc = createInitialWorldBourse(0);
  const r1 = applyVolumeDeltas(doc, {}, { bought: { fish: 1000 } } as any);
  check('open bourse: a 1000-unit buy applies in full (no cap)', r1.nextBought.fish === 1000, `got ${r1.nextBought.fish}`);
  check('open bourse: kingdom count tracks the full volume', (r1.nextKingdomCounts.fish ?? 0) === 1000);
  const r2 = applyVolumeDeltas(doc, r1.nextKingdomCounts, { bought: { fish: 100 } } as any);
  check('open bourse: further same-day volume still applies in full', r2.appliedAny === true && (r2.nextKingdomCounts.fish ?? 0) === 1100, `got ${r2.nextKingdomCounts.fish}`);
  const r3 = applyVolumeDeltas(doc, {}, { bought: { fish: 5_000_000 }, sold: { fish: 2_000_000 } } as any);
  check('open bourse: a very large legitimate trade applies in full', r3.nextBought.fish === 5_000_000 && r3.nextSold.fish === 2_000_000 && (r3.nextKingdomCounts.fish ?? 0) === 7_000_000, `got bought=${r3.nextBought.fish} sold=${r3.nextSold.fish} count=${r3.nextKingdomCounts.fish}`);
  // Shaping (not a cap) survives: negative / fractional deltas are
  // floored to whole non-negative units, never applied raw.
  const r4 = applyVolumeDeltas(doc, {}, { bought: { fish: -50 }, sold: { fish: 10.9 } } as any);
  check('shaping kept: negative delta dropped, fractional delta floored', (r4.nextBought.fish ?? 0) === 0 && r4.nextSold.fish === 10, `got bought=${r4.nextBought.fish} sold=${r4.nextSold.fish}`);
}

console.log(`\n==== WORLD RESULT: ${pass} passed, ${fail} failed ====`);
