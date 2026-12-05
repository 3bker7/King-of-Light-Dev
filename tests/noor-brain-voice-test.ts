// Futility (learned), respect fading and refreshing. New file. Run: npx tsx tests/noor-brain-voice-test.ts
import { newMind, respond, applyMeaning, respectOf, ledgerFor, fadeFeelings, refreshRespect, favourTo, futilityToward, KING, type Mind, type Context, type Meaning } from '../src/ai/noor-brain/Dialogue';
import { witness, futilityOf, learnVoice, type MoralWeights } from '../src/ai/noor-brain/Morals';

let pass = 0, fail = 0;
const failures: string[] = [];
function check(n: string, c: boolean, d = '') { if (c) pass++; else { fail++; failures.push('FAIL ' + n + ' ' + d); } }
const CTX: Context = { month: 5, seed: 7, listenerStanding: 1, watched: 0 };
const W = (o: Partial<MoralWeights>): MoralWeights => ({ care: 0.5, fairness: 0.5, loyalty: 0.5, authority: 0.5, sanctity: 0.5, ...o });
const base = { traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0.8, piety: 0 }, culture: { dims: { powerDistance: 0.5, tightness: 0.5 } } };
const mk = (id: number, o: Partial<Mind> = {}) => { const m = newMind(id, 7, { ...base, ...o }); m.opinion.tax = -0.8; m.interest.tax = -0.8; return m; };
const king = newMind(KING, 7, { standing: 1 });
const brush: Meaning = { act: 'refuse', topic: 'tax', stance: -0.5, amount: 0.4, sincere: true, why: [] };
const yes: Meaning = { act: 'concede', topic: 'tax', stance: 0.3, amount: 0.4, sincere: true, why: [] };
const speak = (m: Mind, month: number) => { const r = respond(m, KING, null, { ...CTX, month }); return r; };
/** he speaks up; the king answers with `ans` */
const exchange = (m: Mind, ans: Meaning, month: number) => { const said = respond(m, KING, { act: 'ask', topic: 'tax', stance: 0, amount: 0.3, sincere: true, why: [] }, { ...CTX, month }); applyMeaning(m, king, { ...said, act: 'complain', topic: 'tax' }, { ...CTX, month }); applyMeaning(king, m, ans, { ...CTX, month }); return said; };

