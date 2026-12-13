// A group's account: what it paid, what came back, how long it has gone without, and what the present cannot say.
//
// Run: npx tsx tests/noor-brain-group-memory-test.ts
import { groupMemory, presentOf, samePresent, recordDifference, describeGroupMemory, GroupAccount, GroupYearRecord } from '../src/ai/noor-brain/economy/EconomyGroupMemory';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

const yr = (year: number, extra: Partial<GroupYearRecord> = {}): GroupYearRecord => ({
  year, households: 10, paid: 5, received: 1, deprived: false, influence: 0.5, ...extra,
});
const acct = (group: string, years: GroupYearRecord[], extra: Partial<GroupAccount> = {}): GroupAccount => ({ group, years, ...extra });

// ── 1. The totals are the record's, not the year's ─────────────────────────────────────────────────────────
{
  const a = groupMemory(acct('landless', [yr(1, { paid: 10, received: 2 }), yr(2, { paid: 10, received: 2 }), yr(3, { paid: 10, received: 2 })]));
  check('paid is the sum over the record', a.paid === 30, `${a.paid}`);
  check('received is the sum over the record', a.received === 6, `${a.received}`);
  check('net is what the group is down', a.net === 24, `${a.net}`);
  check('per household is read in the last year only', Math.abs(a.paidPerHouseholdNow - 1) < 1e-12, `${a.paidPerHouseholdNow}`);
}

// ── 2. Twenty years is not one year ────────────────────────────────────────────────────────────────────────
{
  const long = groupMemory(acct('g', Array.from({ length: 20 }, (_, i) => yr(i + 1, { deprived: true }))));
  const short = groupMemory(acct('g', [yr(1, { deprived: true })]));
  check('twenty deprived years are counted as twenty', long.deprivationYears === 20, `${long.deprivationYears}`);
  check('and as one unbroken run', long.longestRunDeprived === 20, `${long.longestRunDeprived}`);
  check('one deprived year is one', short.deprivationYears === 1, `${short.deprivationYears}`);
  const broken = groupMemory(acct('g', [yr(1, { deprived: true }), yr(2), yr(3, { deprived: true }), yr(4)]));
  check('a broken run is not one run', broken.longestRunDeprived === 1, `${broken.longestRunDeprived}`);
  check('a record that ends well is not running now', broken.currentRunDeprived === 0, `${broken.currentRunDeprived}`);
  const running = groupMemory(acct('g', [yr(1), yr(2, { deprived: true }), yr(3, { deprived: true })]));
  check('a record that ends badly is still running', running.currentRunDeprived === 2, `${running.currentRunDeprived}`);
}

// ── 3. A concession does not erase the years before it ─────────────────────────────────────────────────────
{
  const years = Array.from({ length: 10 }, (_, i) => yr(i + 1, { deprived: i < 6 }));
  const a = groupMemory(acct('g', years, { concessions: [{ year: 7, kind: 'tax', size: 0.1 }] }));
  check('the concession is counted', a.concessions === 1, `${a.concessions}`);
  check('its year is kept', a.lastConcessionYear === 7, `${a.lastConcessionYear}`);
  check('its age is counted in years of record after it', a.yearsSinceLastConcession === 3, `${a.yearsSinceLastConcession}`);
  check('the deprivation before it is still on the record', a.deprivationYears === 6, `${a.deprivationYears}`);
  const two = groupMemory(acct('g', years, { concessions: [{ year: 3, kind: 'a', size: 1 }, { year: 7, kind: 'b', size: 1 }] }));
  check('the latest concession is the one that is aged', two.lastConcessionYear === 7, `${two.lastConcessionYear}`);
  const offRecord = groupMemory(acct('g', years, { concessions: [{ year: 40, kind: 'a', size: 1 }] }));
  check('a concession dated off the record is not aged against it', offRecord.yearsSinceLastConcession === null, `${offRecord.yearsSinceLastConcession}`);
}

