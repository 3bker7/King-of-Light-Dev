// Self-check for the generator. Run: npx tsx tests/noor-brain-generator-test.ts [raw-corpus-dir]
// The raw corpus stays outside the repo; if given, novelty is checked against the raw text itself (not just hashes).
import { readFileSync, readdirSync } from 'node:fs';
import { speak, targetLength, type LM, type Stance, type Intent } from '../src/ai/noor-brain/Generator';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const lm: LM = JSON.parse(readFileSync(new URL('../src/ai/noor-brain/data/egy-lm.json', import.meta.url), 'utf8'));
const calm: Stance = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
const say = (s: Stance, i: Intent, seed: number) => speak(lm, i, s, seed);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const N = 400;
const lensFor = (s: Stance) => { const o: number[] = []; for (let k = 0; k < N; k++) { const u = say(s, { act: 'tell', stance: 0 }, 1000 + k); if (u) o.push(u.words); } return o; };
const base = lensFor(calm), hurried = lensFor({ ...calm, urgency: 0.95 }), scared = lensFor({ ...calm, fear: 0.9 }), close = lensFor({ ...calm, closeness: 0.95 }), needy = lensFor({ ...calm, need: 0.95 });
console.log(`mean words: calm ${mean(base).toFixed(2)}, hurried ${mean(hurried).toFixed(2)}, frightened ${mean(scared).toFixed(2)}, close friend ${mean(close).toFixed(2)}, desperate to be understood ${mean(needy).toFixed(2)}`);
check('urgency shortens speech', mean(hurried) < mean(base) - 0.5);
check('fear lengthens speech', mean(scared) > mean(base) + 1);
// reversed on purpose: a man has more to say to someone he knows, and less to explain to a stranger (register and length follow the
// listener). The old check asserted the opposite; it is updated here rather than deleted, and the reason is in the thought document.
check('closeness lengthens speech (he has more to say to someone he knows)', mean(close) > mean(base));
check('haste takes most of that away (a hurried man does not linger even with a friend)', mean(lensFor({ ...close, urgency: 0.95 })) < mean(close));
check('wanting to be understood lengthens speech', mean(needy) > mean(base) + 0.5);
check('a hurried man often says one or two words', hurried.filter((x) => x <= 2).length / hurried.length > 0.3, (hurried.filter((x) => x <= 2).length / hurried.length).toFixed(2));
check('a frightened man sometimes runs on past twelve words', scared.filter((x) => x >= 12).length > 5, String(scared.filter((x) => x >= 12).length));
// novelty: nothing generated is in the training text
const all: string[] = []; const raw = process.argv[2];
let verbatim = 0, total = 0, rawChecked = false;
const rawSet = new Set<string>();
if (raw) { rawChecked = true; for (const f of readdirSync(raw)) for (const l of readFileSync(`${raw}/${f}`, 'utf8').split('\n')) { const p = l.split('\t'); const t = (f.endsWith('.tsv') ? p[2] : p[0]) ?? ''; rawSet.add(t.replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '').replace(/[^\u0600-\u06FF\s؟?!]/g, ' ').replace(/([؟?!])/g, ' $1 ').replace(/\s+/g, ' ').trim()); } }
const states: Stance[] = [calm, { ...calm, urgency: 0.9 }, { ...calm, fear: 0.9 }, { ...calm, closeness: 0.9 }];
for (let k = 0; k < 1500; k++) { const u = say(states[k % 4], { act: 'tell', stance: 0 }, 50000 + k); if (!u) continue; total++; all.push(u.text); const t = u.text.replace(/([؟?!])/g, ' $1').replace(/\s+/g, ' ').trim(); if (rawSet.has(t)) verbatim++; }
check('every generated line is new: none appears verbatim in the training text', verbatim === 0 && total > 1400, `${verbatim} of ${total}, raw text checked: ${rawChecked}`);
check('distinct lines: at least 90% of generated lines differ from each other', new Set(all).size >= total * 0.9, `${new Set(all).size}/${total}`);
// same state, one thing changed -> different utterance
const a = say(calm, { act: 'tell', stance: 0 }, 5)!, b = say({ ...calm, fear: 0.9 }, { act: 'tell', stance: 0 }, 5)!;
check('the same seed with one thing changed in the state gives a different utterance', a.text !== b.text, `${a.text} | ${b.text}`);
check('deterministic: same state and seed gives the same utterance', say(calm, { act: 'tell', stance: 0 }, 5)!.text === a.text);
// meaning survives a grunt
const grunt = speak(lm, { act: 'refuse', topic: 'tax', stance: -0.8, amount: 0.7 }, { urgency: 1, fear: 0, closeness: 1, rank: 0, need: 0 }, 9)!;
check('a one- or two-word grunt still carries what it refuses', grunt.words <= 3 && grunt.meaning.act === 'refuse' && grunt.meaning.topic === 'tax' && grunt.meaning.stance === -0.8, `${grunt.text} -> ${JSON.stringify(grunt.meaning)}`);
// length distribution against the real sample (Tatoeba arz: mean 4.05, 5.3% one word, 81.3% five or fewer, 0.9% twelve or more)
const mid = lensFor({ urgency: 0.5, fear: 0.2, closeness: 0.5, rank: 0.2, need: 0.2 });
const sh = (xs: number[], f: (x: number) => boolean) => xs.filter(f).length / xs.length;
console.log(`neutral-state generated lengths: mean ${mean(mid).toFixed(2)}, one word ${(100 * sh(mid, (x) => x === 1)).toFixed(1)}%, five or fewer ${(100 * sh(mid, (x) => x <= 5)).toFixed(1)}%, twelve or more ${(100 * sh(mid, (x) => x >= 12)).toFixed(1)}% (real sample: 4.05, 5.3%, 81.3%, 0.9%)`);
console.log('targetLength spread:', [calm, { ...calm, urgency: 1 }, { ...calm, fear: 1, need: 1 }].map((s) => targetLength(s).toFixed(1)).join(' / '));
console.log('SAMPLES (calm, hurried, frightened, close friend):');
for (let k = 0; k < 5; k++) console.log('  ', [calm, { ...calm, urgency: 0.95 }, { ...calm, fear: 0.9, need: 0.8 }, { ...calm, closeness: 0.95, urgency: 0.5 }].map((s) => say(s, { act: 'tell', stance: 0 }, 700 + k)?.text).join('  |  '));
console.log(`RESULT: ${pass} passed, ${fail} failed`);
