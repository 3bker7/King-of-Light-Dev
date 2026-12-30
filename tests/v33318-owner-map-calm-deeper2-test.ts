import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3318', Number(GAME_VERSION.replace('V3.',''))>=3318, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33318-owner-map-calm-deeper2-test.ts'"));
const w=readFileSync('src/world3d/wilderness.ts','utf8');
ok('beauty scatter calmer 0.30', w.includes('if (roll > 0.30) continue;')); // healed to V3.3326 deeper calm law
ok('rocks sparser identity', w.includes('roll < 0.17 && this.rockPlacements.length < 34'));
ok('bushes sparser identity', w.includes('roll >= 0.17 && roll < 0.34 && this.bushPlacements.length < 30'));
ok('biome identity kept', w.includes('w.plain >= w.plateau') && w.includes('w.plateau >= w.desert'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
