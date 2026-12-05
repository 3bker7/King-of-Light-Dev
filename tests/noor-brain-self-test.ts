// Self-knowledge layer: dispositions, dream, own tasks, preferred memory, and that they move a decision and a line.
// Run: npx tsx tests/noor-brain-self-test.ts
import { readFileSync } from 'node:fs';
import { newMind, type Mind } from '../src/ai/noor-brain/Dialogue';
import { newBook, recordDeed } from '../src/ai/noor-brain/Memory';
import { dispositionsOf, dreamOf, agendaOf, preferredMemory, decide, decideWithSelf, fitOf, throughEvents, afterEvent, hopesOf, reconsider, pullFromHopes, newTraitBook, throughEventsInto, changesOf, stanceFor, idleSubject, storiesToTell, DREAM_TOPIC, type Situation, type TraitEvent, type Hope } from '../src/ai/noor-brain/Self';
import { think, type ThoughtModel } from '../src/ai/noor-brain/Thought';
import { canRaise } from '../src/ai/noor-brain/Recall';
import type { Stance } from '../src/ai/noor-brain/Generator';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const model: ThoughtModel = rd('../src/ai/noor-brain/data/thought.json');
const topics = rd('../src/ai/noor-brain/data/topic-lexicon.json');
const SEED = 4242;
const clone = (m: Mind) => JSON.parse(JSON.stringify(m)) as Mind;

// 1. stable, seeded, and two men with the same traits are still two men
const a = newMind(1, SEED), b = newMind(2, SEED);
const sameTraits: Mind = { ...clone(a), id: 3 };
const dA = dispositionsOf(a, SEED), dA2 = dispositionsOf(a, SEED), dB = dispositionsOf(b, SEED), dC = dispositionsOf(sameTraits, SEED);
check('the same man gets the same dispositions every time', JSON.stringify(dA) === JSON.stringify(dA2));
check('two men with the same traits are not the same man', JSON.stringify(dA) !== JSON.stringify(dC), `${JSON.stringify(dA)} vs ${JSON.stringify(dC)}`);
check('dispositions differ between different people', JSON.stringify(dA) !== JSON.stringify(dB));
check('every disposition is inside 0..1', Object.values(dA).every((x) => x >= 0 && x <= 1), JSON.stringify(dA));

// 2. the dream is stable over months and has a subject he can speak to
const dr = dreamOf(a, SEED, 100), drLater = dreamOf(a, SEED, 112);
check('the dream does not change from month to month', dr.kind === drLater.kind && dr.target === drLater.target, `${dr.kind} ${dr.target}`);
check('the dream has a subject he can speak about', typeof DREAM_TOPIC[dr.kind] === 'string' && DREAM_TOPIC[dr.kind].length > 0, DREAM_TOPIC[dr.kind]);

// 3. his own tasks carry a state, and the state follows how far he has got
const early = agendaOf({ ...dr, progress: 0 }, 100), mid = agendaOf({ ...dr, progress: 0.2 }, 101), done = agendaOf({ ...dr, progress: 1 }, 102);
check('at the start he has begun and the rest is only meant', early[0].state === 'doing' && early[1].state === 'meant' && early[2].state === 'meant', early.map((t) => t.state).join(','));
check('part way the first step is done and the second is being done', mid[0].state === 'done' && mid[1].state === 'doing' && mid[2].state === 'meant', mid.map((t) => t.state).join(','));
check('at the end every step is done', done.every((t) => t.state === 'done'));

// 4. patience shows in the decision, not only in the words
const patient = { ...dA, patience: 0.95, anger: 0.2, pride: 0.3, greed: 0.3, fear: 0.2, loyalty: 0.5 };
const hasty = { ...patient, patience: 0.05 };
const ask: Parameters<typeof decide>[1] = { pressure: 0.7, gain: 0.25, insult: 0.1, risk: 0.3 };
const aPatient = decide(patient, ask), aHasty = decide(hasty, ask);
check('a patient man and a hasty man with the same everything else decide differently', aPatient !== aHasty, `patient ${aPatient} vs hasty ${aHasty}`);

