import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as P from '../src/world3d/peopleAgents';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3034', Number(GAME_VERSION.replace('V3.',''))>=3034, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33034-camp-dwell-test.ts'"));
const f=(P as any).campDwellSeconds;
ok('camp dwell helper exists', typeof f==='function');
if(typeof f==='function'){
 ok('dwell bounded 5..14', f(0)>=5 && f(1)<=14 && f(0.5)>=5 && f(0.5)<=14, `${f(0)} ${f(0.5)} ${f(1)}`);
 ok('dwell forged input bounded', f(NaN)>=5 && f(NaN)<=14 && f(99)<=14 && f(-9)>=5);
 ok('dwell varies', f(0)<f(1));
}
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('no 30s camp dwell', !src.includes('8 + deterministicUnit(citId * 13 + 1) * 22'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
