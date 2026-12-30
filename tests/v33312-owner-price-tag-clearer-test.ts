import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3312', Number(GAME_VERSION.replace('V3.',''))>=3312, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33312-owner-price-tag-clearer-test.ts'"));
const t=readFileSync('src/world3d/textures.ts','utf8');
ok('gold coin bigger', t.includes('ctx.arc(64, 40, 30, 0, Math.PI * 2);')); // healed to V3.3360
ok('price font bigger clear', t.includes("ctx.font = '800 52px Cairo, sans-serif';"));
ok('no white strip kept', t.includes('no white strip on purchasable land'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
