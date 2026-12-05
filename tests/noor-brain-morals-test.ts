// Morals, respect, boldness, candor, Arabic speech. New file. Run: npx tsx tests/noor-brain-morals-test.ts
import { updateTrust, makeRng } from '../src/ai/noor-brain/NoorBrain';
import { newMind, respond, applyMeaning, ledgerFor, appraisalOf, respectOf, trustOf, KING, type Mind, type Context } from '../src/ai/noor-brain/Dialogue';
import { witness, hearAbout, candorOf, moralOf, FOUNDATIONS, type MoralWeights } from '../src/ai/noor-brain/Morals';
import { say, voiceOf, kingSpeaks } from '../src/ai/noor-brain/Speech';

let pass = 0, fail = 0;
const failures: string[] = [];
function check(n: string, c: boolean, d = '') { if (c) pass++; else { fail++; failures.push('FAIL ' + n + ' ' + d); } }
const CTX: Context = { month: 5, seed: 7, listenerStanding: 1, watched: 0 };
const W = (o: Partial<MoralWeights>): MoralWeights => ({ care: 0.5, fairness: 0.5, loyalty: 0.5, authority: 0.5, sanctity: 0.5, ...o });
const mk = (id: number, o: Partial<Mind> = {}) => newMind(id, 7, o);
const base = { traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0.8, piety: 0 }, culture: { dims: { powerDistance: 0.5, tightness: 0.5 } } };

// ---- respect and trust are separate ledgers
{
  const m = mk(1, { ...base, moral: W({ authority: 0.2 }) }); m.trustIn[KING] = 0.5;
  const r0 = respectOf(m, KING, 1), t0 = trustOf(m, KING);
  witness(ledgerFor(m, KING), { fairness: -1, loyalty: -1 }, 1);
  check('seeing wrongdoing lowers respect and leaves trust where it was', respectOf(m, KING, 1) < r0 && trustOf(m, KING) === t0, r0.toFixed(2) + '->' + respectOf(m, KING, 1).toFixed(2));
  const r1 = respectOf(m, KING, 1);
  m.trustIn[KING] = updateTrust(m.trustIn[KING], true, makeRng(1));
  check('a cooperative dealing raises trust and leaves respect where it was', trustOf(m, KING) > t0 && respectOf(m, KING, 1) === r1);
  // trusting and insolent / respecting and distrusting
  const a = mk(2, { ...base, boldness: 0.95, moral: W({ authority: 0.1 }) }); a.trustIn[KING] = 0.9; witness(ledgerFor(a, KING), { fairness: -1, loyalty: -1 }, 3);
  const b = mk(3, { ...base, boldness: 0.2, moral: W({ authority: 0.95 }) }); b.trustIn[KING] = -0.6;
  check('a man can trust the king and not respect him, and respect him and not trust him', trustOf(a, KING) > 0.5 && respectOf(a, KING, 1) < 0.45 && trustOf(b, KING) < 0 && respectOf(b, KING, 1) > 0.8, `a ${respectOf(a, KING, 1).toFixed(2)} b ${respectOf(b, KING, 1).toFixed(2)}`);
}

