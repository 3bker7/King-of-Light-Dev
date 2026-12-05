import { readFileSync } from 'node:fs';
import { checkGrammar, featuresOf } from '/tmp/kol/src/ai/noor-brain/Grammar';
import { think, type ThoughtModel } from '/tmp/kol/src/ai/noor-brain/Thought';
import { pairSupport, registerOf, judgeBoth } from '/tmp/kol/src/ai/noor-brain/Judge';
import { verify } from '/tmp/kol/src/ai/noor-brain/Gate';
import type { LM, Stance } from '/tmp/kol/src/ai/noor-brain/Generator';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const model: ThoughtModel = rd('/tmp/kol/src/ai/noor-brain/data/thought.json');
const everyday: LM = rd('/tmp/kol/src/ai/noor-brain/data/egy-lm.json');
const formal: LM = rd('/tmp/kol/src/ai/noor-brain/data/egy-lm-formal.json');
const topics = rd('/tmp/kol/src/ai/noor-brain/data/topic-lexicon.json');
const STREET = new Set('مش ده دي دا ايه إيه ازاي إزاي كده كدا عايز عاوز بقى بقا اللي اللى الي دلوقتي لسه فين ليه امتى بتاع اهو أهو خالص قوي اوي يلا خلاص برضه برده كمان مفيش فيه عشان علشان بس ماشي طيب يعني'.split(' '));
const corpus = readFileSync('/tmp/clean4/clean.txt', 'utf8').split('\n').map((s) => s.trim()).filter((s) => s.length > 2);
const streetish = corpus.filter((l) => l.split(/\s+/).some((w) => STREET.has(w)));

function rate(lines: string[], label: string) {
  const counts: Record<string, number> = {};
  let rej = 0;
  for (const l of lines) { const v = checkGrammar(l); if (!v.pass) { rej++; for (const r of v.rules) counts[r] = (counts[r] ?? 0) + 1; } }
  console.log(`${label}: ${lines.length} lines, rejected ${rej} (${(100 * rej / lines.length).toFixed(1)}%)`, JSON.stringify(counts));
  return rej / lines.length;
}
rate(corpus, 'corpus, all');
rate(streetish, 'corpus, lines with a street marker');

// corruptions: each is a mistake a grammar check should catch
function corrupt(lines: string[]) {
  const out: Record<string, [string, string][]> = { person: [], negation: [], double: [], dangling: [] };
  const pre = ['بت', 'بي', 'بن'];
  for (const l of lines) {
    const w = l.split(/\s+/);
    if (out.person.length < 300) {
      for (let i = 0; i < w.length - 1; i++) {
        const subj = w[i];
        const want: Record<string, string> = { 'هو': 'بي', 'إنت': 'بت', 'إحنا': 'بن', 'انت': 'بت', 'احنا': 'بن' };
        if (!want[subj]) continue;
        for (let j = i + 1; j < Math.min(w.length, i + 3); j++) {
          if (/^ب(ت|ي|ن)[\u0621-\u064A]{2,}$/.test(w[j])) {
            const wrong = pre.find((p) => p !== w[j].slice(0, 2))!;
            const bad = [...w]; bad[j] = wrong + w[j].slice(2);
            out.person.push([l, bad.join(' ')]);
            i = w.length; break;
          }
        }
      }
    }
    if (out.negation.length < 300) {
      for (let i = 0; i < w.length - 1; i++) {
        if (w[i] === 'ما' && /ش$/.test(w[i + 1] ?? '')) {
          const bad = [...w]; bad[i + 1] = bad[i + 1].slice(0, -1);
          out.negation.push([l, bad.join(' ')]); break;
        }
      }
    }
    if (out.double.length < 300) {
      const i = w.indexOf('ما');
      if (i > 0 && /ش$/.test(w[i + 1] ?? '')) { const bad = [...w]; bad.splice(i, 0, 'مش'); out.double.push([l, bad.join(' ')]); }
    }
    if (out.dangling.length < 300) out.dangling.push([l, l + ' لأن']);
  }
  return out;
}
const C = corrupt(corpus);
for (const [k, pairs] of Object.entries(C)) {
  const cleanPass = pairs.filter(([a]) => checkGrammar(a).pass).length;
  const caught = pairs.filter(([a, b]) => checkGrammar(a).pass && !checkGrammar(b).pass).length;
  console.log(`corruption ${k}: ${pairs.length} pairs, clean accepted ${cleanPass}, corrupted caught ${caught} (${(100 * caught / Math.max(1, cleanPass)).toFixed(1)}% of accepted cleans)`);
}

