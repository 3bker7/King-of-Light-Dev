import { readFileSync } from 'node:fs';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const m = rd('./src/ai/noor-brain/data/thought.json');
const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const tw: string[] = topics.tax ?? [];
console.log('tax words', tw.length, JSON.stringify(tw.slice(0, 12)));
for (const rn of ['colloquial', 'plain', 'formal']) {
  const r = m.registers[rn]; if (!r) continue;
  const next = r.next ?? {};
  const preds: Record<string, string[]> = {};
  for (const t of tw) {
    preds[t] = [];
    for (const w in next) if (next[w][t]) preds[t].push(w + ':' + next[w][t]);
  }
  const reach = tw.filter((t) => preds[t].length).length;
  console.log(rn, 'next entries', Object.keys(next).length, '| topic words reachable:', reach, 'of', tw.length, '| in pool:', tw.filter((t) => r.pool?.[t]).length);
  for (const t of tw.slice(0, 6)) console.log('   ', t, '<-', preds[t].slice(0, 6).join(', '));
}
