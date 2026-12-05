import { readFileSync } from 'node:fs';
import { checkGrammar, featuresOf } from '/tmp/kol/src/ai/noor-brain/Grammar';
const corpus = readFileSync('/tmp/clean4/clean.txt', 'utf8').split('\n').map((s) => s.trim()).filter((s) => s.length > 2);
const byRule: Record<string, string[]> = {};
for (const l of corpus) { const v = checkGrammar(l); for (const r of v.rules) (byRule[r] ??= []).push(l + '   << ' + v.reasons.join('; ')); }
for (const r in byRule) console.log(`--- ${r} (${byRule[r].length})\n` + byRule[r].slice(0, 5).join('\n'));
// negation corruption split by what follows ما
let past = 0, present = 0, caughtPast = 0, caughtPresent = 0;
for (const l of corpus) {
  const w = l.split(/\s+/);
  for (let i = 0; i < w.length - 1; i++) {
    if (w[i] === 'ما' && /ش$/.test(w[i + 1]) && w[i + 1].length >= 4) {
      const bad = [...w]; bad[i + 1] = bad[i + 1].slice(0, -1); const b = bad.join(' ');
      const isPresent = /^ب(ت|ي|ن)[\u0621-\u064A]{2,}$/.test(w[i + 1]) || /^ب[\u0621-\u064A]{3,}$/.test(w[i + 1]);
      if (isPresent) { present++; if (checkGrammar(l).pass && !checkGrammar(b).pass) caughtPresent++; }
      else { past++; if (checkGrammar(l).pass && !checkGrammar(b).pass) caughtPast++; }
      break;
    }
  }
}
console.log(`negation corruption: present-verb ${caughtPresent}/${present} caught, past-verb ${caughtPast}/${past} caught`);
// person corruption misses
const pre = ['بت', 'بي', 'بن'];
let tried = 0, missed: string[] = [];
for (const l of corpus) {
  if (tried >= 40) break;
  const w = l.split(/\s+/);
  const want: Record<string, string> = { 'هو': 'بي', 'إنت': 'بت', 'إحنا': 'بن', 'انت': 'بت', 'احنا': 'بن' };
  for (let i = 0; i < w.length - 1; i++) {
    if (!want[w[i]] || !/^ب(ت|ي|ن)[\u0621-\u064A]{2,}$/.test(w[i + 1])) continue;
    const wrong = pre.find((p) => p !== w[i + 1].slice(0, 2))!;
    const bad = [...w]; bad[i + 1] = wrong + bad[i + 1].slice(2);
    if (checkGrammar(l).pass && checkGrammar(bad.join(' ')).pass) missed.push(`${l}  ->  ${bad.join(' ')}`);
    tried++; break;
  }
}
console.log(`person misses: ${missed.length} of ${tried}\n` + missed.slice(0, 5).join('\n'));
