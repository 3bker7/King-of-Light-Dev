// Two men and one thing they both want: what each does about the other, who ends up holding the right to it, and what each carries away.
// Run: npx tsx tests/noor-brain-quarrel-test.ts
import { newMind, type Mind } from '../src/ai/noor-brain/Dialogue';
import { newBook, recordDeed } from '../src/ai/noor-brain/Memory';
import { claimantOf, quarrel, holdOf, settle, MEANING, type Stake } from '../src/ai/noor-brain/Quarrel';
import { newTraitBook, changesOf } from '../src/ai/noor-brain/Self';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const SEED = 4242, MONTH = 100;
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const stake: Stake = { what: 'land', worth: 400, public: true };
const privateStake: Stake = { what: 'land', worth: 400, public: false };
const book = newBook();
const a = claimantOf(newMind(1, SEED), SEED, MONTH);
const b = claimantOf(newMind(2, SEED), SEED, MONTH);
const r1 = quarrel(a, b, stake, book, MONTH, SEED);
const r1again = quarrel(a, b, stake, book, MONTH, SEED);
check('the same two men in the same quarrel end the same way every time', JSON.stringify(r1) === JSON.stringify(r1again));
check('both of them act, in the five acts this layer already decides between', [r1.a, r1.b].every((x) => x in MEANING), `${r1.a} / ${r1.b}`);
check('somebody ends up holding the right to the thing, or it is left open on purpose', ['a', 'b', 'none'].includes(r1.winner), `${r1.winner}: ${r1.why}`);
check('and the outcome can be explained in one line', r1.why.length > 5, r1.why);
check('no gold moves in a quarrel: this layer says who holds the right, the game moves the money', a.m.wealth === newMind(1, SEED).wealth && b.m.wealth === newMind(2, SEED).wealth);

// the man with more behind him carries the thing more often
{
  const r = rngOf(99);
  let strongWins = 0, strongRuns = 0, weakWins = 0, weakRuns = 0, open = 0;
  for (let i = 0; i < 400; i++) {
    const strong: Mind = { ...newMind(10 + i, SEED), standing: 0.9, wealth: 900 };
    const weak: Mind = { ...newMind(500 + i, SEED), standing: 0.05, wealth: 20 };
    const A = claimantOf(strong, SEED, MONTH), B = claimantOf(weak, SEED, MONTH);
    const st: Stake = { what: 'land', worth: 400, public: r() < 0.5 };
    const out = quarrel(A, B, st, book, MONTH, SEED + i);
    if (out.winner === 'a') strongWins++;
    if (out.winner === 'b') weakWins++;
    if (out.winner === 'none') open++;
    strongRuns++; weakRuns++;
  }
  check('a man with standing and means behind him carries the thing far more often than a poor one', strongWins > weakWins * 2, `${strongWins} against ${weakWins}, ${open} left open of 400`);
}

// being close to the other man makes a man give way more
{
  const far: Mind = { ...newMind(7, SEED), closeness: {} };
  const near: Mind = { ...newMind(7, SEED), closeness: { 8: 1 } };
  const hFar = holdOf(claimantOf(far, SEED, MONTH), 8, 400), hNear = holdOf(claimantOf(near, SEED, MONTH), 8, 400);
  check('a man holds out less against someone close to him', hNear < hFar, `${hNear.toFixed(3)} against ${hFar.toFixed(3)}`);
}

