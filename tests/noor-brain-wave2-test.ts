// Wave 2 self-check: thinking, inference, investment, deliberation, dialogue, speech, deep state.
// New file. Run: npx tsx tests/noor-brain-wave2-test.ts
import { readFileSync } from 'node:fs';
import { LOSS_AVERSION } from '../src/ai/noor-brain/NoorBrain';
import {
  newBelief, beliefMean, beliefPull, observeOutcome, recencyWeights, experienceMean, EXPERIENCE_LAMBDA, thinkChance, takeTheBest, consult, readChange,
} from '../src/ai/noor-brain/Thinking';
import { infer, readNeighbour, perceivedMeanWealth, guessTreasury, shownShare, type Signal } from '../src/ai/noor-brain/Inference';
import { OPTIONS, scoreOption, chooseInvestment, shortfallTolerance, type Investor } from '../src/ai/noor-brain/Investment';
import { settle, householdCall, persuade, haggle, patienceOf, stated, reduceDissonance, chooseRecourse, buildPetition, hearPetition, advisePetition } from '../src/ai/noor-brain/Deliberation';
import { newMind, appraisalOf, respectOf, ledgerFor, respond, applyMeaning, tickPromises, fadeFeelings, KING, TOPICS, type Mind, type Meaning, type Context } from '../src/ai/noor-brain/Dialogue';
import { say, hear, converse, parseKing, kingSpeaks, voiceOf } from '../src/ai/noor-brain/Speech';
import { newDeep, learnMonth, investorOf, memberOf, FIELD_CONSUMERS, type Deep } from '../src/ai/noor-brain/DeepState';

let pass = 0, fail = 0;
const failures: string[] = [];
function check(n: string, c: boolean, d = '') { if (c) pass++; else { fail++; failures.push('FAIL ' + n + ' ' + d); } }
const near = (a: number, b: number, t = 1e-9) => Math.abs(a - b) <= t;

// ------------------------------------------------------------ thinking
{
  let b = newBelief(0.3, 30);
  const pulls: number[] = [];
  const moves: number[] = [];
  for (let i = 0; i < 10; i++) { const m0 = beliefMean(b); pulls.push(beliefPull(b)); b = observeOutcome(b, true); moves.push(beliefMean(b) - m0); }
  check('the first bad harvest moves belief more than the tenth', moves[0] > moves[9] && moves.every((x, i) => i === 0 || x < moves[i - 1]), moves[0].toFixed(3) + ' vs ' + moves[9].toFixed(3));
  check('every bad harvest still moves it (nothing absorbed)', moves.every((x) => x > 0));
  const young = observeOutcome(newBelief(0.3, 15), true), old = observeOutcome(newBelief(0.3, 60), true);
  check('a young head updates more than an old one (Malmendier and Nagel)', beliefMean(young) - 0.3 > beliefMean(old) - 0.3);
  const w = recencyWeights(10);
  check('weights sum to 1 and the newest outweighs the oldest', near(w.reduce((a, c) => a + c, 0), 1) && w[9] > w[0]);
  check('lambda is the cited 1.25', EXPERIENCE_LAMBDA === 1.25);
  check('recent experience outweighs old in the mean', experienceMean([1, 1, 1, 0, 0, 0]) < 0.5 && experienceMean([0, 0, 0, 1, 1, 1]) > 0.5);
  const base = { stakes: 0.3, surprise: 0.3, slack: 0.5, needForClosure: 0.5 };
  check('more stakes, more thinking', thinkChance({ ...base, stakes: 0.31 }) > thinkChance(base));
  check('more surprise, more thinking', thinkChance({ ...base, surprise: 0.31 }) > thinkChance(base));
  check('more slack, more thinking', thinkChance({ ...base, slack: 0.6 }) > thinkChance(base));
  check('a small thing at small stakes is mostly habit', thinkChance({ stakes: 0.05, surprise: 0.05, slack: 0.5, needForClosure: 0.5 }) < 0.2); // the floor is authored: about 14% of trivial things still get a second thought
  const ttb = takeTheBest(['a', 'b', 'c'], [{ name: 'price', value: () => 1 }, { name: 'kin', value: (o) => (o === 'b' ? 2 : 1) }], 'a');
  check('take-the-best stops at the first cue that tells options apart', ttb.pick === 'b' && ttb.cue === 'kin');
  check('with no cue it falls back on habit', takeTheBest(['a', 'b'], [{ name: 'x', value: () => 1 }], 'a').cue === 'habit');
  const c1 = consult(0.5, 0.1, [{ name: 'ruler', says: 0.9, trust: 0.9 }, { name: 'rumour', says: 0.1, trust: 0.1 }]);
  check('a trusted source moves the mind more than a distrusted one', c1.moved[0].by > Math.abs(c1.moved[1].by) && c1.estimate > 0.5, JSON.stringify(c1.moved));
  check('losing counts 2.25 times a gain (loss aversion reused)', near(readChange(-0.1) / readChange(0.1), -LOSS_AVERSION));
}

