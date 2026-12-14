import { LORE_CH1P1, LORE_CH1P2, LORE_CH3, wordCountAr } from '../src/game/loreChapter1';
let pass=0,fail=0; const ok=(c:boolean,n:string)=>{c?pass++:(fail++,console.log('FAIL',n))};
const all=[...LORE_CH1P1,...LORE_CH1P2,...LORE_CH3];
ok(all.length===30,'30 slides');
ok(all.every(s=>wordCountAr(s.text)>=10&&wordCountAr(s.text)<=20),'10-20 words');
const t=all.map(s=>s.text).join(' ');
for(const n of ['فؤاد','سالم','يوسف','نور']) ok(t.includes(n),n);
ok(t.includes('العقم')&&t.includes('إشاعات'),'infertility rumors');
console.log(`v3221 ${pass}/${pass+fail}`); if(fail)process.exit(1);
// Gemini 6.8 conditional redo (part 1): distinct event scene per
// slide, no sword/coercion wording, Fouad named in part 1 itself.
ok(new Set(LORE_CH1P1.map(s=>s.scene)).size===LORE_CH1P1.length,'part1 distinct scenes');
ok(!LORE_CH1P1.map(s=>s.text).join(' ').includes('بالسيف'),'part1 no sword');
ok(LORE_CH1P1.map(s=>s.text).join(' ').includes('فؤاد'),'fouad in part1');
console.log(`v3221-redo ${pass}/${pass+fail}`); if(fail)process.exit(1);