// ---- reputation as he knows it is his own
{
  const x = mk(10, { ...base, moral: W({}) }), y = mk(11, { ...base, moral: W({}) }), z = mk(12, { ...base, moral: W({}) });
  witness(ledgerFor(x, KING), { fairness: -1, loyalty: -1 }, 1);       // x saw a broken promise
  hearAbout(ledgerFor(y, KING), { fairness: 1, loyalty: 1 }, 0.8);     // y was told good things
  check('each man holds his own view of the king, from what he saw or heard', appraisalOf(x, KING) < 0 && appraisalOf(y, KING) > 0 && appraisalOf(z, KING) === 0);
  const seen = mk(13, { ...base, moral: W({}) }), told = mk(14, { ...base, moral: W({}) });
  witness(ledgerFor(seen, KING), { fairness: 1 }, 1); hearAbout(ledgerFor(told, KING), { fairness: 1 }, 1);
  check('hearsay moves a view less than sight', ledgerFor(told, KING).fairness.n < ledgerFor(seen, KING).fairness.n);
  const dist = mk(15, { ...base, moral: W({}) }); hearAbout(ledgerFor(dist, KING), { fairness: 1 }, -0.5);
  check('a report from someone he distrusts counts for nothing', ledgerFor(dist, KING).fairness.n === 0);
  const l = mk(16, { ...base, moral: W({}) }); const steps: number[] = [];
  for (let i = 0; i < 10; i++) { const before = ledgerFor(l, KING).fairness.v; witness(ledgerFor(l, KING), { fairness: -1 }, 1); steps.push(ledgerFor(l, KING).fairness.v - before); }
  check('the tenth wrong moves the view less than the first', Math.abs(steps[9]) < Math.abs(steps[0]) && steps.every((s) => s < 0));
  const good = mk(17, { ...base, moral: W({}) }), bad = mk(18, { ...base, moral: W({}) });
  witness(ledgerFor(good, KING), { fairness: 1 }, 1); witness(ledgerFor(bad, KING), { fairness: -1 }, 1);
  check('a wrong weighs 2.25 times a right (the model\'s loss aversion)', Math.abs(Math.abs(ledgerFor(bad, KING).fairness.n) / ledgerFor(good, KING).fairness.n - 2.25) < 1e-9);
  const fairnessMan = mk(19, { ...base, moral: W({ fairness: 0.95, loyalty: 0.05 }) }), loyalMan = mk(20, { ...base, moral: W({ fairness: 0.05, loyalty: 0.95 }) });
  for (const mm of [fairnessMan, loyalMan]) witness(ledgerFor(mm, KING), { fairness: -1, loyalty: 1 }, 1);
  check('the same deeds are judged by his own values: the same king looks different to two men', appraisalOf(fairnessMan, KING) < 0 && appraisalOf(loyalMan, KING) > 0);
}

// ---- register follows the listener (the failure to rule out: the same register for everyone)
{
  const bold = mk(30, { ...base, boldness: 0.9, moral: W({ authority: 0.3 }) });
  const beggar = 2, merchant = 3;
  witness(ledgerFor(bold, merchant), { fairness: 1, loyalty: 1 }, 3);   // an honest merchant he knows
  witness(ledgerFor(bold, KING), { fairness: -1, loyalty: -1 }, 3);     // a king he has seen break his word
  const meaning = { act: 'inform' as const, topic: 'tax' as const, stance: -0.5, amount: 0.3, sincere: true, why: ['t'] };
  const v = (id: number, standing: number) => voiceOf(bold, id, standing, meaning);
  const vk = v(KING, 1), vm = v(merchant, 0.5), vb = v(beggar, 0.05);
  check('one man speaks to a king, a merchant and a beggar in three different registers', new Set([vk.features.formal.toFixed(2), vm.features.formal.toFixed(2), vb.features.formal.toFixed(2)]).size === 3 && Math.abs(vk.respect - vm.respect) > 0.05, `${vk.respect.toFixed(2)} ${vm.respect.toFixed(2)} ${vb.respect.toFixed(2)}`);
  check('the insolent man is insolent to the king he has judged, and not to the merchant he respects', vk.features.insolent > vm.features.insolent + 0.1, `${vk.features.insolent.toFixed(2)} vs ${vm.features.insolent.toFixed(2)}`);
  const polite = mk(31, { ...base, boldness: 0.5, moral: W({ authority: 0.9 }) });
  witness(ledgerFor(polite, 5), { fairness: -1, loyalty: -1, authority: -1 }, 3); witness(ledgerFor(polite, 6), { fairness: 1, loyalty: 1, authority: 1 }, 3);
  const rs = [respectOf(polite, 5, 0.3), respectOf(polite, 6, 0.3), respectOf(polite, KING, 1), respectOf(polite, 7, 0.05)];
  check('the respectful man is not respectful to everyone: respect spreads across listeners', Math.max(...rs) - Math.min(...rs) > 0.3, rs.map((x) => x.toFixed(2)).join(' '));
  check('for any one listener, the spread of insolence across ten different men is wide', (() => { const ins: number[] = []; for (let i = 0; i < 10; i++) { const q = mk(100 + i, { ...base, boldness: i / 9, moral: W({ authority: 1 - i / 9 }) }); ins.push(voiceOf(q, KING, 1, meaning).features.insolent); } return Math.max(...ins) - Math.min(...ins) > 0.15; })());
  // the words differ with the register
  const texts = new Set<string>();
  for (let month = 0; month < 30; month++) { texts.add(say(bold, KING, 1, meaning, { ...CTX, month }, 0).text); texts.add(say(bold, merchant, 0.5, meaning, { ...CTX, month }, 0).text); }
  check('and the words themselves differ between king and merchant', [...texts].length > 6);
}