// every disposition has to reach the decision in a situation that activates it (D06 acceptance test: each trait changes at least one
// ranking). Measured over 2,000 drawn situations: fear 1,113, patience 1,264, pride 663, anger 743, greed 350, loyalty 875 when someone
// he has taken on is in it and 0 when nobody is.
const ally = { ...ask, forWhom: 0.9 };
check('loyalty changes the decision when someone he has taken on is in it', decide({ ...dA, loyalty: 0.2 }, ally) !== decide({ ...dA, loyalty: 0.8 }, ally));
check('and stays silent when nobody he has taken on is in it', decide({ ...dA, loyalty: 0.2 }, ask) === decide({ ...dA, loyalty: 0.8 }, ask));
const tally: Record<string, number> = {};
for (let i = 0; i < 400; i++) { const s = { pressure: (i * 37 % 100) / 100, gain: (i * 53 % 100) / 100, insult: (i * 71 % 100) / 100, risk: (i * 29 % 100) / 100 }; tally[decide(dA, s)] = (tally[decide(dA, s)] ?? 0) + 1; }
check('no act wins by carrying more terms: none takes more than half the situations', Math.max(...Object.values(tally)) < 200, JSON.stringify(tally));
check('the patient one asks for time and the hasty one refuses', aPatient === 'ask' && aHasty === 'refuse', `${aPatient} / ${aHasty}`);

// 5. and it shows in the line as well as in the decision
const calm: Stance = { urgency: 0.5, fear: 0.2, closeness: 0.4, rank: 0.3, need: 0.4 };
const sPatient = stanceFor(patient, calm, 0.3, 0.4), sHasty = stanceFor(hasty, calm, 0.3, 0.4);
check('patience calms the hurry he speaks with', sPatient.urgency < sHasty.urgency, `${sPatient.urgency.toFixed(2)} vs ${sHasty.urgency.toFixed(2)}`);
let wordsP = 0, wordsH = 0, diff = 0, n = 0;
for (let k = 0; k < 40; k++) {
  const up = think(model, { act: 'ask', topic: 'tax', stance: -0.3 }, sPatient, 51000 + k, topics.tax);
  const uh = think(model, { act: 'ask', topic: 'tax', stance: -0.3 }, sHasty, 51000 + k, topics.tax);
  if (!up || !uh) continue; n++; wordsP += up.words; wordsH += uh.words; if (up.text !== uh.text) diff++;
}
check('the same situation gives the two men different lines', diff >= n * 0.8 && n > 30, `${diff}/${n} differ`);
check('and the patient one says more, not less', wordsP / n >= wordsH / n, `${(wordsP / n).toFixed(1)} vs ${(wordsH / n).toFixed(1)} words`);

// 6. fear is a product of his disposition and the situation, never a replacement for it
const timid = { ...dA, fear: 0.95 }, bold = { ...dA, fear: 0.05 };
const fTimid = stanceFor(timid, calm, 0.9, 0.1).fear, fBold = stanceFor(bold, calm, 0.9, 0.1).fear;
const fTimidLowRank = stanceFor(timid, { ...calm, rank: 0.05 }, 0.9, 0.1).fear;
check('a timid man is more afraid than a bold one before the same lord', fTimid > fBold, `${fTimid.toFixed(2)} vs ${fBold.toFixed(2)}`);
check('and the same timid man is calmer before someone below him', fTimidLowRank < fTimid, `${fTimidLowRank.toFixed(2)} vs ${fTimid.toFixed(2)}`);

// 7. the memory he brings up is one he is allowed to raise, and it is the heaviest of those
const book = newBook();
recordDeed(book, 'broken', 1, 9, 'tax', 40, [], 90, 0.95);
recordDeed(book, 'helped', 9, 1, 'food', 10, [], 95, 0.6);
recordDeed(book, 'wronged', 1, 7, 'land', 5, [], 20, 0.9);
const pm = preferredMemory(book, 1, 9, 100, SEED);
check('he has a memory he likes to bring up with this man', !!pm);
check('and it is one he is allowed to raise with him', !!pm && canRaise(book, 1, 9, pm.ep.topic, 100, SEED), pm?.ep.topic);
const stories = storiesToTell(book, 1, 9, 100, SEED);
check('the one he brings up first is the one he holds hardest among those he may tell', stories.length > 0 && pm!.ep.id === stories[0].id);
check('he does not bring up what he did to someone else', !stories.some((e) => e.topic === 'land' && e.to === 7), stories.map((e) => e.topic).join(','));

// 8. the dream becomes the subject when he has not spoken of it lately
check('with nothing to answer he brings up his dream', idleSubject(dr, 0, 100) === DREAM_TOPIC[dr.kind]);
check('but not again in the same half year', idleSubject(dr, 98, 100) === null);

// 9. none of this writes to what he already had
const before = clone(a);
dispositionsOf(a, SEED); dreamOf(a, SEED, 100); agendaOf(dr, 100); stanceFor(dA, calm, 0.5, 0.5); decide(dA, ask);
preferredMemory(book, 1, 9, 100, SEED); storiesToTell(book, 1, 9, 100, SEED); idleSubject(dr, 0, 100);
check('nothing in this layer writes to the person it reads', JSON.stringify(before) === JSON.stringify(a));