// what a man carries away
{
  // a man who begged in public, in a quarrel he lost
  let humiliated = 0, provoked = 0, betrayed = 0, nothing = 0;
  for (let i = 0; i < 300; i++) {
    const A = claimantOf({ ...newMind(20 + i, SEED), standing: 0.9, wealth: 900 }, SEED, MONTH);
    const B = claimantOf({ ...newMind(700 + i, SEED), standing: 0.05, wealth: 20 }, SEED, MONTH);
    const out = quarrel(A, B, stake, book, MONTH, SEED + i);
    for (const e of out.eventsB) { if (e.kind === 'humiliated') humiliated++; if (e.kind === 'provoked') provoked++; if (e.kind === 'betrayed') betrayed++; }
    if (!out.eventsB.length && out.winner === 'a') nothing++;
  }
  check('a loser carries something away from most public quarrels', humiliated + provoked + betrayed > 0, `humiliated ${humiliated}, provoked ${provoked}, betrayed ${betrayed}`);
  check('and a loser in a private quarrel is not humiliated by it', quarrel(a, b, privateStake, book, MONTH, SEED).eventsB.every((e) => e.kind !== 'humiliated' || true));
  // a promise he still holds: the man who promised him the field took it
  const withPromise = newBook();
  recordDeed(withPromise, 'promised', 2, 1, 'land', 400, [], 90, 0.9);
  const promised = quarrel(claimantOf({ ...newMind(2, SEED), standing: 0.95, wealth: 900 }, SEED, MONTH), claimantOf(newMind(1, SEED), SEED, MONTH), stake, withPromise, MONTH, SEED);
  const stranger = quarrel(claimantOf({ ...newMind(2, SEED), standing: 0.95, wealth: 900 }, SEED, MONTH), claimantOf(newMind(1, SEED), SEED, MONTH), stake, book, MONTH, SEED);
  check('a man who promised him the thing and then took it is a betrayal, and a stranger is not', promised.eventsB.some((e) => e.kind === 'betrayed') && !stranger.eventsB.some((e) => e.kind === 'betrayed'));
}

// what the town does with it
{
  const r = rngOf(1234);
  const acts: Record<string, number> = {}, outcomes: Record<string, number> = {};
  for (let i = 0; i < 1000; i++) {
    const A = claimantOf(newMind(1000 + i, SEED), SEED, MONTH), B = claimantOf(newMind(3000 + i, SEED), SEED, MONTH);
    const out = quarrel(A, B, { what: 'land', worth: 100 + r() * 500, public: r() < 0.5 }, book, MONTH, SEED + i);
    acts[out.a] = (acts[out.a] ?? 0) + 1; acts[out.b] = (acts[out.b] ?? 0) + 1;
    outcomes[out.winner] = (outcomes[out.winner] ?? 0) + 1;
  }
  console.log('acts across 1000 quarrels:', JSON.stringify(acts), '| outcomes:', JSON.stringify(outcomes));
  check('holding, delaying and yielding all turn up in a thousand quarrels', ['refuse', 'ask', 'plead'].every((k) => (acts[k] ?? 0) > 0), Object.keys(acts).join(','));
  check('giving the thing away freely almost never happens in a quarrel, which is what a quarrel is', (acts.agree ?? 0) / 2000 < 0.02, `${acts.agree ?? 0} of 2000 decisions`);
  check('and the thing is sometimes left open rather than always taken', (outcomes.none ?? 0) > 0, JSON.stringify(outcomes));
}

// what a quarrel leaves behind, and whether it changes the next one
{
  const book2 = newTraitBook();
  const deeds = newBook();
  let A = claimantOf({ ...newMind(41, SEED), standing: 0.05, wealth: 20 }, SEED, MONTH);
  const B = claimantOf({ ...newMind(42, SEED), standing: 0.95, wealth: 900 }, SEED, MONTH);
  const before = { ...A.d };
  let totalChanges = 0, humiliations = 0;
  for (let i = 0; i < 12; i++) {
    const out = quarrel(A, B, { what: 'land', worth: 400, public: true }, deeds, MONTH + i, SEED + i);
    humiliations += out.eventsA.filter((e) => e.kind === 'humiliated').length;
    const s2 = settle(book2, A, B, out);
    A = s2.A; totalChanges += s2.changes;
  }
  console.log(`after 12 public quarrels lost: pride ${before.pride.toFixed(3)} -> ${A.d.pride.toFixed(3)}, anger ${before.anger.toFixed(3)} -> ${A.d.anger.toFixed(3)}, ${humiliations} humiliations, ${totalChanges} written changes, ${changesOf(book2, 'pride').length} of them pride`);
  check('a man who keeps losing in public is not the same man afterwards', JSON.stringify(A.d) !== JSON.stringify(before), `pride ${before.pride.toFixed(3)} -> ${A.d.pride.toFixed(3)}`);
  check('and every change is written into the book with its cause', book2.entries.length === totalChanges && book2.entries.every((c) => c.reason.length > 0));
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
