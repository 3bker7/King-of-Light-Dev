// Noor Al-Shaab — Chain Step 5, NB-059 (E21): the "far ahead"
// test (NoorBrain Town.ts wantBetween + aheadOf, commit
// bdfdedd).
// COPIED the test shape + the want-finding shape, ADAPTED
// the floors, recorded:
//   - Money floor: the source's 60 gold is REFUSED, not
//     copied — measured on OUR town (30 genesis kingdoms, 300
//     citizens): wealth runs 0..12 gold (mean 4.35, p50 4, p75
//     8, p90 10, max 12; 92/300 at zero). A 60-gold floor
//     fires for 0% of pairs — a dead rule. The floor is
//     AHEAD_WEALTH_FLOOR = 10: the town's p90 (the top
//     decile), just under one day's minimum wage (12 gold —
//     the salary floor), so "far ahead" means a gap a man can
//     see in a day's work. Measured firing rates on random
//     genesis pairs: floor 5 → 31.4% (too common — that is
//     the NB-058 defect: every market meeting becomes a
//     request); floor 10 → 8.7% (the request stays the
//     exception); floor 20 → 0% (dead); floor 60 → 0%
//     (dead). Honest limit, also measured: after 12 months of
//     monthly-only driving citizens' wealth drains to ~0
//     (max 2, 81/98 at zero — the daily earning layer never
//     runs), so the money test fires for 0% there; that is
//     the monthly-driving economy, not the floor — in live
//     play citizens earn wages and the spread returns.
//   - Progress floor: the source's 0.2 is KEPT as the named
//     provisional (a 0..1 progress scale, the source's own)
//     — but NO dream-progress value exists on our Citizen
//     today, so the progress test is inert: it fires only
//     when BOTH men carry a progress value. A missing cause
//     leaves nothing (the NB-050 law) — the money half
//     decides alone until the dream mechanic supplies one.
//     Mapping progress to standing or to a prior weight was
//     REFUSED: neither is progress toward a dream, and a
//     false equivalence here would be the quiet lie NB-048
//     forbids.
//   - The defect guard (NB-058's own warning, in the source's
//     code comments: a shared want counted as a request on
//     its own made 1,703/1,776 meetings requests): a request
//     needs a shared want AND one man far ahead. The suite
//     proves the guard holds on our floor — a market where
//     everyone shares the trade want but nobody is far ahead
//     produces ZERO requests.
//   - Strictly more than twice (the source's `>`): exactly
//     twice is NOT far ahead.
// Run: bun sandbox-tests/chain5-ahead-test.ts

import {
  aheadOf,
  wantBetween,
  type WantCarrier,
} from '../src/game/localModel/townPlaces';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

function carrier(over: Partial<WantCarrier> & { id: number }): WantCarrier {
  return {
    wealth: 0,
    wants: [],
    dream: { kind: 'trade' },
    ...over,
  };
}

{
  // Money: the floor is 10 (measured — see the header). More
  // than twice AND over the floor, or nothing.
  check('NB-059: 12 vs 4 is far ahead (3x, over the 10 floor)', aheadOf(carrier({ id: 1, wealth: 12 }), carrier({ id: 2, wealth: 4 })));
  check('NB-059: 20 vs 9 is far ahead (2.2x, over the floor)', aheadOf(carrier({ id: 1, wealth: 20 }), carrier({ id: 2, wealth: 9 })));
  check('NB-059: 4 vs 2 is NOT far ahead (2x but under the floor — a trivial gap)', !aheadOf(carrier({ id: 1, wealth: 4 }), carrier({ id: 2, wealth: 2 })));
  check('NB-059: 9 vs 4 is NOT far ahead (2.25x but under the floor)', !aheadOf(carrier({ id: 1, wealth: 9 }), carrier({ id: 2, wealth: 4 })));
  check('NB-059: 10 vs 4 is NOT far ahead (exactly the floor is not MORE than it — strict)', !aheadOf(carrier({ id: 1, wealth: 10 }), carrier({ id: 2, wealth: 4 })));
  check('NB-059: 11 vs 5 is far ahead (2.2x, just over the floor)', aheadOf(carrier({ id: 1, wealth: 11 }), carrier({ id: 2, wealth: 5 })));
  check('NB-059: equal wealth is never far ahead', !aheadOf(carrier({ id: 1, wealth: 8 }), carrier({ id: 2, wealth: 8 })));
  check('NB-059: two broke men are never far ahead (0 vs 0)', !aheadOf(carrier({ id: 1, wealth: 0 }), carrier({ id: 2, wealth: 0 })));
  check('NB-059: the poorer man is not ahead of the richer one', !aheadOf(carrier({ id: 1, wealth: 4 }), carrier({ id: 2, wealth: 12 })));
  // The 60-gold floor is dead on our scale: a man with 60
  // would be far ahead of anyone, but nobody in our town
  // has 60 — the suite pins the ADAPTED floor instead.
  check('NB-059: the adapted floor is 10, not 60 (60 fires for 0% of our pairs)', aheadOf(carrier({ id: 1, wealth: 11 }), carrier({ id: 2, wealth: 5 })) && !aheadOf(carrier({ id: 1, wealth: 4 }), carrier({ id: 2, wealth: 2 })));
}

