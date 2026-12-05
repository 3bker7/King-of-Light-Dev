// Where situations come from: a town of men going where their lives take them, meeting, and something or nothing coming of it.
// Run: npx tsx tests/noor-brain-town-meetings-test.ts
import { newMind } from '../src/ai/noor-brain/Dialogue';
import { newBook, recordDeed } from '../src/ai/noor-brain/Memory';
import { claimantOf } from '../src/ai/noor-brain/Quarrel';
import { roundOf, gather, monthInTown, PLACE_OF_WANT, type Meeting, type Place } from '../src/ai/noor-brain/Town';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const SEED = 4242, MONTHS = 12, PEOPLE = 300;
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const tally = (ms: Meeting[]) => ms.reduce((m: Record<string, number>, x) => ((m[x.kind] = (m[x.kind] ?? 0) + 1), m), {});

function run(seed: number) {
  const r = rngOf(seed);
  const book = newBook();
  // each man knows a few of his neighbours before the first month: a town where nobody has ever met anybody is not a town
  const people = Array.from({ length: PEOPLE }, (_, i) => {
    const m = newMind(i + 1, SEED);
    const closeness: Record<number, number> = {};
    for (let k = 0; k < 6; k++) closeness[1 + Math.floor(r() * PEOPLE)] = 0.35 + r() * 0.5;
    return claimantOf({ ...m, closeness }, SEED, 1);
  });
  for (let i = 0; i < 120; i++) {
    const a = 1 + Math.floor(r() * PEOPLE), b = 1 + Math.floor(r() * PEOPLE);
    if (a === b) continue;
    recordDeed(book, i % 3 === 0 ? 'broken' : 'wronged', a, b, 'land', 40 + Math.floor(r() * 200), [], 2, 0.9);
  }
  const goldBefore = people.reduce((s, p) => s + p.m.wealth, 0);
  const all: Meeting[] = [];
  for (let month = 1; month <= MONTHS; month++) all.push(...monthInTown(people, book, month, SEED, r));
  const goldAfter = people.reduce((s, p) => s + p.m.wealth, 0);
  return { all, goldBefore, goldAfter, people };
}

const first = run(11);
const t1 = tally(first.all);
console.log('one seed, twelve months:', JSON.stringify(t1));
console.log(`meetings: ${first.all.length}, per month ${(first.all.length / MONTHS).toFixed(0)}`);

{
  const byPlace = gather(first.people, 1);
  const where = Object.fromEntries((Object.keys(byPlace) as Place[]).map((p) => [p, byPlace[p].length]));
  console.log('where the town is in a month:', JSON.stringify(where));
  check('every place the game has is used', (Object.values(where) as number[]).every((n) => n > 0), JSON.stringify(where));
  const c = first.people[0];
  check('a man goes where his own want points', roundOf(c, 1) === PLACE_OF_WANT[c.dream.kind] || c.hopes.some((h) => h.active && PLACE_OF_WANT[h.kind] === roundOf(c, 1)), `${c.dream.kind} -> ${roundOf(c, 1)}`);
}

check('men do meet, and often', first.all.length > PEOPLE, `${first.all.length} meetings in a year`);
check('and most meetings are nothing, as they are in a town', (t1.nothing ?? 0) / first.all.length > 0.3, `${(((t1.nothing ?? 0) / first.all.length) * 100).toFixed(0)}% nothing`);
check('a meeting can become a quarrel, a request, a kindness or a slight', ['quarrel', 'request', 'kindness', 'slight'].every((k) => (t1[k] ?? 0) > 0), JSON.stringify(t1));
check('no gold moves anywhere in the town', first.goldBefore === first.goldAfter);
check('a quarrel says which of the two things made it: an old wrong, or two men wanting the same thing', first.all.filter((m) => m.kind === 'quarrel').every((m) => m.why.includes('old wrong') || m.why.includes('both wanted')));

{
  const runs = [11, 12, 13].map((s) => run(s));
  const shapes = runs.map((x) => { const t = tally(x.all); return { total: x.all.length, quarrel: t.quarrel ?? 0, request: t.request ?? 0, kindness: t.kindness ?? 0, slight: t.slight ?? 0, nothing: t.nothing ?? 0 }; });
  console.log('three towns, three seeds:', JSON.stringify(shapes));
  const sameTotal = new Set(shapes.map((s) => s.total)).size === 1;
  const sameMix = new Set(shapes.map((s) => `${s.quarrel}/${s.request}/${s.kindness}/${s.slight}`)).size === 1;
  check('the same town on different seeds produces different stories', !(sameTotal && sameMix), JSON.stringify(shapes.map((s) => s.quarrel)));
  check('but the shape of a town holds: every seed has every kind', runs.every((x) => { const t = tally(x.all); return ['quarrel', 'request', 'kindness', 'slight', 'nothing'].every((k) => (t[k] ?? 0) > 0); }));
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
