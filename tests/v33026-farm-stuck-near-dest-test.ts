import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3026', Number(GAME_VERSION.replace('V3.',''))>=3026, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33026-farm-stuck-near-dest-test.ts'"));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
// A worker held by the step law within 1.2u of his destination
// (but outside the 0.6 arrival radius) could never reroute:
// the stuck check required destDist > 1.2, so he stood as a
// statue en route forever. Reroute must arm just past arrival.
ok('stuck reroute arms past arrival radius', src.includes('if (net < 0.35 && destDist > 0.65 && a.rerouteCooldown <= 0'));
ok('old 1.2 dead zone gone', !src.includes('destDist > 1.2'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