// generated lines: what the grammar gate does to today's output, and what it does to the two judges
const stances: [string, Stance][] = [
  ['calm', { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 }],
  ['hurried', { urgency: 0.9, fear: 0.2, closeness: 0.4, rank: 0.2, need: 0.2 }],
  ['king', { urgency: 0.4, fear: 0.7, closeness: 0.3, rank: 0.95, need: 0.7, toKing: true, deference: 0.7 }],
  ['friend', { urgency: 0.4, fear: 0.1, closeness: 0.95, rank: 0.05, need: 0.4 }],
];
const acts: any[] = ['agree', 'refuse', 'ask', 'plead', 'warn', 'tell'];
const all: any[] = [];
for (const [nm, s] of stances) for (const act of acts) for (let k = 0; k < 25; k++) {
  const u = think(model, { act, topic: 'tax', stance: -0.4 }, s, 91000 + k, topics.tax);
  if (u) all.push({ u, s, nm, act });
}
let gRej = 0, gateRej = 0, both = 0;
const surv: any[] = [];
for (const x of all) {
  const g = checkGrammar(x.u.text, x.u.meaning); if (!g.pass) gRej++;
  const v = verify(registerOf(x.u.text) === 'everyday' ? everyday : formal, x.u, x.s, topics); if (!v.pass) gateRej++;
  if (g.pass && v.pass) { both++; surv.push(x); }
}
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
console.log(`generated: ${all.length} lines, grammar rejects ${gRej} (${(100 * gRej / all.length).toFixed(1)}%), old gate rejects ${gateRej} (${(100 * gateRej / all.length).toFixed(1)}%), both pass ${both}`);
const pairOf = (xs: any[], lm: LM) => avg(xs.map((x) => pairSupport(lm, x.u.text)));
console.log(`join test (mean pairs seen by the judge of the line's own register): all ${avg(all.map((x) => pairSupport(registerOf(x.u.text) === 'everyday' ? everyday : formal, x.u.text))).toFixed(3)}, survivors ${avg(surv.map((x) => pairSupport(registerOf(x.u.text) === 'everyday' ? everyday : formal, x.u.text))).toFixed(3)}`);
console.log(`survivors by stance:`, stances.map(([nm]) => `${nm} ${surv.filter((x) => x.nm === nm).length}/150`).join(', '));
const byStanceAll = stances.map(([nm]) => `${nm} join ${pairOf(all.filter((x) => x.nm === nm), everyday).toFixed(2)}`).join(', ');
console.log('join by stance (everyday judge): ' + byStanceAll);
console.log('grammar rejection by stance: ' + stances.map(([nm]) => { const xs = all.filter((x) => x.nm === nm); return `${nm} ${(100 * xs.filter((x) => !checkGrammar(x.u.text, x.u.meaning).pass).length / Math.max(1, xs.length)).toFixed(0)}%`; }).join(', '));
const why: Record<string, number> = {};
for (const x of all) for (const r of checkGrammar(x.u.text, x.u.meaning).rules) why[r] = (why[r] ?? 0) + 1;
console.log('rules broken on generated lines:', JSON.stringify(why));

// does a grammar failure point at a worse line? the two judges, split by the grammar verdict
const g = (x: any) => checkGrammar(x.u.text, x.u.meaning).pass;
const sc = (x: any) => pairSupport(registerOf(x.u.text) === 'everyday' ? everyday : formal, x.u.text);
const gr = all.filter((x) => !g(x)), gp = all.filter(g);
console.log(`grammar-failing lines: n=${gr.length} join ${avg(gr.map(sc)).toFixed(3)} words ${avg(gr.map((x) => x.u.words)).toFixed(1)}; grammar-passing: n=${gp.length} join ${avg(gp.map(sc)).toFixed(3)} words ${avg(gp.map((x) => x.u.words)).toFixed(1)}`);
