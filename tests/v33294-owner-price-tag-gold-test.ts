import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3294', Number(GAME_VERSION.replace('V3.',''))>=3294, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33294-owner-price-tag-gold-test.ts'"));
const tex=readFileSync('src/world3d/textures.ts','utf8');
const fn=tex.slice(tex.indexOf('createPriceTagTexture'),tex.indexOf('Chain Step 2'));
ok('no white parchment strip', !fn.includes('rgba(251, 243, 223'));
ok('no land word with number', !fn.includes('أرض ${price}'));
ok('gold coin drawn', fn.includes("arc(64, 40, 27")); // healed to V3.3360 clearer coin
ok('price big clear font', fn.includes("800 48px Cairo")); // healed to V3.3360 clearer price
ok('price outlined readable on land', fn.includes('strokeText(String(price)'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
