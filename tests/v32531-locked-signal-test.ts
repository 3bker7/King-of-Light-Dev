import {readFileSync} from 'node:fs';import {GAME_VERSION} from '../src/game/updateGuard';
import {createFreshGameState,gameReducer} from '../src/game/gameState';
import {computeBusinessSignals} from '../src/game/businessSignals';import {THEMES} from '../src/game/constants';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
ok('version at least V3.2531',
  Number(GAME_VERSION.replace('V3.', '')) >= 2531, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32531-locked-signal-test.ts'"));
const st:any=createFreshGameState(1700000000000,4242);
const sig=(lvl:number)=>computeBusinessSignals({cubes:st.cubes,chains:st.chains,warehouse:{coal:10},citizens:st.citizens,totalMonths:st.totalMonths,lastMonthStats:{...st.lastMonthStats,humanNeedUnmet:{coal:5}},staffedSlots:new Set(),kingdomLevel:lvl} as any);
ok('L1 no locked signal',sig(1).every(s=>(THEMES[s.themeId]?.unlockLevel??1)<=1),JSON.stringify(sig(1).map(s=>s.themeId)));
let sim:any=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
