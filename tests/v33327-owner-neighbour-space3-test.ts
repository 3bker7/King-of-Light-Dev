import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3327', Number(GAME_VERSION.replace('V3.',''))>=3327, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33327-owner-neighbour-space3-test.ts'"));
import { createNeighbourWalkers, stepNeighbourWalkers } from '../src/world3d/neighbourPeopleWalk';
const doors=[{x:0,z:0},{x:30,z:0},{x:0,z:30},{x:30,z:30}];
const ws=createNeighbourWalkers('uid1',42,8,doors as any);
for(let i=0;i<600;i++) stepNeighbourWalkers(ws as any,0.25,doors as any);
let minD=1e9; for(let i=0;i<ws.length;i++)for(let j=i+1;j<ws.length;j++)minD=Math.min(minD,Math.hypot(ws[i].x-ws[j].x,ws[i].z-ws[j].z));
ok('neighbours wider personal space', minD>=0.80, String(minD));
const src=readFileSync('src/world3d/neighbourPeopleWalk.ts','utf8');
ok('personal space 1.15u', src.includes('if (d >= 1.15) continue;')); // healed to V3.3335 wider space law
ok('push bounded smooth no pop', src.includes('Math.min(0.028, (1.15 - d) / 2)'));
ok('exact doorstep kept', src.includes('owner 12:16: exact doorstep'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
