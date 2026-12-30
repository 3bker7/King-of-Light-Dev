import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3300', Number(GAME_VERSION.replace('V3.',''))>=3300, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33300-owner-map-identity-calm-test.ts'"));
const w=readFileSync('src/world3d/wilderness.ts','utf8');
ok('no pink purple random flowers', !w.includes('0xd9a7b8') && !w.includes('0xc9a3d9'));
ok('flowers warm desert tones', w.includes('0xe3c878') && w.includes('0xd8b878'));
ok('scatter calmer', w.includes('if (roll > 0.42) continue;')); // healed to V3.3308 deeper calm law
ok('biome identity kept', w.includes('w.plain >= w.plateau') && w.includes('w.plateau >= w.desert'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
