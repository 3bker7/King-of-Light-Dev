/**
 * chain5-quarrel-resolution-test — S6 acceptance (study §6):
 * OUR quarrel resolution (NB-054 + NB-051 + NB-052).
 *
 * The study's named additions, failing-first:
 *   - money conservation EXACT: totalWorldSilver identical
 *     before/after any resolution (transferGold only, cleared
 *     through the treasury in two exact legs).
 *   - SETTLE-ONCE: the same situation id resolved twice
 *     changes nothing the second time — no double gold, no
 *     double priors (his own warning in settle()).
 * Plus: the winner is paid exactly the stake's gold from the
 * loser when the loser can pay; both men's priors fold
 * through applyPriorEvidence in opposite directions (§3.2);
 * a 'none' outcome moves no gold and folds nothing.
 */
import { createFreshGameState } from '../src/game/gameState';
import { totalWorldSilver } from '../src/game/goldLedger';
import { setLearningEnabled } from '../src/game/priors';
import { claimantOf } from '../src/game/movementView';
import { resolveQuarrel } from '../src/game/quarrelResolution';
import type { SituationRecord } from '../src/game/meetings';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

const NOW = 1_700_000_000_000;
const lcg = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

setLearningEnabled(true);
const base: GameState = createFreshGameState(NOW, 4242, lcg(777), true);
const adults = base.citizens.filter((c) => c.wealth >= 0).slice(0, 6);
// give the two parties distinct, payable purses for the money checks
const rich = { ...adults[0], wealth: 9 };
const poor = { ...adults[1], wealth: 1 };
const citizens = base.citizens.map((c) =>
  c.id === rich.id ? rich : c.id === poor.id ? poor : c);
const state0: GameState = {
  ...base,
  citizens,
  citizenWealth: citizens.reduce((t, c) => t + c.wealth, 0),
};

const a = claimantOf(rich, 0);
const b = claimantOf(poor, 0);
const situation: SituationRecord = {
  kind: 'quarrel',
  stake: { what: 'land', worth: 400, public: true },
  parties: [a.id, b.id],
  cause: 'rivalry',
};

const silverBefore = totalWorldSilver(state0);
const first = resolveQuarrel({
  state: state0, situation, situationId: 'sit-1', a, b,
  closeness: 0, month: 3, seed: 11, settledIds: new Set<string>(),
});
check('first settle settles', first.resolution.settled === true);
check('conservation exact after resolution',
  totalWorldSilver(first.state) === silverBefore,
  `${silverBefore} -> ${totalWorldSilver(first.state)}`);
// AMENDED 2026-12-05 (بيرو's ruling, citizen-life adoption): the
// expectation is derived from the ACTUAL founding citizens, not the
// classic template. The old form hard-coded min(4, 1), assuming the
// loser is the 1-gold party; who loses is decided by the actual
// founders' contest (seeded founding, citizen-life round 1), so the
// loser's purse is read from the actual state — the same purse the
// resolver reads (quarrelResolution.ts: the loser pays what he has,
// up to floor(worth/100)).
const loserId = first.resolution.winner === 'a' ? b.id : a.id;
const loserPurse = state0.citizens.find((c) => c.id === loserId)?.wealth ?? 0;
check('stake gold is min(floor(worth/100), loser purse) when a winner is paid',
  first.resolution.winner === 'none' || first.resolution.movedGold === Math.min(Math.floor(situation.stake.worth / 100), Math.max(0, loserPurse)),
  `winner=${first.resolution.winner} moved=${first.resolution.movedGold} loserPurse=${loserPurse}`);

// settle-once: same id, no second change of anything
const second = resolveQuarrel({
  state: first.state, situation, situationId: 'sit-1', a, b,
  closeness: 0, month: 3, seed: 11, settledIds: new Set(['sit-1']),
});
check('settle-once: second settle refused', second.resolution.settled === false);
check('settle-once: state untouched',
  totalWorldSilver(second.state) === silverBefore &&
  JSON.stringify(second.state.citizens) === JSON.stringify(first.state.citizens));

// priors folded through the sole path, opposite directions
if (first.resolution.winner !== 'none') {
  const winnerId = first.resolution.winner === 'a' ? a.id : b.id;
  const loserId = first.resolution.winner === 'a' ? b.id : a.id;
  const w = first.state.citizens.find((c) => c.id === winnerId);
  const l = first.state.citizens.find((c) => c.id === loserId);
  check('winner prior +8 on quarrel:land', w?.priors?.['quarrel:land']?.weight === 8,
    JSON.stringify(w?.priors));
  check('loser prior -8 on quarrel:land', l?.priors?.['quarrel:land']?.weight === -8,
    JSON.stringify(l?.priors));
  const wGold = first.state.citizens.find((c) => c.id === winnerId)?.wealth ?? -1;
  const lGold = first.state.citizens.find((c) => c.id === loserId)?.wealth ?? -1;
  const w0 = winnerId === rich.id ? 9 : 1;
  const l0 = loserId === rich.id ? 9 : 1;
  check('winner paid exactly the stake gold, loser debited exactly',
    wGold === w0 + first.resolution.movedGold && lGold === l0 - first.resolution.movedGold,
    `winner ${w0}->${wGold}, loser ${l0}->${lGold}, moved ${first.resolution.movedGold}`);
} else {
  check('a none outcome moves no gold', first.resolution.movedGold === 0);
}

// A batch of resolutions across many pairs: conservation
// holds after every single one.
{
  let st: GameState = state0;
  const settled = new Set<string>();
  let ok = true;
  const claims = state0.citizens.slice(0, 6).map((c) => claimantOf(c, 0));
  for (let i = 0; i + 1 < claims.length; i += 2) {
    const sit: SituationRecord = {
      kind: 'quarrel',
      stake: { what: 'trade', worth: 250, public: i === 0 },
      parties: [claims[i].id, claims[i + 1].id],
      cause: 'grudge',
    };
    const r = resolveQuarrel({
      state: st, situation: sit, situationId: `batch-${i}`,
      a: claims[i], b: claims[i + 1], closeness: 0.1, month: 4, seed: i,
      settledIds: settled,
    });
    settled.add(`batch-${i}`);
    st = r.state;
    if (totalWorldSilver(st) !== silverBefore) ok = false;
  }
  check('conservation exact across a batch of resolutions', ok);
}

console.log(`chain5-quarrel-resolution: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
