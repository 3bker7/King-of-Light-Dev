import { readFileSync } from 'node:fs';
import { speak } from './src/ai/noor-brain/Generator';
import { verify } from './src/ai/noor-brain/Gate';
const rd = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const lm = rd('./src/ai/noor-brain/data/egy-lm.json'); const topics = rd('./src/ai/noor-brain/data/topic-lexicon.json');
const calm = { urgency: 0.3, fear: 0.1, closeness: 0.3, rank: 0.3, need: 0.3 };
for (const st of [{name:'calm',s:calm},{name:'close',s:{...calm,closeness:0.95}}]) {
  const fails: Record<string,number> = {}; let n=0, ok=0;
  for (let k=0;k<30;k++){ const u = speak(lm,{act:'refuse',topic:'tax',stance:-1} as any, st.s as any, 1*131+k, new Set(), topics.tax); if(!u) continue; n++;
    const v = verify(lm,u,st.s as any,topics); if(v.pass) ok++; else for(const f of v.failed) fails[f]=(fails[f]??0)+1;
    if(k<6) console.log(' ', st.name, '|', u.text, '|', v.pass?'PASS':v.failed.join('+'), JSON.stringify(v.notes).slice(0,120)); }
  console.log(st.name, `${ok}/${n} pass`, JSON.stringify(fails));
}