// ---- same trust, different values, opposite things
{
  const mkv = (id: number, moral: MoralWeights) => { const m = mk(id, { ...base, boldness: 0.9, moral }); m.opinion.tax = -0.8; m.interest.tax = -0.8; m.trustIn[KING] = 0.5; return m; };
  const authMan = mkv(40, W({ authority: 0.95, fairness: 0.1 })), fairMan = mkv(41, W({ authority: 0.1, fairness: 0.95 }));
  const ask = { act: 'ask' as const, topic: 'tax' as const, stance: 0, amount: 0.3, sincere: true, why: [] };
  const ra = respond(authMan, KING, ask, CTX), rf = respond(fairMan, KING, ask, CTX);
  check('same trust in the king, different values: one defends the tax and the other calls it unjust', ra.stance > 0 && rf.stance < 0, `${ra.stance.toFixed(2)} vs ${rf.stance.toFixed(2)}`);
  check('and the first says it sincerely (he presumes the ruler right), not as a lie', ra.sincere === true);
}

// ---- boldness and honesty: four different men
{
  const mkc = (id: number, boldness: number, honesty: number) => { const m = mk(id, { traits: { generosity: 0, sociability: 0, ambition: 0, honesty, piety: 0 }, culture: { dims: { powerDistance: 0.9 } }, boldness, moral: W({ fairness: 0.3, authority: 0.2 }) }); m.opinion.food = -0.9; m.interest.food = 0.5; m.trustIn[KING] = -0.2; return m; };
  const ask = { act: 'ask' as const, topic: 'food' as const, stance: 0, amount: 0.3, sincere: true, why: [] };
  const boldHonest = respond(mkc(50, 0.95, 0.9), KING, ask, CTX);
  const timidHonest = respond(mkc(51, 0.1, 0.9), KING, ask, CTX);
  const veryTimid = respond(mkc(52, 0.0, 0.6), KING, ask, CTX);
  const liar = respond(mkc(53, 0.1, -0.8), KING, ask, CTX);
  check('the honest and bold man tells the king the harvest failed, plainly', boldHonest.candor === 'frank' && boldHonest.stance < -0.4 && boldHonest.sincere, boldHonest.candor + ' ' + boldHonest.stance.toFixed(2));
  check('the honest and timid man softens it or says the pleasing thing with guilt', (timidHonest.candor === 'softened' && timidHonest.stance < 0 && timidHonest.stance > boldHonest.stance) || (timidHonest.candor === 'pleasing_guilty' && (timidHonest.guilt ?? 0) > 0), timidHonest.candor + ' ' + timidHonest.stance.toFixed(2));
  check('a very timid honest man says the pleasing thing and knows it', veryTimid.candor === 'pleasing_guilty' && veryTimid.sincere === false && (veryTimid.guilt ?? 0) > 0, veryTimid.candor + ' ' + (veryTimid.guilt ?? 0).toFixed(2));
  check('the dishonest man says the pleasing thing with no guilt', liar.candor === 'pleasing_smooth' && (liar.guilt ?? 1) === 0 && !liar.sincere);
  check('four different outcomes for four different men', new Set([boldHonest.candor, timidHonest.candor, veryTimid.candor, liar.candor]).size >= 3);
  const m = mkc(54, 0.0, 0.7); const g0 = m.grudge[KING] ?? 0;
  const k = mk(KING, {});
  applyMeaning(m, k, { ...veryTimid, why: [] }, CTX);
  check('a forced pleasing answer leaves an honest man with resentment toward the one he said it to', (m.grudge[KING] ?? 0) > g0);
  check('candor is a pure function of boldness, honesty, fear, outrage, rank', candorOf({ boldness: 0.5, honesty: 0.5, fear: 0.2, outrage: 0, above: true }).kind === 'frank' && candorOf({ boldness: 0.1, honesty: 0.5, fear: 0.9, outrage: 0, above: true }).kind !== 'frank');
  check('moral outrage can carry a timid man to speak', candorOf({ boldness: 0.3, honesty: 0.9, fear: 0.5, outrage: 0.9, above: true }).kind === 'frank');
}