// ----------------------------------------------------------- inference
{
  const neigh = [0.2, 0.4, 0.6, 0.8].map((w) => ({ wealth: w, statusDrive: 0.9 }));
  const p = perceivedMeanWealth(neigh);
  check('status-seeking neighbours look richer than they are', p.error > 0, p.error.toFixed(3));
  const q = perceivedMeanWealth(neigh.map((n) => ({ ...n, statusDrive: 0.1 })));
  check('modest neighbours look poorer than they are', q.error < 0);
  check('a neighbour at the middle display share is read right', near(readNeighbour(0.5, 0.5), 0.5));
  check('display share rises with status drive', shownShare(0.9) > shownShare(0.1));
  const sig: Signal[] = ['a', 'b', 'c', 'd', 'e'].map((n, i) => ({ name: n, implies: 0.5, reliability: 0.5, salience: i / 5 }));
  const r = infer(0.5, 0.5, sig);
  check('only the loudest few are attended to; the rest are named as ignored', r.used.length === 3 && r.ignored.length === 2 && r.used[0] === 'e');
  const g1 = guessTreasury(0.5, { taxBite: 0.05, roadQuality: 0.5, neighbourShown: 0.5, rulerSeen: true }).estimate;
  const g2 = guessTreasury(0.5, { taxBite: 0.25, roadQuality: 0.5, neighbourShown: 0.5, rulerSeen: true }).estimate;
  check('a bigger tax bite lowers the guess about the treasury, even when the treasury is the same', g2 < g1, g1.toFixed(3) + ' vs ' + g2.toFixed(3));
  const loud = guessTreasury(0.5, { taxBite: 0.1, roadQuality: 0.5, neighbourShown: 0.95, rulerSeen: true }).estimate;
  const quiet = guessTreasury(0.5, { taxBite: 0.1, roadQuality: 0.5, neighbourShown: 0.3, rulerSeen: true }).estimate;
  check('a neighbour\'s new roof moves what a person thinks the kingdom has', loud > quiet);
}

// ----------------------------------------------------------- investment
{
  const base: Investor = { id: 1, surplus: 10, bufferMonths: 12, monthlyExpenses: 5, badBelief: 0.3, trustRuler: 0.8, thinks: 0.8, neighbours: {} };
  const poor: Investor = { ...base, bufferMonths: 0.5, surplus: 2 };
  const allowedOf = (i: Investor) => OPTIONS.filter((o) => scoreOption(i, o).allowed).map((o) => o.id);
  check('a household with almost no buffer is barred from the wild gambles', !allowedOf(poor).includes('voyage'), allowedOf(poor).join(','));
  check('a comfortable household may take more risk', allowedOf(base).length > allowedOf(poor).length, allowedOf(base).join(','));
  check('risk appetite rises with buffer, falls with pessimism', shortfallTolerance(12, 0.3) > shortfallTolerance(1, 0.3) && shortfallTolerance(6, 0.2) > shortfallTolerance(6, 0.8));
  const land = OPTIONS.find((o) => o.id === 'land')!;
  check('distrust of the ruler lowers the pull of land (he can reach it)', scoreOption({ ...base, trustRuler: 0.1 }, land).score < scoreOption({ ...base, trustRuler: 0.9 }, land).score);
  const hoard = OPTIONS.find((o) => o.id === 'hoard')!;
  check('hoarding is always an allowed fallback', scoreOption({ ...poor, badBelief: 0.9 }, hoard).allowed || chooseInvestment({ ...poor, badBelief: 0.9 }, 1, 1).pick === 'hoard');
  check('no option pays interest: the loan returns goodwill, never money', OPTIONS.find((o) => o.id === 'loan')!.mean === 0 && OPTIONS.find((o) => o.id === 'loan')!.social > 0);
  const nb = { ...base, thinks: 0.1, neighbours: { stock: 0.9 } as Investor['neighbours'] };
  const stockOpt = OPTIONS.find((o) => o.id === 'stock')!;
  check('a person who does not stop to think follows the neighbours; one who does follows less', scoreOption(nb, stockOpt).score > scoreOption({ ...nb, thinks: 0.9 }, stockOpt).score);
  const a = chooseInvestment(base, 5, 3), b = chooseInvestment(base, 5, 3);
  check('the choice is deterministic for the same seed and month', a.pick === b.pick);
  const picks = new Set<string>();
  for (let m = 0; m < 200; m++) picks.add(chooseInvestment(base, 5, m).pick);
  check('and not one fixed answer across months', picks.size >= 2, [...picks].join(','));
  check('every choice carries named reasons', a.scored.every((s) => s.why.length >= 3));
}

