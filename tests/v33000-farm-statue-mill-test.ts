// V3.3000 — farm statue: non-working dwellers in tight farm frontage
// had only 1.6u+ mill radii; every lawful target failed footprint/
// clearance, so they stood frozen (statue 15.8%, moving 48.8%).
// Smaller local radii first; WAITING quiet-wait law untouched.
import { millRadii, millAnchorCap } from '../src/world3d/peopleAgents';
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3000', Number(GAME_VERSION.replace('V3.',''))>=3000, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33000-farm-statue-mill-test.ts'"));
const r=millRadii('ON_BREAK',false);
ok('non-working mill has sub-1.6 local radius', r[0]<1.6, JSON.stringify(r));
ok('local radius still displaces past statue 0.6', r[0]>0.6, JSON.stringify(r));
ok('radii ascending within anchor cap', r.every((v,i)=>i===0||v>r[i-1]) && r[r.length-1]<=millAnchorCap('ON_BREAK',false), JSON.stringify(r));
ok('working radii unchanged', JSON.stringify(millRadii('WORKING',false))==='[0.45,0.7,0.95]');
ok('station radii unchanged', JSON.stringify(millRadii('WORKING',false,'tend'))==='[0.2,0.35,0.45]');
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
