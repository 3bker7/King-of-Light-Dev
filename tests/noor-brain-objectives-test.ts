// Generated objectives from state. New file. Run: npx tsx tests/noor-brain-objectives-test.ts
import { newMind, KING, TOPICS, tickPromises, type Mind } from '../src/ai/noor-brain/Dialogue';
import { newBook, recordDeed, recordLine, holds } from '../src/ai/noor-brain/Memory';
import { witness, type MoralWeights } from '../src/ai/noor-brain/Morals';
import { scan, perform, type World, type Objective } from '../src/ai/noor-brain/Objectives';
import { makeRng, hashInts } from '../src/ai/noor-brain/NoorBrain';

let pass = 0, fail = 0;
const failures: string[] = [];
function check(n: string, c: boolean, d = '') { if (c) pass++; else { fail++; failures.push('FAIL ' + n + ' ' + d); } }
const SEED = 7;
const W = (o: Partial<MoralWeights>): MoralWeights => ({ care: 0.5, fairness: 0.5, loyalty: 0.5, authority: 0.5, sanctity: 0.5, ...o });
const base = { traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0.8, piety: 0 }, culture: { dims: { powerDistance: 0.5, tightness: 0.5 } } };
const mk = (id: number, o: Partial<Mind> = {}) => { const m = newMind(id, SEED, { ...base, wealth: 0.8, ...o }); for (const t of TOPICS) { m.interest[t] = 0.3; m.opinion[t] = 0; } return m; };
const world = (minds: Mind[], month = 20): World => ({ month, seed: SEED, minds: new Map(minds.map((m) => [m.id, m])), book: newBook(), capital: new Map(), households: [] });
const promise = (w: World, by: number, to: number, topic: any, amount: number, madeAt: number, dueAt: number) => {
  const rec = { by, to, topic, amount, madeAt, dueAt, settled: null as null | boolean };
  w.minds.get(by)!.promises.push(rec); w.minds.get(to)!.promises.push(rec);
  recordLine(w.book, { act: 'promise', topic, stance: 0.5, amount, sincere: true, why: [] }, by, to, [], madeAt);
  return rec;
};