// ---------------------------------------------------------- deliberation
{
  const room = [
    { id: 1, opinion0: 0.9, stubbornness: 0.9, standing: 0.2 },
    { id: 2, opinion0: -0.9, stubbornness: 0.1, standing: 0.9 },
    { id: 3, opinion0: -0.5, stubbornness: 0.3, standing: 0.5 },
  ];
  const s = settle(room);
  const f1 = s.final.get(1) ?? 0, f2 = s.final.get(2) ?? 0, f3 = s.final.get(3) ?? 0;
  check('a stubborn person stays near his view; the pliant ones move, and those with standing who are pliant move too', f1 > 0.5 && f2 > -0.9 + 0.5 && f3 > -0.5 + 0.3, [f1, f2, f3].map((x) => x.toFixed(2)).join(' '));
  check('the pliant pair end closer to each other than to the stubborn one', Math.abs(f3 - f2) < Math.abs(f3 - f1));
  check('settling converges', s.rounds < 200);
  const flipped = room.map((m) => (m.id === 1 ? { ...m, standing: 0.95 } : m.id === 2 ? { ...m, standing: 0.2 } : m));
  check('whoever has standing carries the household', householdCall(room).call < householdCall(flipped).call);
  const l = { thinks: 0.9, stubbornness: 0.3, powerDistance: 0.5, opinion: 0 };
  const ap = { position: 1, quality: 0.8, interestFit: 0.9, identityFit: 0, speakerStanding: 0.2, trust: 0 };
  check('someone who stops to think is moved by a good argument from a nobody', persuade(l, ap).opinion > 0.1);
  check('someone who does not think is moved by standing, not by the argument', persuade({ ...l, thinks: 0.05 }, { ...ap, quality: 0.1, speakerStanding: 0.95, trust: 0.9 }).opinion > persuade({ ...l, thinks: 0.05 }, { ...ap, quality: 0.1, speakerStanding: 0.1, trust: 0.9 }).opinion);
  check('an appeal that clashes with who he is can push him the other way', persuade(l, { ...ap, identityFit: -0.9 }).opinion < 0);
  check('a stubborn listener moves less', persuade({ ...l, stubbornness: 0.9 }, ap).opinion < persuade(l, ap).opinion);
  const hg = haggle({ reserve: 10, patience: 0.9, alternative: 0 }, { reserve: 20, patience: 0.9, alternative: 100 });
  check('haggling reaches a price between the two reserves', hg.deal && hg.price >= 10 && hg.price <= 20, JSON.stringify({ p: hg.price, b: hg.benchmark }));
  const patientS = haggle({ reserve: 10, patience: 0.95, alternative: 0 }, { reserve: 20, patience: 0.6, alternative: 100 });
  const patientB = haggle({ reserve: 10, patience: 0.6, alternative: 0 }, { reserve: 20, patience: 0.95, alternative: 100 });
  check('the patient side gets the better price (Rubinstein)', patientS.price > patientB.price, patientS.price.toFixed(2) + ' vs ' + patientB.price.toFixed(2));
  check('the first-mover share matches the closed form', near(haggle({ reserve: 0, patience: 0.9, alternative: -1e9 }, { reserve: 1, patience: 0.9, alternative: 1e9 }).benchmark, (1 - 0.9) / (1 - 0.81), 1e-9));
  check('no overlap, no deal', !haggle({ reserve: 30, patience: 0.9, alternative: 0 }, { reserve: 20, patience: 0.9, alternative: 100 }).deal);
  check('a good alternative binds: the buyer who can buy elsewhere cheaper pays less', haggle({ reserve: 10, patience: 0.9, alternative: 0 }, { reserve: 20, patience: 0.9, alternative: 13 }).price < hg.price);
  check('urgency lowers patience', patienceOf(0.9) < patienceOf(0.1));
  check('every round of the haggle is logged', hg.offers.length >= 2);
  check('watched, a person states the room\'s view; unwatched, his own', stated(0.8, -0.8, 1, 1) < stated(0.8, -0.8, 0, 1) && near(stated(0.8, -0.8, 0, 1), 0.8));
  const dd = reduceDissonance(0.8, -0.2);
  check('what he kept saying slowly pulls his belief toward it', dd.opinion < 0.8 && dd.opinion > -0.2);
  check('voice when it can work, exit when it cannot and he can go', chooseRecourse({ grievance: 0.8, efficacy: 0.9, standing: 0.6, alternative: 0.5, attachment: 0.3 }).pick === 'voice' && chooseRecourse({ grievance: 0.8, efficacy: 0.05, standing: 0.6, alternative: 0.9, attachment: 0.1 }).pick === 'exit' && chooseRecourse({ grievance: 0.05, efficacy: 0.5, standing: 0.5, alternative: 0.5, attachment: 0.5 }).pick === 'loyalty');
  const nobodies = Array.from({ length: 30 }, (_, i) => ({ id: 100 + i, opinion0: 0, stubbornness: 0.5, standing: 0.02 }));
  const elders = [{ id: 200, opinion0: 0, stubbornness: 0.5, standing: 0.9 }, { id: 201, opinion0: 0, stubbornness: 0.5, standing: 0.9 }];
  const pet = { id: 1, opinion0: 0, stubbornness: 0.5, standing: 0.3 };
  check('standing, not headcount, carries a petition', buildPetition(1, pet, 'tax', 0.5, 0.5, elders).strength > buildPetition(1, pet, 'tax', 0.5, 0.5, nobodies).strength);
  const pt = buildPetition(1, pet, 'tax', 0.5, 0.8, elders);
  check('an NPC ruler answers by a seeded roll with reasons', hearPetition(pt, { listens: 0.8, costOfGranting: 0.3 }, 0.01).grant && !hearPetition(pt, { listens: 0.8, costOfGranting: 0.3 }, 0.999).grant && hearPetition(pt, { listens: 0.8, costOfGranting: 0.3 }, 0.5).reasons.length === 4);
  check('for a player king it only advises, with reasons', ['grant', 'partly', 'refuse'].includes(advisePetition(pt, 0.3).lean) && advisePetition(pt, 0.3).reasons.length >= 2);
}

