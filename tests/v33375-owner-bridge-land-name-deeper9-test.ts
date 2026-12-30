import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3375', Number(GAME_VERSION.replace('V3.',''))>=3375, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33375-owner-bridge-land-name-deeper9-test.ts'"));
const ins=readFileSync('src/components/Inspector.tsx','utf8');
ok('bridge title land name', ins.includes('كوبري — {landDisplayNameAr(selectedCube)}'));
ok('no row col land label', !ins.includes('صف {selectedCube.row + 1}'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
