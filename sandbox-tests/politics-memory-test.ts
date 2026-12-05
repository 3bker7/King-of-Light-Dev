// Noor Al-Shaab — Politics substrate (political-economy note §0/§1/§5):
// the decree-memory unit harness.
// Run: bun sandbox-tests/politics-memory-test.ts
//
// Proves the SUBSTRATE laws before any channel is wired:
//  - a royal act is recorded as a dated, amount-carrying memory entry;
//    same month + same kind merges (amounts sum); the list is capped
//    and entries older than the horizon are pruned at record time.
//  - recording is immutable (the input array is never mutated).
//  - perceived security is a pure READ over the citizen's OWN entries:
//    grants raise it, takes lower it, a broken covenant costs more
//    than an equal take (credibility breaks fast — Sussman & Yafeh),
//    and every impact decays with age.
//  - trait weighting is the citizen's own: a cautious (stingy) citizen
//    feels the same take harder than a generous one; trust in the king
//    (opinionOfKing) tilts the reading.
//  - NO memory => NO politics effect: founderDefers is false and tax
//    compliance is exactly 1 for a citizen who experienced nothing.
//  - compliance never exceeds 1 (justice cannot over-collect) and
//    never falls below its floor however black the history.
//  - the display summary is a read-time aggregation: it mutates
//    nothing and stores nothing.
import {
  ROYAL_MEMORY_CAP,
  founderDefers,
  justiceBalance,
  perceivedSecurity,
  recordRoyalAct,
  sanitizeRoyalMemoryOnHydrate,
  summarizePoliticsForDisplay,
  taxCompliance,
} from '../src/game/royalMemory';
import { createFreshGameState } from '../src/game/gameState';
import type { Citizen, RoyalMemoryEntry } from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL  ${name} ${detail}`); }
}

const M = 20; // "current month" for the fixtures
function citizenWith(entries: RoyalMemoryEntry[] | undefined, over: Partial<Citizen> = {}): Citizen {
  const s = createFreshGameState(13, undefined, () => 0.5);
  const base = s.citizens[0];
  return {
    ...base,
    opinionOfKing: 0,
    traits: {
      generosity: 'balanced',
      sociability: 'balanced',
      ambition: 'balanced',
      honesty: 'balanced',
      piety: 'balanced',
    },
    royalMemory: entries,
    ...over,
  };
}
const e = (month: number, kind: RoyalMemoryEntry['kind'], amount: number): RoyalMemoryEntry => ({ month, kind, amount });

// ── recording ────────────────────────────────────────────────────────
{
  const start: RoyalMemoryEntry[] = [e(10, 'grant_received', 30)];
  const next = recordRoyalAct(start, 12, 'take_suffered', 40);
  check('record appends a dated entry', next.length === 2 && next[1].kind === 'take_suffered' && next[1].month === 12);
  check('record is immutable (input untouched)', start.length === 1);
  const merged = recordRoyalAct(next, 12, 'take_suffered', 10);
  check('same month+kind merges amounts', merged.length === 2 && merged[1].amount === 50);
  let many: RoyalMemoryEntry[] | undefined = undefined;
  for (let i = 0; i < ROYAL_MEMORY_CAP + 10; i++) {
    many = recordRoyalAct(many, 100 + i, 'take_suffered', 5);
  }
  check('memory is capped', (many?.length ?? 0) <= ROYAL_MEMORY_CAP, `len=${many?.length}`);
  const pruned = recordRoyalAct([e(0, 'grant_received', 10)], 30, 'take_suffered', 5);
  check('entries past the horizon are pruned at record time', pruned.length === 1 && pruned[0].kind === 'take_suffered');
  check('zero/negative amounts record nothing', recordRoyalAct(undefined, 5, 'take_suffered', 0).length === 0);
}

// ── perceived security: signs, asymmetry, decay ─────────────────────
{
  const none = citizenWith(undefined);
  check('no memory -> security is the neutral tilt (0 at opinion 0)', perceivedSecurity(none, M) === 0);
  const granted = citizenWith([e(M, 'grant_received', 100)]);
  check('a grant received raises security', perceivedSecurity(granted, M) > 0);
  const taken = citizenWith([e(M, 'take_suffered', 100)]);
  check('a take suffered lowers security', perceivedSecurity(taken, M) < 0);
  const broken = citizenWith([e(M, 'covenant_broken', 0)]);
  const takenBig = citizenWith([e(M, 'take_suffered', 200)]);
  check('a broken covenant costs more than a heavy take (breaks fast)',
    perceivedSecurity(broken, M) < perceivedSecurity(takenBig, M),
    `broken=${perceivedSecurity(broken, M)} take=${perceivedSecurity(takenBig, M)}`);
  const fresh = citizenWith([e(M, 'take_suffered', 100)]);
  const stale = citizenWith([e(M - 12, 'take_suffered', 100)]);
  check('impacts decay with age', Math.abs(perceivedSecurity(stale, M)) < Math.abs(perceivedSecurity(fresh, M)));
  const trusted = citizenWith([e(M, 'take_suffered', 100)], { opinionOfKing: 80 });
  check('trust in the king cushions the same take', perceivedSecurity(trusted, M) > perceivedSecurity(fresh, M));
  const cautious = citizenWith([e(M, 'take_suffered', 100)], {
    traits: { generosity: 'stingy', sociability: 'balanced', ambition: 'balanced', honesty: 'balanced', piety: 'balanced' },
  });
  const easy = citizenWith([e(M, 'take_suffered', 100)], {
    traits: { generosity: 'generous', sociability: 'balanced', ambition: 'balanced', honesty: 'balanced', piety: 'balanced' },
  });
  check('the cautious feel the same take harder than the generous',
    perceivedSecurity(cautious, M) < perceivedSecurity(easy, M),
    `cautious=${perceivedSecurity(cautious, M)} generous=${perceivedSecurity(easy, M)}`);
  const wild = citizenWith([e(M, 'covenant_broken', 0), e(M, 'rate_raised', 50), e(M, 'take_suffered', 9999)]);
  const v = perceivedSecurity(wild, M);
  check('security is bounded to [-100, 100]', v >= -100 && v <= 100, `v=${v}`);
}

// ── founder gate inputs ──────────────────────────────────────────────
{
  check('no memory -> never defers (substrate inert)', founderDefers(citizenWith(undefined), M) === false);
  // Moderate scarring: one sudden raise a season ago + a real take.
  // Traits decide here — that is the gate's whole point.
  const scarred = [e(M - 3, 'rate_raised', 15), e(M, 'take_suffered', 80)];
  const bold = citizenWith(scarred, {
    traits: { generosity: 'balanced', sociability: 'balanced', ambition: 'ambitious', honesty: 'balanced', piety: 'balanced' },
  });
  const timid = citizenWith(scarred, {
    traits: { generosity: 'stingy', sociability: 'balanced', ambition: 'content', honesty: 'balanced', piety: 'balanced' },
  });
  check('same scars: the ambitious still commits', founderDefers(bold, M) === false,
    `security=${perceivedSecurity(bold, M)}`);
  check('same scars: the content + cautious defers', founderDefers(timid, M) === true,
    `security=${perceivedSecurity(timid, M)}`);
  // A fresh nightmare (shock + broken covenant + heavy take) stops
  // even the balanced — and time plus real generosity heals it.
  const nightmare = [e(M - 8, 'rate_raised', 30), e(M - 8, 'take_suffered', 150), e(M - 8, 'covenant_broken', 0)];
  const healed = citizenWith([...nightmare, e(M, 'grant_received', 300), e(M - 1, 'covenant_kept', 0), e(M, 'land_approved', 0)]);
  check('old scars + recent generosity: the gate re-opens', founderDefers(healed, M) === false,
    `security=${perceivedSecurity(healed, M)}`);
  const freshNightmare = citizenWith(nightmare.map((x) => ({ ...x, month: M })));
  check('the same nightmare while fresh stops even the balanced', founderDefers(freshNightmare, M) === true,
    `security=${perceivedSecurity(freshNightmare, M)}`);
}

// ── justice / compliance ─────────────────────────────────────────────
{
  check('no memory -> compliance exactly 1', taxCompliance(citizenWith(undefined), M) === 1);
  check('no memory -> justice balance is the neutral tilt (0)', justiceBalance(citizenWith(undefined), M) === 0);
  const favoured = citizenWith([e(M, 'grant_received', 200), e(M, 'covenant_kept', 0)]);
  check('positive justice never over-collects (compliance <= 1)', taxCompliance(favoured, M) === 1);
  const wronged = citizenWith([e(M, 'rate_raised', 25), e(M - 1, 'rate_raised', 25), e(M, 'covenant_broken', 0)]);
  check('arbitrary history opens a collection gap', taxCompliance(wronged, M) < 1,
    `compliance=${taxCompliance(wronged, M)}`);
  const black = citizenWith(Array.from({ length: 10 }, (_, i) => e(M - i, 'covenant_broken', 0)));
  check('compliance has a floor however black the history', taxCompliance(black, M) >= 0.35,
    `compliance=${taxCompliance(black, M)}`);
}

// ── display summary: read-time only ──────────────────────────────────
{
  const a = citizenWith([e(M, 'grant_received', 100)]);
  const b = citizenWith([e(M, 'covenant_broken', 0)]);
  const before = JSON.stringify([a, b]);
  const sum = summarizePoliticsForDisplay([a, b], M);
  check('display summary mutates nothing', JSON.stringify([a, b]) === before);
  check('display summary reports both channels',
    typeof sum.meanPerceivedSecurity === 'number' && typeof sum.meanTaxCompliance === 'number');
  check('display summary of an unexperienced population is neutral',
    summarizePoliticsForDisplay([citizenWith(undefined)], M).meanTaxCompliance === 1);
}

// ── hydrate sanitization ─────────────────────────────────────────────
{
  const clean = sanitizeRoyalMemoryOnHydrate([
    { month: 3, kind: 'grant_received', amount: 25 },
    { month: -2, kind: 'take_suffered', amount: 10 },
    { month: 4, kind: 'mind_control', amount: 10 },
    { month: 5, kind: 'take_suffered', amount: -7 },
    'garbage',
    null,
  ]);
  check('hydrate keeps only well-formed entries', !!clean && clean.length === 1 && clean[0].kind === 'grant_received',
    `clean=${JSON.stringify(clean)}`);
  check('hydrate of nothing is undefined (absent stays absent)', sanitizeRoyalMemoryOnHydrate(undefined) === undefined);
  check('hydrate of an empty list is undefined', sanitizeRoyalMemoryOnHydrate([]) === undefined);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) { console.log('FAILURES:', failures.join(' | ')); process.exit(1); }