// ----------------------------------------------------- dialogue and speech
const CTX: Context = { month: 5, seed: 7, listenerStanding: 1, watched: 0 };
const mk = (id: number, o: Partial<Mind> = {}) => newMind(id, 7, o);
const warm = () => mk(1, { traits: { generosity: 0.6, sociability: 0.8, ambition: 0, honesty: 0.8, piety: 0.9 }, culture: { dims: { powerDistance: 0.7, hospitality: 0.8 } } });
const cold = () => mk(2, { traits: { generosity: -0.6, sociability: -0.7, ambition: 0.7, honesty: -0.5, piety: -0.6 }, culture: { dims: { powerDistance: 0.3, hospitality: 0.2 }, voice: 'argue' } });
{
  const setup = (m: Mind) => { m.opinion.tax = -0.8; m.interest.tax = -0.8; return m; };
  const kq = (m: Mind, t = 'How is the tax?') => kingSpeaks({ standing: 1 }, m, t, CTX);
  const w = setup(warm()), c = setup(cold());
  w.trustIn[KING] = 0.6; c.trustIn[KING] = 0.6;
  const tw = kq(w).reply.text, tc = kq(c).reply.text;
  check('two characters in the same situation say different things', tw !== tc, tw + ' / ' + tc);
  // across many topics and months, different people differ almost always
  let differ = 0, total = 0;
  for (let month = 0; month < 60; month++) { const a = setup(warm()), b = setup(cold()); a.trustIn[KING] = b.trustIn[KING] = 0.5; const x = kingSpeaks({ standing: 1 }, a, 'How is the tax?', { ...CTX, month }).reply.text; const y = kingSpeaks({ standing: 1 }, b, 'How is the tax?', { ...CTX, month }).reply.text; total++; if (x !== y) differ++; }
  check('and that holds across months, not by luck in one', differ / total > 0.95, differ + '/' + total);
  const w2 = setup(warm()); w2.trustIn[KING] = 0.8;
  const w3 = setup(warm()); w3.trustIn[KING] = -0.8; w3.grudge[KING] = 0.7;
  const r2 = kq(w2), r3 = kq(w3);
  check('the same person says something different to a king he trusts and one he does not', r2.reply.text !== r3.reply.text, r2.reply.text + ' / ' + r3.reply.text);
  check('his voice itself shifts with trust (warmth and distance)', voiceOf(w2, KING, 1, r2.reply.meaning).features.warm > voiceOf(w3, KING, 1, r3.reply.meaning).features.warm);
  const d1 = kq(setup(warm())).reply.text, d2 = kq(setup(warm())).reply.text;
  check('speech is deterministic for the same state, seed, month and turn', d1 === d2);
  check('every line carries a meaning with reasons', [r2, r3].every((r) => r.reply.meaning.why.length > 0 && !!r.reply.meaning.act && !!r.reply.meaning.topic));
  check('a bigger imposition raises the politeness weight (Brown and Levinson)', voiceOf(w, KING, 1, { act: 'threaten', topic: 'tax', stance: -1, amount: 1, sincere: true, why: [] }).weight > voiceOf(w, KING, 1, { act: 'greet', topic: 'tax', stance: 0, amount: 0, sincere: true, why: [] }).weight);
  const fearful = mk(3, { traits: { generosity: 0, sociability: 0, ambition: 0, honesty: -0.8, piety: 0 }, culture: { dims: { powerDistance: 0.95 } } });
  fearful.opinion.tax = -0.9; fearful.trustIn[KING] = -0.5;
  const lie = kingSpeaks({ standing: 1 }, fearful, 'How is the tax?', CTX).reply.meaning;
  check('a frightened, dishonest person says the pleasing thing and the line is marked insincere', lie.sincere === false && lie.stance > 0, JSON.stringify({ s: lie.stance, ok: lie.sincere }));
  const honest = mk(4, { traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0.9, piety: 0 }, culture: { dims: { powerDistance: 0.1 } } }); honest.opinion.tax = -0.9; honest.trustIn[KING] = 0.5;
  check('an honest, unafraid person says what he believes', kingSpeaks({ standing: 1 }, honest, 'How is the tax?', CTX).reply.meaning.sincere === true);
  // parse
  const pr = parseKing('I promise to lower the tax by 20%');
  check('the king\'s words are read as a promise on tax of 20%, direction down', pr.act === 'promise' && pr.topic === 'tax' && near(pr.amount, 0.2) && pr.stance < 0 && !!pr.promise);
  check('words it does not know are reported as not understood', parseKing('blue elephants dance').why[0].startsWith('not understood'));
  check('a negation flips the direction', parseKing('do not lower the tax').stance > 0);
  check('threat, thanks and greeting are read', parseKing('pay or else').act === 'threaten' && parseKing('thank you for your work').act === 'thank' && parseKing('peace be upon you').act === 'greet');
  // promises
  const p1 = mk(5), kingless = new Map<number, Mind>([[5, p1]]);
  p1.trustIn[KING] = 0.2;
  const kr = kingSpeaks({ standing: 1 }, p1, 'I promise to lower the tax by 20%', { ...CTX, month: 1 });
  check('a promise from the king is written into the listener\'s ledger', p1.promises.length === 1 && p1.promises[0].by === KING && p1.promises[0].dueAt === 4, kr.changes.join(';'));
  const keptMind = mk(6); keptMind.trustIn[KING] = 0.2; const brokenMind = mk(7); brokenMind.trustIn[KING] = 0.2;
  for (const mm of [keptMind, brokenMind]) mm.promises.push({ by: KING, to: mm.id, topic: 'tax', amount: 0.2, madeAt: 1, dueAt: 4, settled: null });
  tickPromises(new Map([[keptMind.id, keptMind]]), 4, () => true, 1);
  tickPromises(new Map([[brokenMind.id, brokenMind]]), 4, () => false, 1);
  const rise = (keptMind.trustIn[KING]) - 0.2, fall = 0.2 - (brokenMind.trustIn[KING]);
  check('a kept promise raises trust; a broken one cuts it by more', rise > 0 && fall > rise * 2, rise.toFixed(3) + ' vs ' + fall.toFixed(3));
  check('a broken promise leaves a grudge and costs the king\'s repute here, as this man sees it', brokenMind.grudge[KING] > 0 && appraisalOf(brokenMind, KING) < 0);
  check('a kept promise leaves gratitude', keptMind.gratitude[KING] > 0);
  // later it matters
  const later = (m: Mind) => respond(m, KING, { act: 'promise', topic: 'tax', stance: -0.5, amount: 0.5, sincere: true, why: [] }, CTX);
  const a1 = mk(8), a2 = mk(9);
  for (const m of [a1, a2]) { m.interest.tax = -0.5; m.trustIn[KING] = 0.1; }
  a2.promises.push({ by: KING, to: 9, topic: 'tax', amount: 0.2, madeAt: 0, dueAt: 1, settled: false }, { by: KING, to: 9, topic: 'wages', amount: 0.2, madeAt: 0, dueAt: 1, settled: false });
  a1.promises.push({ by: KING, to: 8, topic: 'tax', amount: 0.2, madeAt: 0, dueAt: 1, settled: true });
  const sc = (u: Meaning) => ['thank', 'concede', 'refuse'].indexOf(u.act);
  check('a promise made and broken before is discounted when the king promises again', sc(later(a1)) < sc(later(a2)), later(a1).act + ' vs ' + later(a2).act);
  // feuds and alliances
  const f1 = mk(10), f2 = mk(11);
  for (let i = 0; i < 6; i++) applyMeaning(f1, f2, { act: 'insult', topic: 'general', stance: -0.8, amount: 0.8, sincere: true, threatens: { kind: 'feud', amount: 0.8 }, why: [] }, { ...CTX, month: i });
  check('repeated insults make a feud on the injured side', f2.bond[f1.id] === 'feud' && f2.trustIn[f1.id] < 0);
  const g1 = mk(12), g2 = mk(13); g1.trustIn[13] = 0.8; g2.trustIn[12] = 0.8;
  const al = applyMeaning(g1, g2, { act: 'agree', topic: 'pact', stance: 0.8, amount: 0.5, sincere: true, why: [] }, CTX);
  check('agreeing a pact between people who trust each other forms an alliance, both ways', g1.bond[13] === 'ally' && g2.bond[12] === 'ally' && al.includes('alliance formed'));
  const h1 = mk(14), h2 = mk(15); h1.trustIn[15] = 0.1; h2.trustIn[14] = 0.1;
  applyMeaning(h1, h2, { act: 'agree', topic: 'pact', stance: 0.8, amount: 0.5, sincere: true, why: [] }, CTX);
  check('but not between strangers', h1.bond[15] === undefined);
  check('grudges fade slowly but never to a hard zero in one step', (() => { const m = mk(16); m.grudge[1] = 0.5; fadeFeelings(m); return m.grudge[1] < 0.5 && m.grudge[1] > 0.4; })());
  // conversation changes state
  const c1 = mk(20), c2 = mk(21);
  c1.opinion.land = 0.9; c1.interest.land = 0.9; c1.stubbornness = 0.2; c1.standing = 0.9; c2.opinion.land = -0.6; c2.interest.land = 0.9; c2.stubbornness = 0.2; c2.trustIn[20] = 0.6; c1.trustIn[21] = 0.6;
  const before = c2.opinion.land;
  const tr = converse(c1, c2, { ...CTX, listenerStanding: 0.5 }, 8);
  check('people talking to each other changes what one of them thinks', tr.some((t) => t.changes.length > 0) && c2.opinion.land !== before);
  check('every turn of a conversation has meaning and words', tr.every((t) => t.text.length > 3 && t.meaning.why.length > 0));
  // alignment
  const al1 = mk(30), al2 = mk(31);
  const first = say(al1, 31, 0.5, { act: 'inform', topic: 'trade', stance: 0.6, amount: 0.3, sincere: true, why: ['t'] }, CTX, 0);
  for (let i = 0; i < 3; i++) hear(al2, first);
  const key = first.parts.find((p) => p.startsWith('core:'))!;
  let hits = 0, hitsNo = 0;
  for (let k = 0; k < 300; k++) {
    const a = say(al2, 30, 0.5, { act: 'inform', topic: 'trade', stance: 0.6, amount: 0.3, sincere: true, why: ['t'] }, { ...CTX, month: k }, 0);
    const b = say(mk(31), 30, 0.5, { act: 'inform', topic: 'trade', stance: 0.6, amount: 0.3, sincere: true, why: ['t'] }, { ...CTX, month: k }, 0);
    if (a.parts.includes(key)) hits++; if (b.parts.includes(key)) hitsNo++;
  }
  check('a listener starts to echo a phrase he has heard (alignment)', hits > hitsNo, hits + ' vs ' + hitsNo);
  // variety
  const vm = mk(32); const seen = new Set<string>();
  for (let k = 0; k < 20; k++) seen.add(say(vm, KING, 1, { act: 'inform', topic: 'food', stance: 0.5, amount: 0.3, sincere: true, why: ['t'] }, { ...CTX, month: 1 }, k).text);
  check('the same person does not say the identical thing twenty times running', seen.size > 3, String(seen.size));
  // throughput
  const t0 = Date.now(); const pm = mk(40); pm.trustIn[KING] = 0.3;
  for (let k = 0; k < 5000; k++) say(pm, KING, 1, { act: 'petition', topic: TOPICS[k % TOPICS.length], stance: -0.5, amount: 0.5, sincere: true, why: ['t'] }, { ...CTX, month: k }, 0);
  const per = (Date.now() - t0) / 5000;
  check('a line costs well under a millisecond on this machine', per < 1, per.toFixed(4) + ' ms');
  console.log('speech throughput: ' + per.toFixed(4) + ' ms per line');
  void kingless;
}

