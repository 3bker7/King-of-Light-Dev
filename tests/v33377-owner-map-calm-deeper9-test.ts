import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3377', Number(GAME_VERSION.replace('V3.',''))>=3377, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33377-owner-map-calm-deeper9-test.ts'"));
const w=readFileSync('src/world3d/wilderness.ts','utf8');
ok('beauty scatter calmer 0.09', w.includes('if (roll > 0.09) continue;')); // healed V3.3385
ok('rocks sparser identity', w.includes('roll < 0.05 && this.rockPlacements.length < 10'));
ok('bushes sparser identity', w.includes('roll >= 0.05 && roll < 0.1 && this.bushPlacements.length < 8'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
