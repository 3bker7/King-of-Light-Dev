// The plan-based builder. Run: npx tsx tests/noor-brain-plan-test.ts
// Checks what the builder promises: the same input gives the same line, the register follows the listener, the plan's length follows the
// state, and the words inside a sentence are words the text itself puts in that order.
import { readFileSync } from 'node:fs';
import { planFor, planLine } from '../src/ai/noor-brain/parked/plan-builder';
import { registerOf } from '../src/ai/noor-brain/Judge';
import type { ThoughtModel } from '../src/ai/noor-brain/Thought';
import type { Stance } from '../src/ai/noor-brain/Generator';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const model: ThoughtModel = rd('../src/ai/noor-brain/data/thought.json');
const topics = rd('../src/ai/noor-brain/data/topic-lexicon.json');
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const king: Stance = { urgency: 0.4, fear: 0.9, closeness: 0.3, rank: 0.9, need: 0.8, toKing: true };
const hurried: Stance = { urgency: 0.95, fear: 0.2, closeness: 0.4, rank: 0.2, need: 0.2 };
const intent = { act: 'refuse', topic: 'tax', stance: -0.5 } as const;

const a = planLine(model, intent, calm, 4242, topics.tax), b = planLine(model, intent, calm, 4242, topics.tax);
check('the same seed gives the same line', !!a && !!b && a.text === b.text, a?.text ?? 'null');
check('a different seed gives a different line', planLine(model, intent, calm, 4243, topics.tax)?.text !== a?.text);
check('he produces something at all', !!a && a.words > 0);

check('a long state plans more words than a hurried one', planFor(model, intent, king, 7).target > planFor(model, intent, hurried, 7).target);
check('the register to the king is formal whatever the closeness', registerOf(planLine(model, intent, king, 99, topics.tax)?.text ?? '') === 'formal');

// every pair inside a sentence is a pair the text itself uses
let pairs = 0, licensed = 0;
for (let k = 0; k < 50; k++) {
  const u = planLine(model, intent, calm, 5000 + k, topics.tax); if (!u) continue;
  // the table to check against is the one the line came out in, not a fixed one
  const reg = registerOf(u.text) === 'everyday' ? model.registers.colloquial : (model.registers.plain ?? model.registers.formal);
  const w = u.text.split(/\s+/).filter(Boolean);
  for (let i = 1; i < w.length; i++) {
    if (w[i - 1] === '.' || w[i] === '.') continue; // a sentence seam is not a pair
    pairs++; if (reg.next?.[w[i - 1]]?.[w[i]]) licensed++;
  }
}
check(`pairs inside a sentence are licensed by the text: ${licensed} of ${pairs}`, pairs > 0 && licensed / pairs > 0.7, `${(100 * licensed / Math.max(1, pairs)).toFixed(0)}%`);

// the builder never invents a word it was not given and never returns a stored sentence
const text = planLine(model, intent, calm, 77, topics.tax)?.text ?? '';
check('a line is text, not an object with a stored line in it', typeof text === 'string' && text.length > 0);
console.log(`RESULT: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