// ------------------------------------------------------------ deep state
{
  const d = newDeep(1, 7); d.monthlyExpenses = 5; d.surplus = 20; d.wealth = 0.5;
  const before = d.belief.bad / (d.belief.bad + d.belief.good);
  for (let i = 0; i < 3; i++) learnMonth(d, 0.9);
  check('lived months feed belief and surprise', d.belief.bad / (d.belief.bad + d.belief.good) > before && d.lived.length === 3);
  learnMonth(d, 0.0);
  check('a good month after bad ones is a surprise', d.lastSurprise > 0.3, d.lastSurprise.toFixed(2));
  const inv = investorOf(d);
  check('the investor view is built from the person\'s own record', inv.bufferMonths === 4 && inv.badBelief > before);
  check('the room view uses the person\'s first opinion, not the drifted one', memberOf(d, 'tax').opinion0 === d.opinion0.tax);
  const text: Record<string, string> = {};
  const read = (f: string) => (text[f] ??= readFileSync(new URL('../src/ai/noor-brain/' + f, import.meta.url), 'utf8'));
  const keys = Object.keys(FIELD_CONSUMERS);
  const declared = (['Mind', 'Deep'] as const);
  void declared;
  const unread: string[] = [];
  for (const k of keys) for (const [f, fn, needle] of FIELD_CONSUMERS[k]) if (!read(f).includes(needle) || !read(f).includes(fn)) unread.push(k + ' <- ' + f + ':' + fn);
  check('every deep field names a reader and the reader\'s source mentions it', unread.length === 0, unread.join('; '));
  // every field on a Deep object must be in the table
  const sample = newDeep(2, 7) as Deep;
  const missing = Object.keys(sample).filter((k) => k !== 'id' && !(k in FIELD_CONSUMERS));
  check('no field exists without a consumer entry', missing.length === 0, missing.join(','));
}

console.log('');
for (const f of failures) console.log(f);
console.log('RESULT: ' + pass + ' passed, ' + fail + ' failed');
if (fail > 0) process.exitCode = 1;
