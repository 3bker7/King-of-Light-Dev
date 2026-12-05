// The pair test read per register. Run: npx tsx tests/noor-brain-judge-test.ts
import { readFileSync } from 'node:fs';
import { think, type ThoughtModel } from '../src/ai/noor-brain/Thought';
import { registerOf, pairSupport, judgeBoth, judgeSet } from '../src/ai/noor-brain/Judge';
import type { LM, Stance } from '../src/ai/noor-brain/Generator';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const rd = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const model: ThoughtModel = rd('../src/ai/noor-brain/data/thought.json');
const everyday: LM = rd('../src/ai/noor-brain/data/egy-lm.json');
const formal: LM = rd('../src/ai/noor-brain/data/egy-lm-formal.json');
const topics = rd('../src/ai/noor-brain/data/topic-lexicon.json');
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const king: Stance = { urgency: 0.4, fear: 0.7, closeness: 0.3, rank: 0.95, need: 0.7 };
const friend: Stance = { urgency: 0.4, fear: 0.1, closeness: 0.95, rank: 0.05, need: 0.4 };

check('a street line is recognised as everyday speech', registerOf('مش هينفع يا حبيبي أنا مش موجود') === 'everyday');
check('a court line is recognised as formal', registerOf('أستأذن مقامك الرفيع في عرض مظلمتي') === 'formal');

const lines = (s: Stance) => Array.from({ length: 40 }, (_, k) => think(model, { act: 'refuse', topic: 'tax', stance: -0.5 }, s, 61000 + k, topics.tax)).filter(Boolean) as any[];
const L = lines(calm), K = lines(king), F = lines(friend);
check('he produces lines in both registers', L.some((u) => registerOf(u.text) === 'everyday') && L.some((u) => registerOf(u.text) === 'formal'), `${L.filter((u) => registerOf(u.text) === 'formal').length} formal of ${L.length}`);

// the everyday judge is blind to formal speech, and that is the point of the second judge
const formalLines = L.filter((u) => registerOf(u.text) === 'formal');
const streetLines = L.filter((u) => registerOf(u.text) === 'everyday');
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const fOnEveryday = avg(formalLines.map((u) => pairSupport(everyday, u.text)));
const fOnFormal = avg(formalLines.map((u) => pairSupport(formal, u.text)));
check('the everyday judge scores formal lines low', fOnEveryday < 0.5, fOnEveryday.toFixed(2));
check('the formal judge scores the same lines higher', fOnFormal > fOnEveryday, `${fOnFormal.toFixed(2)} vs ${fOnEveryday.toFixed(2)}`);
if (streetLines.length >= 5) {
  const sOnEveryday = avg(streetLines.map((u) => pairSupport(everyday, u.text)));
  const sOnFormal = avg(streetLines.map((u) => pairSupport(formal, u.text)));
  check('and the street lines go the other way round', sOnEveryday > sOnFormal, `${sOnEveryday.toFixed(2)} vs ${sOnFormal.toFixed(2)}`);
}

// the verdict comes from the line's own register, and the other number is never read as a failure
const one = judgeBoth(everyday, formal, model, formalLines[0], calm, topics);
check('a formal line is judged by the formal judge', one.register === 'formal' && one.gate.by === 'formal');
check('its verdict score is the formal one, not the everyday one', one.verdictScore === one.formal);
check('the other judge is reported as information and named so', one.otherScore === one.everyday && /information, not a failure/.test(one.reading), one.reading);

// a whole set, read per register
const set = judgeSet(everyday, formal, model, L, calm, topics);
check('the set is reported per register', set.nE + set.nF === L.length && set.formalLines.onFormalJudge > set.formalLines.onEverydayJudge,
  `formal ${set.formalLines.onFormalJudge.toFixed(2)} vs ${set.formalLines.onEverydayJudge.toFixed(2)} on ${set.nF} lines`);

// the to-the-king case is the main case for player-facing lines
const setK = judgeSet(everyday, formal, model, K, king, topics);
check('to the king, most lines are formal', setK.nF > setK.nE, `${setK.nF} formal of ${K.length}`);
check('and they are read on the formal judge', setK.formalLines.onFormalJudge > 0, setK.formalLines.onFormalJudge.toFixed(2));
const setF = judgeSet(everyday, formal, model, F, friend, topics);
check('a close friend still gets formal lines, not only street ones', setF.nF > 0, `${setF.nF} formal of ${F.length}`);
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