// 10. no money is made anywhere: a dream never changes what he owns
check('the dream leaves his purse alone', dreamOf(a, SEED, 100).target >= 0 && a.wealth === before.wealth);

// 11. what he is carrying meets the decision: a dream that fits moves it, a dream that does not fit leaves no trace at all
{
  const rng = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const r2 = rng(777);
  const sits: Situation[] = Array.from({ length: 2000 }, () => ({ pressure: r2(), gain: r2(), insult: r2(), risk: r2() }));
  const landDream = { kind: 'land' as const, target: 500, since: 100, progress: 0.1 };
  const tradeDream = { kind: 'trade' as const, target: 900, since: 100, progress: 0.1 };
  const agenda = agendaOf(landDream, 100);
  const landPull = fitOf(landDream, agenda, 'land'), otherPull = fitOf(tradeDream, agenda, 'land');
  check('carrying nothing decides exactly as before', sits.every((s) => decideWithSelf(dA, s, null) === decide(dA, s)));
  check('a dream that does not fit this situation changes no decision at all', sits.every((s) => decideWithSelf(dA, s, otherPull) === decide(dA, s)));
  let moved = 0, away = 0;
  const seen = new Set<string>();
  for (const s of sits) {
    const plain = decide(dA, s), withIt = decideWithSelf(dA, s, landPull);
    seen.add(withIt);
    if (plain !== withIt) { moved++; if (withIt !== 'agree' && withIt !== 'ask') away++; }
  }
  check('a dream that fits changes some decisions', moved > 100, `${moved} of 2000`);
  check('and it only ever pulls towards agreeing or asking, never away', away === 0, `${away} moved away`);
  check('every act still happens with the dream at full strength', seen.size === 5, [...seen].join(','));
  check('two men with different dreams decide differently', sits.some((s) => decideWithSelf(dA, s, landPull) !== decideWithSelf(dA, s, otherPull)));
}

// 12. traits move through events, by the design's own table, and nothing else moves them
{
  const one = (kind: TraitEvent['kind']) => afterEvent(dA, { id: 1, kind, month: 10, cause: 'test' });
  const rows: [TraitEvent['kind'], keyof typeof dA, number][] = [['betrayed', 'loyalty', -3], ['protected', 'fear', -2], ['humiliated', 'pride', 2], ['provoked', 'anger', 2], ['waitedAndGained', 'patience', 2], ['windfall', 'greed', 1]];
  for (const [kind, trait, points] of rows) {
    const r = one(kind);
    const others = (Object.keys(dA) as (keyof typeof dA)[]).filter((k) => k !== trait);
    check(`${kind} moves ${trait} by ${points} points and nothing else`, Math.abs(r.change.points - points) < 1e-9 && others.every((k) => r.d[k] === dA[k]), `${r.change.points}`);
  }
  check('no single event can carry more than five points', rows.every(([k]) => Math.abs(one(k).change.points) <= 5));
  check('a man nothing happened to is exactly the man he was', JSON.stringify(throughEvents(dA, []).d) === JSON.stringify(dA));
  const waited = (n: number): TraitEvent[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, kind: 'waitedAndGained' as const, month: 10 + i * 3, cause: 'the grain held' }));
  const after1 = throughEvents(dA, waited(1)), after3 = throughEvents(dA, waited(3)), after10 = throughEvents(dA, waited(10));
  check('patience that paid off makes him more patient', after1.d.patience > dA.patience && after3.d.patience > after1.d.patience && after10.d.patience > after3.d.patience, `${dA.patience} -> ${after1.d.patience} -> ${after3.d.patience} -> ${after10.d.patience}`);
  const r3 = (() => { let x = 99; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; })();
  const sit3: Situation[] = Array.from({ length: 3000 }, () => ({ pressure: r3(), gain: r3(), insult: r3(), risk: r3() }));
  const count = (dd: typeof dA) => { let c = 0; for (const s of sit3) if (decide(dd, s) === 'ask') c++; return c; };
  check('and a more patient man asks for time in more situations', count(after3.d) > count(dA) && count(after10.d) > count(after3.d), `${count(dA)} -> ${count(after3.d)} -> ${count(after10.d)} of 3000`);
  check('every change says what caused it', after3.changes.every((c) => c.eventId > 0 && c.reason.length > 0 && c.month > 0 && c.next !== c.old));
  const high = throughEvents({ ...dA, patience: 0.99 }, waited(3));
  check('a man already at the ceiling stops instead of wrapping round', high.d.patience === 1);
  // the table now moves every disposition both ways, so a man can be worn down as well as built up, and no row exceeds the design's cap
  const allRows: [TraitEvent['kind'], keyof typeof dA, number][] = [...rows, ['keptFaith', 'loyalty', 3], ['frightened', 'fear', 2], ['lossesMount', 'pride', -2], ['honoured', 'anger', -2], ['waitingCost', 'patience', -2], ['lostPrecious', 'greed', -1]];
  const bothWays = (Object.keys(dA) as (keyof typeof dA)[]).map((t) => {
    const pts = allRows.filter(([, tr]) => tr === t).map(([, , p]) => Math.sign(p));
    return { t, hasUp: pts.includes(1), hasDown: pts.includes(-1) };
  });
  const oneWay = bothWays.filter((x) => !(x.hasUp && x.hasDown)).map((x) => x.t);
  check('every disposition can be moved both ways, so nothing only accumulates', oneWay.length === 0, bothWays.map((x) => `${x.t}:${x.hasUp ? '+' : ''}${x.hasDown ? '-' : ''}`).join(' '));
  check('and no row of either direction carries more than the design cap of five points', allRows.every(([, , p]) => Math.abs(p) <= 5));
  const back = afterEvent(dA, { id: 1, kind: 'keptFaith', month: 10, cause: 'a man kept his word' });
  check('the row that moves a man back is applied and written down like any other', back.d.loyalty > dA.loyalty && back.change.reason.includes('kept his word') && back.change.points > 0, `${dA.loyalty} -> ${back.d.loyalty}`);
}

