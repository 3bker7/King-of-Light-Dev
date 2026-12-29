// V3.2528 Instinct conflicts: sleeping card, satisfaction100 no water,
// advisor chip vs production, tutorial step2, locked mine origin.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorProductionOpportunity } from '../src/game/advisor';
import { TUTORIAL_STEPS } from '../src/game/tutorial';
import { computeNeedsAndSatisfaction, hasRealWaterSource } from '../src/game/people';
import { getRequestableBusinessThemes } from '../src/game/businessSignals';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
const read=(p:string)=>readFileSync(p,'utf8');
ok('version at least V3.2528',
  Number(GAME_VERSION.replace('V3.', '')) >= 2528, GAME_VERSION);
ok('guard listed',read('scripts/run-tests.mjs').includes("'tests/v32528-instinct-conflicts-test.ts'"));
// schedule line is plan only, live destination owns present tense
const sch=read('src/game/schedules.ts');
ok('no sleeping claim in schedule line',!sch.includes("return 'نائم")&&!sch.includes('— الآن في عمله'));
ok('plan line names work range',sch.includes('عمله في ${placeName} ${range}'));
const card=read('src/components/CitizenCard.tsx');
ok('police plan only',!card.includes('نائم في القصر'));
// unstaffed well is no water service
const wellCube:any={id:1,owner:'player',themeId:'well',secondThemeId:null,degraded:false};
ok('well is water source (0 crew by design)',hasRealWaterSource([wellCube])===true);
ok('no well no water',hasRealWaterSource([])===false);
const dry=computeNeedsAndSatisfaction([],{water:1000} as any,14,false);
ok('no well satisfaction capped zero',dry.satisfaction===0&&dry.needs.water===0,JSON.stringify(dry));
// advisor: stuck wheat beats one sellable bread
ok('wheat+bread still mill',advisorProductionOpportunity({wheat:30,bread:1},[])?.themeId==='mill');
ok('flour+bread still bakery',advisorProductionOpportunity({flour:10,bread:1},[])?.themeId==='bakery');
const adv=read('src/game/advisor.ts');
ok('opp themes staffed player only',adv.includes('advisorStaffedThemes(state)'));
ok('sellable alone no opp',advisorProductionOpportunity({bread:5},['bakery'])===null);
// tutorial step2 body matches beats, no fixed blue
const s2=TUTORIAL_STEPS.find(s=>s.id==='build-menu')!;
ok('step2 body neutral',!s2.textAr.includes('زرقاء')&&!s2.textAr.includes('اختر مبنى'),s2.textAr);
ok('step2 hint neutral',!(s2.practiceHintAr??'').includes('زرقاء'),s2.practiceHintAr);
// locked mine not requestable at level1, is at level2
ok('coal mine locked L1',!getRequestableBusinessThemes(1).includes('coal_mine' as never));
ok('coal mine open L2',getRequestableBusinessThemes(2).includes('coal_mine' as never));
ok('level plumbed monthly',read('src/game/monthlyProcessor.ts').includes('kingdomLevel: input.level ?? 1'));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`); if(fail)process.exit(1);
