// PROBE (Programmers' Team, B64 spec D-2): the class-test section 11
// offline year replayed across 41 savedAt bases, with the genesis
// rng PINNED (spec C) and conservation read on the corrected silver
// meter (spec B). Run it twice as separate processes and diff the
// outputs: after the genesis pin, the two runs must be byte-identical
// (same fixture -> same year in any process), and every month of
// every year must read silver delta 0.
//
//   bun tests/probe-offline-year.ts > /tmp/probe-run-a.txt
//   bun tests/probe-offline-year.ts > /tmp/probe-run-b.txt
//   diff /tmp/probe-run-a.txt /tmp/probe-run-b.txt   (must be empty)
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import { totalWorldGold, totalWorldSilver } from '../repo/src/game/goldLedger';
import { createSeededRng } from '../repo/src/game/rng';
import {
  serializeGameState,
  simulateOfflineProgress,
} from '../repo/src/game/save';
import type { GameState } from '../repo/src/game/types';

const GENESIS_SEED = 4242;
const BASE0 = 1767225600000; // 2026-01-01T00:00:00Z
const BASE_STEP_MS = 216_000_000; // 2.5 days between bases
const BASES = 41;

function runYear(savedAt0: number): { fingerprint: string; badMonths: number[] } {
  let s: GameState = createFreshGameState(15, undefined, createSeededRng(GENESIS_SEED));
  const cubeAt = (st: GameState, col: number, row: number) =>
    st.cubes.find((c) => c.col === col && c.row === row)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 10).id, themeId: 'sea' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 11).id, themeId: 'farm' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 10, 11).id, themeId: 'well' });
  const silver0 = totalWorldSilver(s);
  let savedAt = savedAt0;
  let persisted = serializeGameState(s, savedAt);
  const months: string[] = [];
  const badMonths: number[] = [];
  for (let m = 1; m <= 12; m++) {
    const stepMs = 30 * 3600 * 1000;
    const { restored } = simulateOfflineProgress(persisted, savedAt + stepMs);
    const back = hydrateGameState(restored);
    const dSilver = totalWorldSilver(back) - silver0;
    if (dSilver !== 0) badMonths.push(m);
    months.push(
      `${m}:${back.population}/${totalWorldGold(back)}/${dSilver}/${back.lastMonthStats?.upkeepDue ?? -1}`
    );
    savedAt += stepMs;
    persisted = serializeGameState(back, savedAt);
    s = back;
  }
  return { fingerprint: months.join(' '), badMonths };
}

let totalBad = 0;
for (let i = 0; i < BASES; i++) {
  const base = BASE0 + i * BASE_STEP_MS;
  const { fingerprint, badMonths } = runYear(base);
  totalBad += badMonths.length;
  console.log(`base[${i}] ${base} bad=[${badMonths.join(',')}] :: ${fingerprint}`);
}
console.log(`PROBE DONE: ${BASES} bases x 12 months, non-conserved months = ${totalBad}`);
if (totalBad > 0) process.exit(1);
