// V3.2529 Instinct live: satisfaction/water 100 showed red
// «مفيش ماء واصل، فالرضا محبوس». Cap reason must bind only when a
// basic need truly caps below 100; dry basics still name the reason.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { personalSatisfactionScore } from '../src/game/needs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
const read=(p:string)=>readFileSync(p,'utf8');
ok('version at least V3.2529',
  Number(GAME_VERSION.replace('V3.', '')) >= 2529, GAME_VERSION);
ok('guard listed',read('scripts/run-tests.mjs').includes("'tests/v32529-cap-reason-truth-test.ts'"));
const full=personalSatisfactionScore({foodScore:100,waterScore:100,housingScore:100,entertainmentScore:100,mood:100,opinionOfKing:100});
ok('all basics 100 score 100',full.personalScore===100,JSON.stringify(full));
ok('all basics 100 no cap reason',full.capReasonAr===null,String(full.capReasonAr));
const dry=personalSatisfactionScore({foodScore:100,waterScore:0,housingScore:100,entertainmentScore:100,mood:0,opinionOfKing:0});
ok('dry score capped zero',dry.personalScore===0,JSON.stringify(dry));
ok('dry names water cap',dry.capReasonAr==='مفيش ماء واصل، فالرضا محبوس',String(dry.capReasonAr));
const noFun=personalSatisfactionScore({foodScore:100,waterScore:100,housingScore:100,entertainmentScore:0,mood:100,opinionOfKing:100});
ok('entertainment zero no basic cap reason',noFun.capReasonAr===null,String(noFun.capReasonAr));
const hungry=personalSatisfactionScore({foodScore:40,waterScore:100,housingScore:100,entertainmentScore:100,mood:100,opinionOfKing:100});
ok('food cap named',hungry.capReasonAr==='الأكل ناقص، فالرضا محبوس',String(hungry.capReasonAr));
const roofless=personalSatisfactionScore({foodScore:100,waterScore:100,housingScore:40,entertainmentScore:100,mood:100,opinionOfKing:100});
ok('housing cap named',roofless.capReasonAr==='السكن ناقص، فالرضا محبوس',String(roofless.capReasonAr));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`); if(fail)process.exit(1);
