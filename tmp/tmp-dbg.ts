import { readFileSync } from 'node:fs';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const m = rd('./src/ai/noor-brain/data/thought.json');
const func = new Set([...m.registers.colloquial.func, ...m.registers.formal.func]);
for (const w of ['الشيخ','ذلك','أن']) console.log(w, 'func?', func.has(w), 'codes', [...w].map(c=>c.codePointAt(0)!.toString(16)).join(','));
const key='الشيخ ذلك';
console.log('colloq has key?', !!m.registers.colloquial.skeleton[key], 'formal has key?', !!m.registers.formal.skeleton[key]);
console.log('colloq next an?', m.registers.colloquial.skeleton[key]?.['أن'], 'formal next an?', m.registers.formal.skeleton[key]?.['أن']);