// ── 4. Promises: open is its own answer ────────────────────────────────────────────────────────────────────
{
  const a = groupMemory(acct('g', [yr(1)], {
    promises: [
      { year: 1, kind: 'relief', settledYear: 2, kept: true },
      { year: 1, kind: 'tax', settledYear: 3, kept: false },
      { year: 2, kind: 'land' },
    ],
  }));
  check('promises made are counted', a.promisesMade === 3, `${a.promisesMade}`);
  check('kept and broken are counted apart', a.promisesKept === 1 && a.promisesBroken === 1, `${a.promisesKept}/${a.promisesBroken}`);
  check('an unsettled promise is open, never quietly kept', a.promisesOpen === 1, `${a.promisesOpen}`);
  const settledNoVerdict = groupMemory(acct('g', [yr(1)], { promises: [{ year: 1, kind: 'x', settledYear: 2 }] }));
  check('a settlement with no verdict is still open', settledNoVerdict.promisesOpen === 1, `${settledNoVerdict.promisesOpen}`);
}

// ── 5. The same present, a different record ────────────────────────────────────────────────────────────────
{
  const a = acct('landless', [yr(1, { paid: 50, deprived: true }), yr(2, { paid: 50, deprived: true }), yr(3, { paid: 5 })]);
  const b = acct('landless', [yr(1, { paid: 0 }), yr(2, { paid: 0 }), yr(3, { paid: 5 })]);
  check('the two look the same today', samePresent(a, b));
  const ra = groupMemory(a), rb = groupMemory(b);
  const diff = recordDifference(ra, rb);
  check('and their records do not agree', diff.fields.length > 0, JSON.stringify(diff.fields.map((f) => f.field)));
  check('what they paid over the record is the first difference', diff.fields.some((f) => f.field === 'paid' && f.a === 105 && f.b === 5), JSON.stringify(diff.fields));
  check('how long they went without is the second', diff.fields.some((f) => f.field === 'longestRunDeprived' && f.a === 2 && f.b === 0), JSON.stringify(diff.fields));
  const c = acct('landless', a.years.slice());
  check('a copy has no difference at all', recordDifference(ra, groupMemory(c)).fields.length === 0);
  check('a present that differs is caught', !samePresent(a, acct('landless', [yr(1), yr(2), yr(3, { paid: 6 })])));
}

// ── 6. Influence is the caller's reading, kept honestly ────────────────────────────────────────────────────
{
  const a = groupMemory(acct('g', [yr(1, { influence: 0.2 }), yr(2, { influence: 0.4 }), yr(3, { influence: 0.35 })]));
  check('influence now is the last year', Math.abs(a.influenceNow - 0.35) < 1e-12, `${a.influenceNow}`);
  check('the move across the record is kept', Math.abs(a.influenceChange - 0.15) < 1e-12, `${a.influenceChange}`);
  check('the lowest is kept', Math.abs(a.influenceLowest - 0.2) < 1e-12, `${a.influenceLowest}`);
}

// ── 7. Nothing invented where there is no record ───────────────────────────────────────────────────────────
{
  const empty = groupMemory(acct('g', []));
  check('an empty record has no years', empty.years === 0 && empty.paid === 0, JSON.stringify({ y: empty.years, p: empty.paid }));
  check('an empty record divides by nothing', empty.paidPerHouseholdNow === 0, `${empty.paidPerHouseholdNow}`);
  check('an empty record has no concession age', empty.yearsSinceLastConcession === null);
  const noHouseholds = groupMemory(acct('g', [yr(1, { households: 0, paid: 4 })]));
  check('a group with no households does not divide by zero', noHouseholds.paidPerHouseholdNow === 0, `${noHouseholds.paidPerHouseholdNow}`);
  const present = presentOf(acct('g', [yr(1, { paid: 7, deprived: true })]));
  check('the present is the last year and nothing else', present.paidThisYear === 7 && present.deprivedThisYear === true, JSON.stringify(present));
}

// ── 8. Deprivation is only ever the caller's flag ──────────────────────────────────────────────────────────
{
  const richButFlagged = groupMemory(acct('g', [yr(1, { paid: 1000, received: 0, deprived: true })]));
  check('a group that paid a great deal is not called deprived by that', richButFlagged.deprivationYears === 1);
  const poorButNotFlagged = groupMemory(acct('g', [yr(1, { paid: 0, received: 0, deprived: false })]));
  check('a group that paid nothing is not called deprived either', poorButNotFlagged.deprivationYears === 0);
  const lines = describeGroupMemory(richButFlagged);
  check('the plain reading leads with the money', lines[0].startsWith('g: 10 households, paid 1000.00 over 1 years'), lines[0]);
  check('and says when there is no concession', describeGroupMemory(poorButNotFlagged).some((l) => l.includes('no concession on the record')));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