{
  // Progress: the source's 0.2 floor, inert without a value.
  const withProgress = (id: number, wealth: number, progress: number) =>
    carrier({ id, wealth, dream: { kind: 'trade', progress } });
  check('NB-059: 0.5 vs 0.2 progress is far ahead (2.5x, over the 0.2 floor)', aheadOf(withProgress(1, 0, 0.5), withProgress(2, 0, 0.2)));
  check('NB-059: 0.3 vs 0.2 progress is NOT far ahead (1.5x)', !aheadOf(withProgress(1, 0, 0.3), withProgress(2, 0, 0.2)));
  check('NB-059: 0.15 vs 0.05 progress is NOT far ahead (3x but under the floor)', !aheadOf(withProgress(1, 0, 0.15), withProgress(2, 0, 0.05)));
  check('NB-059: progress alone can make a man far ahead (no money gap at all)', aheadOf(withProgress(1, 0, 0.6), withProgress(2, 0, 0.1)));
  // No progress value on either side: the progress test is
  // skipped — a missing cause leaves nothing, the money half
  // decides alone.
  check('NB-059: with no progress on either side, only money decides', aheadOf(carrier({ id: 1, wealth: 12 }), carrier({ id: 2, wealth: 4 })) && !aheadOf(carrier({ id: 1, wealth: 4 }), carrier({ id: 2, wealth: 2 })));
  check('NB-059: with progress on one side only, the progress test does not fire', !aheadOf(withProgress(1, 0, 0.9), carrier({ id: 2, wealth: 0 })));
}

{
  // wantBetween: the shared want + who is ahead, or null.
  const trader = (id: number, wealth: number, kind = 'trade', strength = 0.9) =>
    carrier({ id, wealth, wants: [{ kind, strength, active: true }], dream: { kind } });
  const shared = wantBetween(trader(1, 12), trader(2, 4));
  check('NB-059: a shared want with one man far ahead names the want AND the man (a request)', shared !== null && shared.want === 'trade' && shared.ahead !== null && shared.ahead.id === 1, JSON.stringify(shared));
  const even = wantBetween(trader(1, 4), trader(2, 4));
  check('NB-059: a shared want with nobody ahead names the want and NOBODY (a rivalry, not a request)', even !== null && even.want === 'trade' && even.ahead === null, JSON.stringify(even));
  const none = wantBetween(trader(1, 12, 'trade'), trader(2, 4, 'faith'));
  check('NB-059: no shared want at all is null (nothing to ask about)', none === null);
  // One man's strongest want lives among the other's active
  // wants (not as his strongest): still a shared want.
  const a = carrier({ id: 1, wealth: 12, wants: [{ kind: 'trade', strength: 0.9, active: true }, { kind: 'land', strength: 0.5, active: true }], dream: { kind: 'trade' } });
  const b = carrier({ id: 2, wealth: 4, wants: [{ kind: 'land', strength: 0.9, active: true }, { kind: 'trade', strength: 0.4, active: true }], dream: { kind: 'land' } });
  const cross = wantBetween(a, b);
  check('NB-059: the shared want is found even when it is not both men’s strongest', cross !== null && cross.want === 'trade' && cross.ahead !== null && cross.ahead.id === 1, JSON.stringify(cross));
  // Inactive wants never count.
  const c = carrier({ id: 1, wealth: 12, wants: [{ kind: 'trade', strength: 0.9, active: false }], dream: { kind: 'trade' } });
  check('NB-059: a dead want is not a shared want', wantBetween(c, trader(2, 4)) === null);
}

{
  // THE NB-058 DEFECT GUARD: a market where everyone shares
  // the trade want but nobody is far ahead must produce ZERO
  // requests — the shared want alone never makes a request.
  const market = Array.from({ length: 10 }, (_, i) => carrier({ id: i + 1, wealth: 3 + (i % 3), wants: [{ kind: 'trade', strength: 0.8, active: true }], dream: { kind: 'trade' } }));
  let requests = 0;
  let rivalries = 0;
  for (let i = 0; i < market.length; i++) {
    for (let j = i + 1; j < market.length; j++) {
      const w = wantBetween(market[i], market[j]);
      if (w && w.ahead) requests++;
      else if (w) rivalries++;
    }
  }
  check('NB-059: a market of equals sharing one want makes ZERO requests (the NB-058 defect does not return)', requests === 0, `${requests} requests`);
  check('NB-059: …and every pair there is a rivalry, not a request', rivalries === 45, `${rivalries} rivalries`);
  // One rich man walks in: HE is asked, and only he is.
  const rich = carrier({ id: 99, wealth: 12, wants: [{ kind: 'trade', strength: 0.8, active: true }], dream: { kind: 'trade' } });
  const asks = market.filter((m) => {
    const w = wantBetween(rich, m);
    return w !== null && w.ahead !== null && w.ahead.id === 99;
  }).length;
  check('NB-059: one man far ahead IS asked by the whole market', asks === 10, `${asks}/10 ask him`);
}

console.log(`\n==== NB-059 AHEAD TEST RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
