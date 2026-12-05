// Rejection-rate report for the quality gate. Run: npx tsx tests/noor-brain-gate-test.ts
import { readFileSync } from 'node:fs';
import { speak, type LM, type Stance } from '../src/ai/noor-brain/Generator';
import { verify, speakChecked, type CheckName } from '../src/ai/noor-brain/Gate';
const lm: LM = JSON.parse(readFileSync(new URL('../src/ai/noor-brain/data/egy-lm.json', import.meta.url), 'utf8'));
let pass = 0, fail = 0; const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const topics = JSON.parse(readFileSync(new URL('../src/ai/noor-brain/data/topic-lexicon.json', import.meta.url), 'utf8'));
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const states: [string, Stance][] = [['calm', calm], ['hurried', { ...calm, urgency: 0.95 }], ['frightened', { ...calm, fear: 0.9, need: 0.8 }], ['close friend', { ...calm, closeness: 0.95, urgency: 0.5 }]];
for (const withTopic of [false, true]) {
  const per: Record<string, { n: number; pass: number; fail: Record<CheckName, number>; ok: string[]; bad: string[] }> = {};
  for (const [name, s] of states) {
    const r = { n: 0, pass: 0, fail: { completeness: 0, register: 0, relevance: 0, state_fit: 0, coherence: 0, novelty: 0 } as Record<CheckName, number>, ok: [] as string[], bad: [] as string[] };
    for (let k = 0; k < Number(process.env.N ?? 500); k++) {
      const u = speak(lm, { act: 'tell', topic: withTopic ? 'tax' : undefined, stance: 0 }, s, 9000 + k, new Set(), withTopic ? topics.tax : []); if (!u) continue;
      const v = verify(lm, u, s, topics); r.n++; if (v.pass) { r.pass++; if (r.ok.length < 4) r.ok.push(u.text); } else { for (const f of v.failed) r.fail[f]++; if (r.bad.length < 3) r.bad.push(`${u.text}  <- ${v.failed.join('+')}: ${Object.values(v.notes)[0]}`); }
    }
    per[name] = r;
  }
  console.log(`\n=== lines drawn raw from the generator, ${withTopic ? 'carrying the topic "tax"' : 'no topic'} ===`);
  for (const [name, r] of Object.entries(per)) {
    console.log(`${name}: ${r.pass}/${r.n} pass (${(100 * r.pass / r.n).toFixed(1)}%); failures by check ${JSON.stringify(r.fail)}`);
    r.ok.forEach((t) => console.log('   PASSED:', t)); r.bad.forEach((t) => console.log('   FAILED:', t));
  }
}
// shown lines: the gate never lets a failing line through
let shown = 0, leaked = 0, none = 0;
for (let k = 0; k < 300; k++) { const [, s] = states[k % 4]; const r = speakChecked(lm, { act: 'tell', stance: 0 }, s, 400 + k); if (!r) { none++; continue; } shown++; if (!verify(lm, r.utterance, s).pass) leaked++; }
console.log(`\nspeakChecked, 300 requests with no topic: ${shown} shown, ${none} said nothing (nothing passed in 30 draws), ${leaked} shown lines failing a check`);
check('no line that fails a check is ever shown', leaked === 0);
const t = speakChecked(lm, { act: 'refuse', topic: 'tax', stance: -1 }, calm, 1, topics);
console.log('tax answer shown:', t?.utterance.text, '| drawn', t?.drawn);
check('with a topic and its vocabulary, a line that passes is shown', !!t);
check('with a topic nobody has vocabulary for, the game says nothing rather than something it cannot show is relevant', speakChecked(lm, { act: 'tell', topic: 'weather', stance: 0 }, calm, 1, topics) === null);
console.log(`RESULT: ${pass} passed, ${fail} failed`);
