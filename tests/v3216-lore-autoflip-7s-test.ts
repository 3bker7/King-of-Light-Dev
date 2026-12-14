import { LORE_AUTO_FLIP_MS } from '../src/game/loreChapter1';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean)=>{c?pass++:fail++; console.log(c?'PASS':'FAIL',n)};
ok('auto-flip exactly 7s', LORE_AUTO_FLIP_MS===7000);
const slides=readFileSync('src/components/LoreSlides.tsx','utf8');
ok('slides use shared 7s constant', slides.includes('LORE_AUTO_FLIP_MS') && slides.includes('auto-flip every 7 seconds'));
console.log(`v3216 ${pass}/${pass+fail}`); if(fail) process.exit(1);
