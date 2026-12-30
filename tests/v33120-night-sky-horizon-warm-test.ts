import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};

ok('version at least V3.3120', Number(GAME_VERSION.replace('V3.',''))>=3120, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33120-night-sky-horizon-warm-test.ts'"));
const src=readFileSync('src/world3d/skyCycle.ts','utf8');
ok('night sky horizon warm-dark', src.includes('const NIGHT_SKY_HEX = 0x48423a;'));
ok('noon sky unchanged', src.includes('const NOON_SKY_HEX = 0xdbe6dc;'));
ok('night fog warm desert kept', src.includes('const NIGHT_FOG_HEX = 0x605747;'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