// 1. a bold man who keeps being ignored goes quiet. Measured, not asserted: how many brush-offs it takes.
{
  const ask: Meaning = { act: 'ask', topic: 'tax', stance: 0, amount: 0.3, sincere: true, why: [] };
  const dareOf = (m: Mind) => Number((respond(m, KING, ask, { ...CTX, month: 30 }).why.find((w) => w.startsWith('dare')) ?? '').match(/dare (-?[\d.]+)/)?.[1]);
  const mkBold = (id: number) => { const m = mk(id, { boldness: 0.9, moral: W({ authority: 0.2 }) }); m.trustIn[KING] = 0.2; return m; };
  const timid = mk(2, { boldness: 0.2, moral: W({ authority: 0.2 }) }); timid.trustIn[KING] = 0.2;
  exchange(timid, yes, 6);
  const dt = dareOf(timid);
  const bold = mkBold(1);
  check('before being ignored the bold man speaks plainly', respond(bold, KING, ask, CTX).candor === 'frank');
  let silent = -1, below = -1, prev = dareOf(bold), mono = true;
  const trace: string[] = [prev.toFixed(2)];
  for (let n = 1; n <= 12; n++) {
    exchange(bold, brush, 6 + n);
    const d = dareOf(bold); trace.push(d.toFixed(2)); if (d > prev + 1e-9) mono = false; prev = d;
    if (silent < 0 && respond(bold, KING, ask, { ...CTX, month: 30 }).candor !== 'frank') silent = n;
    if (below < 0 && d < dt) below = n;
  }
  console.log(`bold man's daring after 0..12 brush-offs: ${trace.join(' ')}; timid man heard once: ${dt.toFixed(2)}`);
  console.log(`bold man stops speaking plainly after ${silent} brush-offs; falls below the timid man heard once after ${below}`);
  check('each brush-off lowers the bold man daring (never raises it)', mono);
  check('the bold man ends up not telling the king the true thing', silent > 0 && silent <= 8, String(silent));
  check('and, ignored enough, quieter than a timid man who was heard once', below > 0 && below <= 12, String(below));
}
// 2. being heard undoes it
{
  const m = mk(3, { boldness: 0.9, moral: W({ authority: 0.2 }) }); m.trustIn[KING] = 0.2;
  for (let i = 0; i < 3; i++) exchange(m, brush, 6 + i);
  const low = futilityToward(m, KING);
  for (let i = 0; i < 4; i++) exchange(m, yes, 10 + i);
  check('being heard again lowers learned futility', futilityToward(m, KING) < low, `${low.toFixed(2)} -> ${futilityToward(m, KING).toFixed(2)}`);
}
// 3. it carries over a little to others above him, but less than to the one who ignored him
{
  const m = mk(4, {}); m.voice[KING] = { heard: 0, ignored: 6 };
  check('futility toward a stranger above him is a share of what he learned with the king', futilityToward(m, 77) > 0 && futilityToward(m, 77) < futilityToward(m, KING), `${futilityToward(m, 77).toFixed(2)} vs ${futilityToward(m, KING).toFixed(2)}`);
  check('one ignored try does not settle it (doubt prior)', futilityOf(learnVoice(undefined, false)) < 0.4);
}
// 4. left alone, hope slowly returns
{
  const m = mk(5, {}); m.voice[KING] = { heard: 0, ignored: 6 }; const a = futilityOf(m.voice[KING]);
  for (let i = 0; i < 40; i++) fadeFeelings(m);
  check('with time and no new try, futility eases', futilityOf(m.voice[KING]) < a);
}
// 5. respect fades unless refreshed
{
  const m = mk(6, { moral: W({ authority: 0.2 }) }); witness(ledgerFor(m, KING), { fairness: 1, loyalty: 1 }, 3); ledgerFor(m, 9);
  const r0 = respectOf(m, KING, 1);
  for (let i = 0; i < 12; i++) fadeFeelings(m);
  const r1 = respectOf(m, KING, 1);
  check('a year without anything to refresh it lowers respect', r1 < r0, `${r0.toFixed(2)} -> ${r1.toFixed(2)}`);
  check('but not below the floor', respectOf(m, KING, 1) >= 0.2);
  // faster when his values were violated
  const hurt = mk(7, { moral: W({ authority: 0.2 }) }), fine = mk(8, { moral: W({ authority: 0.2 }) });
  witness(ledgerFor(hurt, KING), { fairness: 1, loyalty: -0.9 }, 1); witness(ledgerFor(fine, KING), { fairness: 1, loyalty: 0.9 }, 1);
  // same starting respect: compare the relative drop in the freshness term
  for (let i = 0; i < 12; i++) { fadeFeelings(hurt); fadeFeelings(fine); }
  check('freshness falls faster for the man whose values were violated', hurt.fresh[KING] < fine.fresh[KING], `${hurt.fresh[KING].toFixed(2)} vs ${fine.fresh[KING].toFixed(2)}`);
  // the four refreshers
  const r = mk(9, { moral: W({}) }); ledgerFor(r, KING); for (let i = 0; i < 12; i++) fadeFeelings(r);
  const f0 = r.fresh[KING];
  refreshRespect(r, KING, 'presence'); const fp = r.fresh[KING];
  refreshRespect(r, KING, 'public_word'); const fw = r.fresh[KING];
  refreshRespect(r, KING, 'fair_act'); const fa = r.fresh[KING];
  check('presence, a public word and a fair act each refresh it, a fair act most', fp > f0 && fw > fp && fa > fw && (fa - fw) > (fw - fp), `${f0.toFixed(2)} ${fp.toFixed(2)} ${fw.toFixed(2)} ${fa.toFixed(2)}`);
  // favour to someone he respects
  const a = mk(20, { moral: W({}) }), b = mk(21, { moral: W({}) }); witness(ledgerFor(a, 30), { fairness: 1 }, 2); a.fresh[KING] = 0.3; b.fresh[KING] = 0.3;
  favourTo([a, b], KING, 30, () => 0.5);
  check('a favour to someone he respects counts more than one to a man he does not know', a.fresh[KING] >= b.fresh[KING]);
  // presence in a talk does it in the game flow
  const t = mk(22, { moral: W({}) }); t.fresh[KING] = 0.5; applyMeaning(king, t, { act: 'greet', topic: 'general', stance: 0.3, amount: 0.3, sincere: true, why: [] }, CTX);
  check('simply being there in a talk refreshes it', t.fresh[KING] > 0.5);
}
console.log(failures.join('\n'));
console.log(`RESULT: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