// 1. nothing generated without a cause
{
  const w = world([mk(0, { standing: 1 }), mk(1), mk(2)]);
  const s = scan(w);
  check('a quiet world generates nothing', s.objectives.length === 0 && s.shelved.length === 0 && s.dropped.length === 0);
}
// 2. priority comes from the state: hurt x urgency
{
  const w = world([mk(0, { standing: 1 }), mk(1), mk(2), mk(3)]);
  promise(w, KING, 1, 'food', 0.9, 10, 18); // overdue and large
  promise(w, KING, 2, 'wages', 0.2, 10, 24); // far off and small
  promise(w, KING, 3, 'tax', 0.5, 10, 22);   // due in two months
  const s = scan(w);
  const ids = s.objectives.map((o) => o.about);
  console.log('priority order (about, priority):', s.objectives.map((o) => `${o.about}:${o.priority.toFixed(2)}`).join(' '));
  check('the overdue large promise outranks the due-soon one, which outranks the small distant one', ids[0] === 1 && ids.indexOf(3) < ids.indexOf(2) || (ids[0] === 1 && !ids.includes(2)), ids.join());
  check('priority is exactly hurt x urgency', s.objectives.every((o) => Math.abs(o.priority - o.hurt * o.urgency) < 1e-9));
  check('each objective carries its cause', s.objectives.every((o) => o.cause.episodes.length > 0 && o.why[0].includes('promised')));
  // dedupe: a second scan with the first open creates none
  check('one situation yields one objective', scan(w, s.objectives).objectives.length === 0);
}
// 3. a forgotten wrong is not an objective; a held one is, for both sides, but only for those who care
{
  const kingKind = mk(0, { standing: 1, moral: W({ care: 0.9, fairness: 0.9 }) });
  const victim = mk(1, { standing: 0.5 });
  const w = world([kingKind, victim], 14);
  const e = recordDeed(w.book, 'broken', KING, 1, 'food', 0.9, [], 12);
  victim.grudge[KING] = 0.6;
  const s = scan(w);
  const red = s.objectives.find((o) => o.kind === 'redress'), am = s.objectives.find((o) => o.kind === 'amends');
  check('a wrong he still holds gives him something to seek, and a conscientious wrongdoer something to put right', !!red && red.owner === 1 && !!am && am.owner === KING, s.objectives.map((o) => o.kind).join());
  // callous wrongdoer of no need: no amends
  const callous = mk(0, { standing: 1, moral: W({ care: 0.05, fairness: 0.05 }) }); callous.trustIn[1] = -0.8;
  const weakVictim = mk(1, { standing: 0.05 }); weakVictim.grudge[KING] = 0.6;
  const w2 = world([callous, weakVictim], 14); recordDeed(w2.book, 'broken', KING, 1, 'food', 0.9, [], 12);
  const s2 = scan(w2);
  check('a callous wrongdoer who has no need of the man is not given an objective to make amends', !s2.objectives.some((o) => o.kind === 'amends') && s2.shelved.some((x) => x.id.startsWith('amends')), `${s2.objectives.map((o) => o.kind)} shelved ${s2.shelved.length}`);
  // forgotten: a long time on, low-salience wrong
  const w3 = world([mk(0, { standing: 1 }), mk(1)], 14 + 600);
  const small = recordDeed(w3.book, 'wronged', KING, 1, 'food', 0.1, [], 12, 0.2); w3.minds.get(1)!.grudge[KING] = 0.6;
  check('fifty years on, a minor wrong nobody holds is not an objective', !holds(w3.book, small, 1, 614, SEED) && scan(w3).objectives.every((o) => o.kind !== 'redress'));
}
// 4. would he pursue it: courage and learned futility
{
  const mkWronged = (boldness: number, ignored: number) => {
    const king = mk(0, { standing: 1 }), v = mk(1, { standing: 0.3, boldness, wealth: 0.05 }); v.grudge[KING] = 0.7; v.voice[KING] = { heard: 0, ignored };
    const w = world([king, v], 14); recordDeed(w.book, 'broken', KING, 1, 'food', 0.7, [], 12);
    return scan(w).objectives.find((o) => o.kind === 'redress');
  };
  const bold = mkWronged(0.9, 0), ignoredBold = mkWronged(0.9, 8), timid = mkWronged(0.1, 0);
  console.log(`bold unheard: ${bold?.chosen}; bold ignored 8 times: ${ignoredBold?.chosen ?? 'shelved'}; timid unheard: ${timid?.chosen ?? 'shelved'}`);
  check('a bold man with a grievance petitions or confronts', !!bold && (bold.chosen === 'petition' || bold.chosen === 'confront'));
  check('the same man ignored eight times no longer goes to the king', !ignoredBold || (ignoredBold.chosen !== 'petition' && ignoredBold.chosen !== 'confront'), String(ignoredBold?.chosen));
}
// 5. no way to settle it is a dropped bug, counted and not shown
{
  const w = world([mk(0, { standing: 1, wealth: 0 }), mk(1)], 25);
  w.minds.get(1)!.trustIn[KING] = -0.9;
  promise(w, KING, 1, 'food', 0.8, 10, 18);
  const s = scan(w);
  check('a promise the promiser cannot keep, borrow for or ask time on is dropped, not shown', s.objectives.length === 0 && s.dropped.length === 1, JSON.stringify({ o: s.objectives.length, d: s.dropped.length }));
  const w2 = world([mk(0, { standing: 1 }), mk(1), mk(2)], 20);
  promise(w2, KING, 1, 'food', 0.8, 10, 21);
  check('every objective shown has at least one means he can use', scan(w2).objectives.every((o) => o.means.length > 0 && o.means.some((m) => m.means === o.chosen)));
}
// 6. chaining by consequence
{
  const king = mk(0, { standing: 1, moral: W({ care: 0.9, fairness: 0.9 }) }), v = mk(1, { standing: 0.4, boldness: 0.9 }); v.grudge[KING] = 0.7; v.opinion.food = -0.8; v.interest.food = -0.8;
  const w = world([king, v], 14); const wrong = recordDeed(w.book, 'broken', KING, 1, 'food', 0.9, [], 12);
  const s1 = scan(w); const red = s1.objectives.find((o) => o.kind === 'redress')!;
  const out = perform(w, red, 'petition');
  const s2 = scan(w, s1.objectives);
  const next = s2.objectives.find((o) => o.kind === 'grievance_unanswered');
  console.log('chain: redress ->', out.consequences.join('; '), '->', next ? next.why[0] : 'nothing');
  check('petitioning leaves a consequence: the king now owes an answer, a different kind of objective with a different owner', !!next && next.owner === KING && next.about === 1 && next.kind !== red.kind, s2.objectives.map((o) => o.kind).join());
  check('and the cause of the new one is not the cause of the old one (not a renamed copy)', !!next && next.cause.fields.join() !== red.cause.fields.join());
  const ans = perform(w, next!, 'answer');
  const s3 = scan(w, [...s1.objectives, ...s2.objectives]);
  check('answering him closes it; it does not come back', !s3.objectives.some((o) => o.kind === 'grievance_unanswered'), s3.objectives.map((o) => o.kind).join());
  // failing a promise creates redress/amends for different people and kinds
  const k2 = mk(0, { standing: 1, moral: W({ care: 0.8, fairness: 0.8 }) }), p2 = mk(1, { standing: 0.5 });
  const w2 = world([k2, p2], 24); const rec = promise(w2, KING, 1, 'food', 0.8, 15, 20);
  const pre = scan(w2);
  const due = pre.objectives.find((o) => o.kind === 'promise_due');
  tickPromises(w2.minds, 24, () => false, SEED);
  recordDeed(w2.book, 'broken', KING, 1, 'food', 0.8, [], 24);
  const post = scan(w2, []);
  check('before it fails there is a promise to keep; after it breaks, that objective is gone and a wrong has opened for the other man', !!due && !post.objectives.some((o) => o.kind === 'promise_due') && post.objectives.some((o) => o.kind === 'redress' || o.kind === 'amends'), `${pre.objectives.map((o) => o.kind)} -> ${post.objectives.map((o) => o.kind)}`);
}
// 7. household
{
  const head = mk(1, { traits: { ...base.traits, ambition: 0.5 } }); const kid = mk(2);
  const w = world([head, kid]); w.households.push({ id: 100, head: 1, members: [1, 2], income: 1.0, expenses: 1.2, reserve: 0.6 });
  const s = scan(w);
  const h = s.objectives.find((o) => o.kind === 'household_strain');
  check('a household that will run out of reserve in three months has an objective whose means can fix it', !!h && h.means.some((m) => m.resolves), JSON.stringify(h?.means));
  perform(w, h!, 'cut_costs');
  check('after it cuts costs the same household no longer has one', !scan(w).objectives.some((o) => o.kind === 'household_strain'));
  const w2 = world([mk(1, { wealth: 0, traits: { ...base.traits, ambition: -0.9 } }), mk(2, { wealth: 0 })]); w2.households.push({ id: 101, head: 1, members: [1, 2], income: 0.3, expenses: 1.2, reserve: 0.2 });
  const s2 = scan(w2);
  check('a household in a hole nothing in reach can fill gets no fake objective', s2.objectives.length === 0, JSON.stringify(s2.dropped));
}
// 8. a run of the world: kinds, distinctness, chain depth
{
  const rng = makeRng(hashInts(SEED, 99));
  const minds: Mind[] = [mk(0, { standing: 1, moral: W({ care: 0.7, fairness: 0.7 }) })];
  for (let i = 1; i <= 14; i++) { const m = mk(i, { standing: rng(), boldness: rng(), wealth: rng(), moral: W({ care: rng(), fairness: rng(), loyalty: rng(), authority: rng(), sanctity: rng() }) }); for (const t of TOPICS) { m.interest[t] = rng() * 2 - 1; m.opinion[t] = rng() * 2 - 1; } minds.push(m); }
  const w = world(minds, 0);
  const kinds: Record<string, number> = {}; const whys = new Set<string>(); const means: Record<string, number> = {}; let total = 0, shelved = 0, dropped = 0, chained = 0; const spoke = new Set<number>();
  const open: Objective[] = []; const outcomeEps = new Set<number>();
  for (let mth = 0; mth < 60; mth++) {
    w.month = mth;
    // the king deals: a promise to someone, sometimes broken
    if (rng() < 0.5) { const to = 1 + Math.floor(rng() * 14); if (!w.minds.has(to)) { /* he has left */ } else { const t = TOPICS[Math.floor(rng() * 11)]; promise(w, KING, to, t, 0.3 + rng() * 0.6, mth, mth + 3); } }
    tickPromises(w.minds, mth, () => rng() < 0.55, SEED);
    for (const m of w.minds.values()) for (const p of m.promises) if (p.settled === false && p.by === KING && !w.book.eps.some((e) => e.kind === 'broken' && e.to === p.to && e.month === p.dueAt)) recordDeed(w.book, 'broken', KING, p.to, p.topic, p.amount, [], p.dueAt);
    const s = scan(w, open); shelved += s.shelved.length; dropped += s.dropped.length;
    for (const o of s.objectives) {
      open.push(o); total++; kinds[o.kind] = (kinds[o.kind] ?? 0) + 1; whys.add(o.why[0]);
      if (o.cause.episodes.some((id) => outcomeEps.has(id)) || (o.kind === 'grievance_unanswered' && spoke.has(o.about))) chained++;
      if (o.owner !== KING && w.minds.has(o.owner)) { const r = perform(w, o); means[String(o.chosen)] = (means[String(o.chosen)] ?? 0) + 1; if (o.chosen === 'petition' || o.chosen === 'confront') spoke.add(o.owner); r.episodes.forEach((id) => outcomeEps.add(id)); }
    }
    for (const m of w.minds.values()) { for (const k of Object.keys(m.grudge)) m.grudge[Number(k)] *= 0.97; }
  }
  console.log(`60 months, 15 people: ${total} objectives shown (${shelved} shelved, ${dropped} dropped as unresolvable); by kind ${JSON.stringify(kinds)}; ${whys.size} distinct causes; ${chained} arose from the consequences of an earlier objective`);
  console.log('means chosen in the run:', JSON.stringify(means), '; voiced grievances held by the king at the end:', [...w.minds.values()].reduce((n, m) => n + Object.keys(m.voiced).length, 0));
  check('the run generated objectives of more than one kind', Object.keys(kinds).length >= 3, JSON.stringify(kinds));
  check('their causes are specific: almost every objective has a cause of its own', whys.size >= total * 0.9, `${whys.size}/${total}`);
  check('some objectives arose as consequences of earlier ones', chained > 0, String(chained));
}
console.log(failures.join('\n'));
console.log(`RESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
