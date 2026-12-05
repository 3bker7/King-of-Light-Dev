// King's choice list, charisma, impressions, memory and openings. New file. Run: npx tsx tests/noor-brain-choices-test.ts
import { newMind, KING, TOPICS, type Mind, type Context, type Meaning, type Act } from '../src/ai/noor-brain/Dialogue';
import { makeRng, hashInts } from '../src/ai/noor-brain/NoorBrain';
import { newBook, recordLine, recordDeed, tell, holds, memoryOf, retention, type Book } from '../src/ai/noor-brain/Memory';
import { newCapital, fadeImpressions, contradictions, publicity, LOSS_AVERSION, GAIN } from '../src/ai/noor-brain/Charisma';
import { kingOptions, choose, opposed } from '../src/ai/noor-brain/Choices';
import { openingsFor } from '../src/ai/noor-brain/Openings';
import type { MoralWeights } from '../src/ai/noor-brain/Morals';

let pass = 0, fail = 0;
const failures: string[] = [];
function check(n: string, c: boolean, d = '') { if (c) pass++; else { fail++; failures.push('FAIL ' + n + ' ' + d); } }
const SEED = 7;
const CTX: Context = { month: 10, seed: SEED, listenerStanding: 0.3, watched: 0 };
const W = (o: Partial<MoralWeights>): MoralWeights => ({ care: 0.5, fairness: 0.5, loyalty: 0.5, authority: 0.5, sanctity: 0.5, ...o });
const base = { traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0.8, piety: 0 }, culture: { dims: { powerDistance: 0.5, tightness: 0.5 } } };
const mk = (id: number, o: Partial<Mind> = {}) => newMind(id, SEED, { ...base, ...o });
const king = mk(KING, { standing: 1 });
const M = (act: Act, topic: any, stance: number, amount = 0.4): Meaning => ({ act, topic, stance, amount, sincere: true, why: [] });
const crowd = (n: number, from = 100) => Array.from({ length: n }, (_, i) => from + i);
const pop = (extra: number[] = []) => [...crowd(40), ...extra];