// 13. more than one hope, with the design's four rules on them
{
  let worst = 0, underFloor = 0, men = 0;
  for (let id = 1; id <= 60; id++) {
    const m = newMind(id, SEED);
    const hs = hopesOf(m, SEED, 100);
    const act = hs.filter((h) => h.active);
    worst = Math.max(worst, act.length);
    if (act.some((h) => h.strength < 20)) underFloor++;
    if (hs.length > 0) men++;
  }
  check('a man carries hopes and never more than three of them at once', men === 60 && worst <= 3 && worst > 0, `most active ${worst}`);
  check('a hope under 20 of 100 is quiet rather than pulling weakly', underFloor === 0);
  const m7 = newMind(7, SEED);
  const hs = hopesOf(m7, SEED, 100);
  const dr7 = dreamOf(m7, SEED, 100);
  const ag7 = agendaOf(dr7, 100);
  const topicOfDream = DREAM_TOPIC[dr7.kind];
  const three = pullFromHopes(hs, ag7, topicOfDream, 100, false);
  const one = pullFromHopes(hs.filter((h) => h.kind === dr7.kind), ag7, topicOfDream, 100, false);
  check('three hopes at once are not three times the pull', !!three && !!one && JSON.stringify(three) === JSON.stringify(one), JSON.stringify(three));
  const soft: Hope[] = [{ ...hs[0], kind: 'land', strength: 90, urgency: 40, lastConsidered: 0, active: true }];
  const hard: Hope[] = [{ ...soft[0], urgency: 80 }];
  check('when survival is at stake a want that is not urgent does not count', pullFromHopes(soft, ag7, 'land', 100, true) === null);
  check('but an urgent one does', !!pullFromHopes(hard, ag7, 'land', 100, true));
  const r1 = reconsider(hs, hs[0].id, 100);
  const r2b = reconsider(r1.hopes, hs[0].id, 102);
  const r3 = reconsider(r2b.hopes, hs[0].id, 103);
  check('he comes back to the same hope once, not twice inside three months', r1.allowed && !r2b.allowed && r3.allowed);
  check('and a hope he has just been on does not pull', pullFromHopes(r3.hopes, ag7, DREAM_TOPIC[hs[0].kind], 103, false) === null);
}

// 14. the book of what moved him
{
  const book = newTraitBook();
  const evs: TraitEvent[] = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, kind: 'waitedAndGained' as const, month: 10 + i * 3, cause: 'the grain held' }));
  const run = throughEventsInto(book, dA, evs);
  check('every change is kept, not only returned', book.entries.length === 4 && run.changes.length === 4);
  check('and the book can answer why he is more patient', changesOf(book, 'patience').length === 4 && changesOf(book, 'patience').every((c) => c.reason.includes('the grain held') && c.eventId > 0));
  check('the book says nothing about a disposition nothing happened to', changesOf(book, 'loyalty').length === 0);
  check('the book agrees with the man', Math.abs(run.d.patience - book.entries[3].next) < 1e-12);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
