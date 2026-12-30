import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3385', Number(GAME_VERSION.replace('V3.',''))>=3385, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33385-owner-map-calm-deeper10-test.ts'"));
const w=readFileSync('src/world3d/wilderness.ts','utf8');
ok('beauty scatter calmer 0.08', w.includes('if (roll > 0.06) continue;')); // healed V3.3393
ok('rocks sparser identity', w.includes('roll < 0.04 && this.rockPlacements.length < 9'));
ok('bushes sparser identity', w.includes('roll >= 0.04 && roll < 0.09 && this.bushPlacements.length < 7'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