// 1. the options are a real choice, and contradiction comes from the record
{
  const taxman = mk(50, { moral: W({}) }); taxman.opinion.tax = -0.7; taxman.interest.tax = -0.7;
  const empty = newBook();
  const c0 = kingOptions(king, taxman, empty, CTX, pop(), 'tax');
  check('between 2 and 5 options', c0.options.length >= 2 && c0.options.length <= 5, String(c0.options.length));
  check('with no record, nothing is flagged as a contradiction', c0.options.every((o) => o.conflicts.length === 0));
  check('even without a record, some options pull against each other', c0.opposed.length > 0);
  const book = newBook();
  recordLine(book, M('inform', 'tax', -0.6), KING, taxman.id, crowd(20), 6); // said publicly: taxes must come down
  const c1 = kingOptions(king, taxman, book, CTX, [...pop(), taxman.id], 'tax');
  const rev = c1.options.find((o) => o.role === 'say the opposite of what he said before');
  const rep = c1.options.find((o) => o.repeatsRecord);
  check('after he said taxes must come down in public, the option that raises them is flagged from his record', !!rev && rev.conflicts.length > 0 && rev.conflicts[0].why.includes('against what he said'), JSON.stringify(rev?.conflicts.map((c) => c.why)));
  check('and the option that repeats his word is not', !!rep && rep.conflicts.length === 0);
  const book2 = newBook();
  recordLine(book2, M('inform', 'tax', +0.6), KING, taxman.id, crowd(20), 6); // the same king said the opposite
  const c2 = kingOptions(king, taxman, book2, CTX, [...pop(), taxman.id], 'tax');
  const rev2 = c2.options.find((o) => o.role === 'say the opposite of what he said before');
  check('had he said the reverse, the flag moves with his words, not with the option', !!rev2 && rev2.meaning.stance < 0 && rev2.conflicts.length > 0 && !!c2.options.find((o) => o.repeatsRecord && o.meaning.stance > 0 && o.conflicts.length === 0));
  // a line the parser could not read has no direction and is never counted
  check('a line with no readable direction is never a contradiction', contradictions(book, KING, M('inform', 'tax', 0), CTX.month, SEED, pop([taxman.id])).length === 0);
}
// 2. cost grows with how public the earlier word was
{
  const dropFor = (audience: number) => {
    const book = newBook(); const cap = newCapital(); const l = mk(60);
    recordLine(book, M('promise', 'tax', -0.6), KING, l.id, crowd(audience - 1), 6);
    const opt = { meaning: M('inform', 'tax', 0.6), text: '', conflicts: [], repeatsRecord: false, role: 'x' };
    return -choose(opt, king, [l], book, cap, { ...CTX, month: 8 }, [...pop(), l.id]).charismaChange;
  };
  const a = dropFor(1), b = dropFor(5), c = dropFor(25);
  check('breaking a word said to one man costs less than one said to five, less than one said to twenty-five', a > 0 && a < b && b < c, `${a.toFixed(3)} ${b.toFixed(3)} ${c.toFixed(3)}`);
  console.log(`charisma lost breaking a promise, audience 1/5/25: ${a.toFixed(3)} ${b.toFixed(3)} ${c.toFixed(3)}`);
}
// 3. charisma is a stock: praise never adds, contradictions cost more than consistency pays
{
  const l = mk(61); const book = newBook(); const cap = newCapital();
  for (let i = 0; i < 20; i++) choose({ meaning: M('praise', 'general', 0.8), text: '', conflicts: [], repeatsRecord: false, role: 'x' }, king, [l], book, cap, { ...CTX, month: 10 + i }, [...pop(), l.id]);
  check('twenty rounds of praise leave charisma exactly where it was', cap.charisma === 0.5, String(cap.charisma));
  const b2 = newBook(), c2 = newCapital(), c3 = newCapital();
  recordLine(b2, M('inform', 'food', 0.6), KING, l.id, crowd(10), 5);
  const gain = choose({ meaning: M('inform', 'food', 0.6), text: '', conflicts: [], repeatsRecord: false, role: 'x' }, king, [l], b2, c2, { ...CTX, month: 6 }, [...pop(), l.id]).charismaChange;
  const loss = choose({ meaning: M('inform', 'food', -0.6), text: '', conflicts: [], repeatsRecord: false, role: 'x' }, king, [l], b2, c3, { ...CTX, month: 6 }, [...pop(), l.id]).charismaChange;
  check('keeping his word adds a little, breaking it takes more', gain > 0 && loss < 0 && -loss > gain, `+${gain.toFixed(3)} ${loss.toFixed(3)}`);
  console.log(`same audience, same size: keeping +${gain.toFixed(3)}, contradicting ${loss.toFixed(3)} (ratio ${(-loss / gain).toFixed(2)}; LOSS_AVERSION ${LOSS_AVERSION})`);
}
// 4. different listeners, different effect from the same line
{
  const farmer = mk(70, { moral: W({ fairness: 0.9, authority: 0.2 }) }); farmer.opinion.tax = -0.8; farmer.interest.tax = -0.8; farmer.grudge[KING] = 0.7;
  const collector = mk(71, { moral: W({ authority: 0.9, loyalty: 0.8 }) }); collector.opinion.tax = 0.6; collector.interest.tax = 0.7;
  const bystander = mk(72, { moral: W({}) }); for (const t of TOPICS) { bystander.interest[t] = 0; bystander.opinion[t] = 0; }
  const book = newBook(), cap = newCapital();
  const opt = { meaning: M('promise', 'tax', -0.6, 0.5), text: '', conflicts: [], repeatsRecord: false, role: 'x' };
  const r = choose(opt, king, [farmer, collector, bystander], book, cap, CTX, [...pop(), 70, 71, 72]);
  const [f, c, b] = r.landed;
  check('a tax cut pleases the aggrieved farmer, displeases the collector, barely touches a bystander', f.impression > 0.3 && c.impression < 0 && Math.abs(b.impression) < Math.abs(f.impression), `${f.impression.toFixed(2)} ${c.impression.toFixed(2)} ${b.impression.toFixed(2)}`);
  console.log(`one line, three listeners: farmer ${f.impression.toFixed(2)}, collector ${c.impression.toFixed(2)}, bystander ${b.impression.toFixed(2)}`);
  // the same refusal: lands harder on someone who does not respect him, softer on someone who does
  const nr = mk(73, { moral: W({ authority: 0.1 }) }), rs = mk(74, { moral: W({ authority: 0.95 }) });
  for (const x of [nr, rs]) { x.opinion.food = 0.5; x.interest.food = 0.5; }
  const ref = { meaning: M('refuse', 'food', -0.5), text: '', conflicts: [], repeatsRecord: false, role: 'x' };
  const rr = choose(ref, king, [nr, rs], newBook(), newCapital(), CTX, [...pop(), 73, 74]);
  check('a refusal lands harder on the man who does not respect him than on the one who does', rr.landed[0].impression < rr.landed[1].impression, `${rr.landed[0].impression.toFixed(2)} ${rr.landed[1].impression.toFixed(2)}`);
}
// 5. impressions decay on their own terms
{
  const cap = newCapital(); cap.impression[1] = 0.8; cap.impression[2] = -0.8;
  for (let i = 0; i < 24; i++) fadeImpressions(cap);
  check('after two years a good impression has faded more than a bad one, and neither is gone', cap.impression[1] < -cap.impression[2] && cap.impression[1] > 0 && cap.impression[2] < 0, `${cap.impression[1].toFixed(2)} ${cap.impression[2].toFixed(2)}`);
}
// 6. memory: not present = not held; told = held weakly; forgotten = gone
{
  const book = newBook();
  const e = recordLine(book, M('promise', 'food', 0.5), KING, 1, [2], 1);
  check('a party holds it, a witness may, a man who was not there does not', holds(book, e, 1, 1, SEED) && !holds(book, e, 3, 1, SEED));
  check('he cannot be told what the teller does not hold', !tell(book, e.id, 3, 4, 2, SEED));
  const told = tell(book, e.id, 1, 5, 2, SEED);
  check('someone who is told can hold it, more weakly', told && retention(book, e, 5, 2, SEED) < retention(book, e, 1, 2, SEED));
  const trivial = recordLine(book, M('ask', 'general', 0), KING, 1, [], 1);
  let gone = 0, kept = 0;
  for (let p = 1000; p < 1200; p++) { const t = recordLine(book, M('greet', 'general', 0.1), KING, p, [], 1); if (holds(book, t, p, 60, SEED)) kept++; else gone++; }
  const big = []; for (let p = 2000; p < 2200; p++) { const t = recordDeed(book, 'broken', KING, p, 'food', 0.8, [], 1); big.push(holds(book, t, p, 60, SEED)); }
  const bigKept = big.filter(Boolean).length;
  console.log(`after five years: of 200 casual greetings ${kept} still held; of 200 broken promises ${bigKept} still held`);
  check('five years on, a broken promise is held more often than a casual greeting', bigKept > kept, `${bigKept} vs ${kept}`);
  check('forgetting is stable: asking twice gives the same answer', holds(book, trivial, 1, 60, SEED) === holds(book, trivial, 1, 60, SEED));
  // monotone: once gone, gone
  let came = false, gone2 = false;
  for (let mth = 1; mth <= 120; mth++) { const h = holds(book, e, 5, mth, SEED); if (!h) gone2 = true; if (h && gone2) came = true; }
  check('an episode once forgotten does not come back', !came);
}
// 7. openings
{
  const stranger = mk(80, { standing: 0.2 }); for (const t of TOPICS) stranger.interest[t] = 0.2; for (const t of TOPICS) stranger.opinion[t] = 0;
  const o0 = openingsFor(newBook(), stranger, 10, SEED);
  check('a stranger gets only a short ordinary set', o0.options.length === 3 && o0.options.every((o) => o.kind === 'ordinary'), JSON.stringify(o0.arithmetic));
  // a character who was not there and was not told gets no such option
  const book = newBook();
  recordLine(book, M('promise', 'food', 0.6), KING, 81, [82], 8); const ghost = recordDeed(book, 'broken', KING, 81, 'justice', 0.9, [82], 8);
  const present = mk(81, { standing: 0.2 }), witness = mk(82, { standing: 0.2 }), absent = mk(83, { standing: 0.2 });
  for (const m of [present, witness, absent]) { for (const t of TOPICS) { m.interest[t] = 0.2; m.opinion[t] = 0; } }
  const kinds = (m: Mind) => openingsFor(book, m, 9, SEED).options.filter((o) => o.kind !== 'ordinary').map((o) => o.kind + ':' + o.topic);
  check('the one it happened to is offered it', kinds(present).some((k) => k.startsWith('promise_broken') ), kinds(present).join());
  check('the man who was not there and was not told is offered nothing from it', kinds(absent).length === 0, kinds(absent).join());
  // forgotten: the same deed, thirty years on
  const old = openingsFor(book, present, 8 + 360, SEED);
  check('thirty years later, with nothing refreshing it, a minor memory is not offered', !old.options.some((o) => o.episodes.includes(ghost.id) && o.worth < 0.12));
  // every option that points at memories points at memories he still holds
  const all = openingsFor(book, present, 9, SEED).options;
  check('every memory option points at episodes he still holds', all.every((o) => o.episodes.every((id) => holds(book, book.eps.find((e) => e.id === id)!, 81, 9, SEED))));
}
// 8. what produces a hundred: a long reign with one counsellor. The pace of dealings is the variable.
function reign(perMonth: number, months = 120, seedAdd = 0) {
  const rng = makeRng(hashInts(SEED, 4242, seedAdd));
  const vizier = mk(90, { standing: 0.9, moral: W({}) });
  const book = newBook();
  const acts: Act[] = ['inform', 'petition', 'complain', 'promise', 'refuse', 'thank', 'warn', 'offer', 'concede', 'insult'];
  const topics = TOPICS.filter((t) => t !== 'general');
  let n = 0;
  for (let mth = 0; mth < months; mth++) {
    const k = Math.floor(perMonth) + (rng() < perMonth - Math.floor(perMonth) ? 1 : 0);
    for (let i = 0; i < k; i++) {
      const t = topics[Math.floor(rng() * topics.length)], a = acts[Math.floor(rng() * acts.length)];
      const by = rng() < 0.5 ? KING : 90, to = by === KING ? 90 : KING;
      const witnesses = rng() < 0.4 ? crowd(5, 500 + (mth % 10)) : [];
      const line = M(a, t, rng() * 2 - 1, 0.2 + rng() * 0.8);
      recordLine(book, line, by, to, witnesses, mth); n++;
      if (a === 'promise') vizier.promises.push({ by, to, topic: t, amount: line.amount, madeAt: mth, dueAt: mth + 3, settled: mth > months - 6 ? null : rng() < 0.6 });
    }
    if (rng() < 0.25 * perMonth / 3) { recordDeed(book, rng() < 0.5 ? 'kept' : 'broken', KING, 90, topics[Math.floor(rng() * topics.length)], 0.3 + rng() * 0.7, [], mth); n++; }
    if (rng() < 0.1 * perMonth / 3) { recordDeed(book, 'helped', rng() < 0.5 ? KING : 90, rng() < 0.5 ? 90 : KING, topics[Math.floor(rng() * topics.length)], 0.5, [], mth); n++; }
  }
  for (const t of TOPICS) { vizier.interest[t] = (rng() * 2 - 1) * 0.9; vizier.opinion[t] = rng() * 2 - 1; }
  vizier.grudge[KING] = 0.5;
  return { vizier, book, n, ol: openingsFor(book, vizier, months, SEED) };
}
{
  const rows: string[] = [];
  const counts: number[] = [];
  for (const [pm, ms] of [[0.25, 24], [0.5, 60], [1, 120], [2, 120], [3, 120], [6, 120]] as const) {
    const r = reign(pm, ms); const a = r.ol.arithmetic; counts.push(a.total);
    rows.push(`${pm}/month for ${ms} months: ${r.n} episodes, holds ${a.heldEpisodes}, below worth ${a.leftOutBelowWorth}; list ${a.total} = ordinary ${a.ordinary} + memories ${a.memories} + promises ${a.promises} + grievances ${a.grievances} + standing ${a.standing}`);
  }
  console.log(rows.join('\n'));
  check('the list grows with the history, from a short list to a long one', counts.every((c, i) => i === 0 || c >= counts[i - 1] - 3) && counts[counts.length - 1] > 3 * counts[0], counts.join(','));
  const { vizier, book, ol } = reign(1, 120);
  const a = ol.arithmetic;
  check('the count is the sum of its parts', a.total === a.ordinary + a.memories + a.promises + a.grievances + a.standing, JSON.stringify(a));
  check('nothing on the list is below the worth line', ol.options.every((o) => o.worth >= 0.1));
  check('every memory option points at something that happened and he still holds', ol.options.filter((o) => o.kind !== 'ordinary' && o.kind !== 'standing' && o.kind !== 'grievance' && o.kind !== 'promise_open').every((o) => o.episodes.length > 0 && o.episodes.every((id) => holds(book, book.eps.find((e) => e.id === id)!, 90, 120, SEED))));
  check('no two memory options say the same thing', new Set(ol.options.filter((o) => o.episodes.length).map((o) => o.kind + o.topic + Math.floor((120 - o.monthsAgo) / 3))).size === ol.options.filter((o) => o.episodes.length).length);
  const outsider = mk(91, { standing: 0.9 }); for (const t of TOPICS) { outsider.interest[t] = vizier.interest[t]; outsider.opinion[t] = 0; }
  const oo = openingsFor(book, outsider, 120, SEED);
  check('a man with the same office but none of the history gets only office and ordinary options', oo.arithmetic.memories === 0 && oo.arithmetic.promises === 0, JSON.stringify(oo.arithmetic));
  // an open promise appears while it is open and he remembers it
  const b2 = newBook(); const m2 = mk(95, { standing: 0.2 }); for (const t of TOPICS) { m2.interest[t] = 0.2; m2.opinion[t] = 0; }
  recordLine(b2, M('promise', 'food', 0.5), KING, 95, [], 8); m2.promises.push({ by: KING, to: 95, topic: 'food', amount: 0.4, madeAt: 8, dueAt: 11, settled: null });
  check('an open promise he remembers is offered', openingsFor(b2, m2, 10, SEED).options.some((o) => o.kind === 'promise_open'));
  m2.promises[0].settled = true;
  check('once settled it is no longer an open promise', !openingsFor(b2, m2, 12, SEED).options.some((o) => o.kind === 'promise_open'));
}
console.log(failures.join('\n'));
console.log(`RESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
