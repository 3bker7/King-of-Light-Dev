import { readFileSync } from 'node:fs';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const A = rd('./src/ai/noor-brain/data/egy-lm.json'), B = rd('/tmp/egy-lm-clean4.json');
console.log('A keys', Object.keys(A).slice(0, 8), 'B keys', Object.keys(B).slice(0, 8));
for (const [a, b] of [['يا','سيدي'],['لا','يا'],['في','خراج'],['مش','هينفع'],['يا','حبيبي']]) console.log(a, b, 'A:', A.bi?.[a]?.[b], 'B:', B.bi?.[a]?.[b]);
console.log('A.bi size', Object.keys(A.bi ?? {}).length, 'B.bi size', Object.keys(B.bi ?? {}).length);
