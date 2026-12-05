// What the men who watched a quarrel now think of the two who fought it, and how far a story carries.
// Run: npx tsx tests/noor-brain-reputation-test.ts
import { newMind } from '../src/ai/noor-brain/Dialogue';
import { claimantOf, quarrel, type Stake } from '../src/ai/noor-brain/Quarrel';
import { witnessed, heardOf, standingAfter } from '../src/ai/noor-brain/Reputation';
import { newBook } from '../src/ai/noor-brain/Memory';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const SEED = 4242, MONTH = 100;
const stake: Stake = { what: 'land', worth: 400, public: true };
const book = newBook();
const strong = claimantOf({ ...newMind(2, SEED), standing: 0.9, wealth: 900 }, SEED, MONTH);
const weak = claimantOf({ ...newMind(1, SEED), standing: 0.05, wealth: 20 }, SEED, MONTH);
const result = quarrel(strong, weak, stake, book, MONTH, SEED);
const onlookers = [claimantOf(newMind(30, SEED), SEED, MONTH), claimantOf(newMind(31, SEED), SEED, MONTH), claimantOf(newMind(32, SEED), SEED, MONTH)];

const seen = witnessed(result, strong, weak, onlookers);
console.log(`the quarrel ended: ${result.winner} (${result.why})`);
console.log('what the onlookers think now:', JSON.stringify(seen));
const winnerId = result.winner === 'a' ? strong.m.id : weak.m.id;
const loserId = result.winner === 'a' ? weak.m.id : strong.m.id;
check('every onlooker moves his view of the two men', seen.length >= onlookers.length, `${seen.length} changes for ${onlookers.length} onlookers`);
check('the winner is thought better of and the loser worse', seen.some((c) => c.subject === winnerId && c.delta > 0) && seen.some((c) => c.subject === loserId && c.delta < 0));
check('and every change says what the man saw', seen.every((c) => c.saw && c.why.length > 5));

{
  const friend = claimantOf({ ...newMind(40, SEED), closeness: { 1: 1 } }, SEED, MONTH);
  const stranger = claimantOf({ ...newMind(41, SEED), closeness: {} }, SEED, MONTH);
  const f = witnessed(result, strong, weak, [friend, stranger]);
  const df = Math.abs(f.find((c) => c.viewer === 40 && c.subject === 1)?.delta ?? 0);
  const ds = Math.abs(f.find((c) => c.viewer === 41 && c.subject === 1)?.delta ?? 0);
  check('a man close to the loser is moved less against him than a stranger is', df < ds, `${df.toFixed(4)} against ${ds.toFixed(4)}`);
}

{
  const privateQuarrel = quarrel(strong, weak, { what: 'land', worth: 400, public: false }, book, MONTH, SEED);
  check('a quarrel with no witnesses moves no view, even with men standing there', witnessed(privateQuarrel, strong, weak, onlookers).length === 0);
  check('and no story of it carries', heardOf(privateQuarrel, strong, weak, [claimantOf({ ...newMind(52, SEED), closeness: { 30: 1 } }, SEED, MONTH)], 30).length === 0);
}
{
  const open = { ...result, winner: 'none' as const };
  check('a thing left open moves nobody', witnessed(open, strong, weak, onlookers).length === 0);
}

{
  const listener = claimantOf({ ...newMind(50, SEED), closeness: { 30: 0.8 } }, SEED, MONTH);
  const strangerListener = claimantOf({ ...newMind(51, SEED), closeness: {} }, SEED, MONTH);
  const heard = heardOf(result, strong, weak, [listener], 30);
  const heardFromStranger = heardOf(result, strong, weak, [strangerListener], 30);
  console.log('what a friend\'s story does:', JSON.stringify(heard));
  check('a story from a friend moves a view', heard.length > 0);
  check('but less than seeing it', heard.every((c) => Math.abs(c.delta) < 0.12));
  check('and a story from a stranger moves nothing', heardFromStranger.length === 0);
  check('nobody is ever told about himself', heard.every((c) => c.subject !== 50));
}

{
  const total = standingAfter([...seen, ...heardOf(result, strong, weak, [claimantOf(newMind(60, SEED), SEED, MONTH)], 30)]);
  check('the town\'s view adds up per pair of men', total.size > 0, `${total.size} pairs`);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);

// how far a story travels through a town, and whether it dies out
{
  const { spreadStory } = await import('../src/ai/noor-brain/Reputation');
  const r = (() => { let x = 7; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; })();
  // a town of 300 where every man is close to a few others, drawn from the same generator
  const town = Array.from({ length: 300 }, (_, i) => {
    const m = newMind(1000 + i, SEED);
    const closeness: Record<number, number> = {};
    for (let k = 0; k < 4; k++) closeness[1000 + Math.floor(r() * 300)] = 0.4 + r() * 0.6;
    return claimantOf({ ...m, closeness }, SEED, MONTH);
  });
  const start = [town[0], town[1], town[2]];
  const first = witnessed(result, strong, weak, start);
  const spread = spreadStory(result, strong, weak, start, town, first);
  const seenFirst = new Set(first.map((c) => c.viewer));
  const heardOnly = spread.reached.filter((id) => !seenFirst.has(id));
  console.log(`a story of the quarrel: ${start.length} saw it, ${heardOnly.length} more heard of it, ${spread.hops} hops, ${spread.changes.length} changes of view`);
  check('a story reaches men who were not there', heardOnly.length > 0, `${heardOnly.length} heard`);
  check('and it dies out instead of reaching the whole town', heardOnly.length < town.length - 10, `${heardOnly.length} of ${town.length}`);
  check('the men who were told carry the story in their own words', spread.changes.filter((c) => !c.saw).every((c) => c.why.includes('heard from')));
  const privateQuarrel2 = quarrel(strong, weak, { what: 'land', worth: 400, public: false }, book, MONTH, SEED);
  check('a quarrel nobody saw does not spread at all', spreadStory(privateQuarrel2, strong, weak, start, town, []).reached.length === 0);
}
