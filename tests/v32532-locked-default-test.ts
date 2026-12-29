import {readFileSync} from 'node:fs';import {GAME_VERSION} from '../src/game/updateGuard';
import {createFreshGameState,gameReducer} from '../src/game/gameState';
import {getRequestableBusinessThemes} from '../src/game/businessSignals';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
ok('version at least V3.2532',
  Number(GAME_VERSION.replace('V3.', '')) >= 2532, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32532-locked-default-test.ts'"));
ok('default pool L1 no mine',!getRequestableBusinessThemes().some(t=>String(t).includes('mine')));
ok('no default2',!readFileSync('src/game/businessSignals.ts','utf8').includes('kingdomLevel ?? 2')&&!readFileSync('src/game/privateLand.ts','utf8').includes('kingdomLevel ?? 2'));
let sim:any=createFreshGameState(1700000000000,4242);for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
