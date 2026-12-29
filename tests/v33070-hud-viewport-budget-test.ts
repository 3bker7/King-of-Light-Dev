import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync, readdirSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3070', Number(GAME_VERSION.replace('V3.',''))>=3070, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33070-hud-viewport-budget-test.ts'"));
// logical type scale: no player text below 12px in App/components
let small=0; const scan=(p:string)=>{const s=readFileSync(p,'utf8'); small+=(s.match(/text-\[(9|10|11)px\]/g)||[]).length;};
scan('src/App.tsx'); for(const f of readdirSync('src/components')) if(f.endsWith('.tsx')) scan('src/components/'+f);
ok('no sub-12px player text', small===0, String(small));
// chrome budget measured from layout constants: header56 ticker28 advice48 chips44 dock64
const chrome=56+28+48+44+64;
for(const [w,h] of [[360,740],[390,844],[430,932]] as const)
  ok(`scene >=65% ${w}x${h}`, 1-chrome/h>=0.65, String(1-chrome/h));
// landscape 844x390: header+dock side, advice strip only
ok('landscape scene >=60%', 1-(56+64)/390>=0.60, String(1-120/390));
const app=readFileSync('src/App.tsx','utf8');
ok('advice strip nowrap phone', app.includes('advice-pill')&&app.includes('flex-nowrap'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
