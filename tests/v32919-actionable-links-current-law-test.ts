// V3.2919 — actionable deep links healed to current advisor law:
// level-gated lines stay plain with honest wait text, the defected
// village «راجع رضا» links its focus action, fresh anchor 95.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { briefingLineRemedies } from '../src/game/remedies';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.2919',Number(GAME_VERSION.replace('V3.',''))>=2919,GAME_VERSION);
ok('guard in curated list',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32919-actionable-links-current-law-test.ts'"));
const line:any={severity:'critical',textAr:'قرية انفصلت عنك — راجع رضا ولاية القصر',action:{type:'focus_cube',cubeId:0}};
const rem=briefingLineRemedies(line);
ok('defected village review links focus',rem.some((r:any)=>r.labelAr==='راجع رضا'&&r.action.type==='focus_cube'),JSON.stringify(rem));
const src=readFileSync('tests/actionable-deep-links-test.ts','utf8');
ok('no stale 85 anchor',!/fresh satisfaction === 85/.test(src));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as never);
ok('60 ticks bounded',Number.isFinite(sim.gold)&&sim.citizens.length>0);
console.log(`\n${pass} pass, ${fail} FAIL`);
if(fail)process.exit(1);