// ---- taboo
{
  const devout = mk(60, { ...base, moral: W({ authority: 0.95 }) }); devout.trustIn[KING] = -0.9; devout.grudge[KING] = 0.9;
  const r = respond(devout, KING, { act: 'insult', topic: 'general', stance: -0.8, amount: 0.5, sincere: true, why: [] }, CTX);
  check('an authority-minded man will not insult the king back, even in anger', r.act !== 'insult' && r.why.some((w) => w.includes('will not')), r.act);
  const free = mk(61, { ...base, moral: W({ authority: 0.1 }) }); free.trustIn[KING] = -0.9; free.grudge[KING] = 0.9;
  check('a man with little regard for rank will', respond(free, KING, { act: 'insult', topic: 'general', stance: -0.8, amount: 0.5, sincere: true, why: [] }, CTX).act === 'insult');
}

// ---- the moral weights come from traits and culture plus a personal residual
{
  const hi = moralOf(1, 7, { generosity: 1, sociability: 1, ambition: 0, honesty: 0, piety: 1 }, { dims: { hospitality: 1, reciprocity: 1, collectivism: 1, tightness: 1 } });
  const lo = moralOf(1, 7, { generosity: -1, sociability: -1, ambition: 0, honesty: 0, piety: -1 }, { dims: { hospitality: 0, reciprocity: 0, collectivism: 0, tightness: 0 } });
  check('moral weights rise with the traits and culture they derive from, same person', FOUNDATIONS.every((f) => hi[f] > lo[f]));
  const spread = new Set(Array.from({ length: 30 }, (_, i) => moralOf(i, 7, { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 }, { dims: {} }).fairness.toFixed(2)));
  check('and people with identical traits still differ in what they hold dear (the residual)', spread.size > 10);
}

// ---- Arabic, gender, memory by topic
{
  const f = mk(70, { ...base, female: true }), mm = mk(71, { ...base, female: false });
  let bad = 0, latin = 0, n = 0;
  for (let month = 0; month < 80; month++) {
    for (const [who, wrong, right] of [[f, 'ممتن ', 'ممتنة'], [mm, 'ممتنة', 'ممتن ']] as const) {
      const t = say(who, KING, 1, { act: 'thank', topic: 'tax', stance: 0.5, amount: 0.3, sincere: true, why: ['t'] }, { ...CTX, month }, 0).text + ' ';
      n++; if (t.includes(wrong) && !t.includes(right)) bad++; if (/[A-Za-z{}]/.test(t)) latin++;
    }
  }
  check('characters speak Arabic with no stray markers or Latin letters', latin === 0 && n === 160, String(latin));
  check('the speaker\'s own gender shapes the first-person form', bad === 0, String(bad));
  const nf = say(mk(72, { ...base }), KING, 1, { act: 'inform', topic: 'wages', stance: -0.6, amount: 0.3, sincere: true, why: ['t'] }, CTX, 0).text;
  check('feminine topic nouns take feminine agreement (الأجور ثقيلة, not ثقيل)', !/الأجور (ثقيل|ظالم|خانق)\b/.test(nf), nf);
  const c = mk(73, { ...base, boldness: 0.9 }); c.opinion.land = -0.7; c.interest.land = 0.9; c.trustIn[KING] = 0.2;
  const first = kingSpeaks({ standing: 1 }, c, 'ماذا عن الأرض؟', CTX).reply;
  const again = kingSpeaks({ standing: 1 }, c, 'ماذا عن الأرض؟', { ...CTX, month: 7 }).reply;
  check('he remembers having spoken on the topic and says so; a stranger on the topic does not', !first.meaning.recalls && !!again.meaning.recalls && again.parts.some((p) => p.startsWith('recall:')));
  const late = kingSpeaks({ standing: 1 }, c, 'ماذا عن الأرض؟', { ...CTX, month: 40 }).reply;
  check('after a long time he no longer refers back to it (forgotten)', !late.meaning.recalls);
  const pr = kingSpeaks({ standing: 1 }, mk(74, base), 'أعدك أن أخفض الضريبة بنسبة ٢٠٪', CTX);
  check('the king\'s Arabic is read: a promise on tax, down, 20%', pr.read.act === 'promise' && pr.read.topic === 'tax' && pr.read.stance < 0 && Math.abs(pr.read.amount - 0.2) < 1e-9);
}

console.log('');
for (const f of failures) console.log(f);
console.log('RESULT: ' + pass + ' passed, ' + fail + ' failed');
if (fail > 0) process.exitCode = 1;
