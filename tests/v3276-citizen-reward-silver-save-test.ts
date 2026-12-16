// V3.276 — citizen goal reward silver must survive save/reload.
//
// Defect (ChatGPT review): the claim path added the whole
// per-citizen reward (e.g. 45 gold = 4500 silver) directly into
// Citizen.wageSilver, which is only the fractional purse (0-99.5).
// Hydrate caps that fraction at 99.5, so most of a paid monthly
// reward silently vanished on the next save/reload even though the
// treasury had already paid it in full.
//
// Fix pinned here: the reward rolls through creditCitizenSilver —
// whole gold lands in wealth, only the fraction stays in
// wageSilver — and citizenWealth (the declared total hydrate uses
// as its anti-forgery ceiling) moves with it, so an honest
// claim -> save -> reload keeps every silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { openGoalPeriodKeys } from '../src/game/openGoals';
import { createSeededRng } from '../src/game/rng';
import { serializeGameState } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log(`ok - ${n}`); }
  else { fail++; console.log(`FAIL - ${n} ${d}`); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const keys = openGoalPeriodKeys(T);
const purseSilver = (s: GameState) =>
  s.citizens.reduce((a, c) => a + c.wealth * 100 + (c.wageSilver ?? 0), 0);

// Every citizen starts at exactly 10 gold + 90 silver, so a reward
// that crosses a whole-gold boundary is visible to the silver.
function fixture(readyId: string): GameState {
  let s = createFreshGameState(T, 11, createSeededRng(11));
  s = gameReducer(s, { type: 'TICK', now: T });
  const citizens = s.citizens.map((c) => ({ ...c, wealth: 10, wageSilver: 90 }));
  return {
    ...s,
    gold: 100000,
    treasurySilver: 0,
    citizens,
    citizenWealth: citizens.reduce((a, c) => a + c.wealth, 0),
    openGoals: { ...s.openGoals!, ready: [readyId], claimed: [] },
  };
}

// ---- Monthly 45 gold/citizen: paid in full, kept in full.
{
  const id = `collect-month35:${keys.monthKey}`;
  const before = fixture(id);
  const n = before.citizens.length;
  const claimed = gameReducer(before, { type: 'CLAIM_GOAL_REWARD', claimId: id, now: T });
  ok(claimed.openGoals!.claimed.includes(id), 'monthly reward claimed on press');
  ok(claimed.citizens.every((c) => c.wealth === 55 && (c.wageSilver ?? 0) === 90),
    '45 gold rolls into wealth, 90 silver fraction kept',
    JSON.stringify(claimed.citizens.map((c) => [c.wealth, c.wageSilver])));
  ok(purseSilver(claimed) - purseSilver(before) === 4500 * n,
    'citizens gain exactly 4500 silver each',
    `delta=${purseSilver(claimed) - purseSilver(before)} n=${n}`);
  ok(claimed.citizenWealth === claimed.citizens.reduce((a, c) => a + c.wealth, 0),
    'declared citizenWealth moves with the reward',
    `declared=${claimed.citizenWealth}`);
  const reloaded = hydrateGameState(serializeGameState(claimed, T));
  ok(reloaded.citizens.length === n
    && reloaded.citizens.every((c) => c.wealth === 55 && (c.wageSilver ?? 0) === 90),
    'monthly reward survives save/reload to the silver',
    JSON.stringify(reloaded.citizens.map((c) => [c.wealth, c.wageSilver])));
  ok(purseSilver(reloaded) === purseSilver(claimed),
    'no silver lost across save/reload',
    `before=${purseSilver(claimed)} after=${purseSilver(reloaded)}`);
}

// ---- Daily login 10 silver/citizen crossing a gold boundary.
{
  const id = `login:${keys.dayKey}`;
  const before = fixture(id);
  const claimed = gameReducer(before, { type: 'CLAIM_GOAL_REWARD', claimId: id, now: T });
  ok(claimed.citizens.every((c) => c.wealth === 11 && (c.wageSilver ?? 0) === 0),
    '90 + 10 silver rolls into exactly 1 gold',
    JSON.stringify(claimed.citizens.map((c) => [c.wealth, c.wageSilver])));
  const reloaded = hydrateGameState(serializeGameState(claimed, T));
  ok(purseSilver(reloaded) === purseSilver(claimed)
    && reloaded.citizens.every((c) => c.wealth === 11 && (c.wageSilver ?? 0) === 0),
    'daily silver reward survives save/reload',
    JSON.stringify(reloaded.citizens.map((c) => [c.wealth, c.wageSilver])));
}

// ---- Wiring: no reward path stuffs the fraction purse directly.
{
  const src = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
  ok(src.includes('creditCitizenSilver(c.wageSilver ?? 0, paidPerCitizenSilver)'),
    'claim path credits through creditCitizenSilver');
  ok(!src.includes('wageSilver: (c.wageSilver ?? 0) + paidPerCitizenSilver'),
    'direct fraction-purse addition is gone');
}

console.log(`v3276 citizen reward silver save: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
