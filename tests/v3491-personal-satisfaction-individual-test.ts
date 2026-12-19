import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenSatisfactionView } from '../src/game/needs';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}};
const s:any=createFreshGameState();
s.needs={food:94,water:94,housing:94,entertainment:94};
s.cubes=s.cubes.map((c:any)=>c.id===2?{...c,themeId:'hotel',owner:'player',degraded:false}:c);
const houseId=s.cubes.find((c:any)=>c.themeId==='house').id;
const housed={...s.citizens[0],homeCubeId:houseId,hotelCubeId:null,opinionOfKing:0};
const roofless={...s.citizens[0],id:9001,homeCubeId:null,hotelCubeId:null,opinionOfKing:0};
const hotel={...s.citizens[0],id:9002,homeCubeId:null,hotelCubeId:2,opinionOfKing:0};
const vh=citizenSatisfactionView(housed,s,0),vr=citizenSatisfactionView(roofless,s,0),vt=citizenSatisfactionView(hotel,s,0);
ok('own housing differs',vh.housingScore===100&&vt.housingScore===50&&vr.housingScore===0,`${vh.housingScore}/${vt.housingScore}/${vr.housingScore}`);
ok('roofless below housed',vr.personalScore<vh.personalScore,`${vr.personalScore} vs ${vh.personalScore}`);
ok('hotel between',vr.personalScore<vt.personalScore&&vt.personalScore<vh.personalScore,`${vr.personalScore}/${vt.personalScore}/${vh.personalScore}`);
const happy=citizenSatisfactionView({...housed,opinionOfKing:100},s,100);
const sad=citizenSatisfactionView({...housed,opinionOfKing:-100},s,-100);
ok('mood opinion move score',happy.personalScore>sad.personalScore,`${happy.personalScore} vs ${sad.personalScore}`);
ok('feeling delta declared',happy.feelingDelta===20&&sad.feelingDelta===-20,`${happy.feelingDelta}/${sad.feelingDelta}`);
// child not identical by construction: roofless child vs housed adult
const child={...roofless,id:9003,birthMonth:s.totalMonths};
ok('child own state',citizenSatisfactionView(child,s,0).personalScore!==vh.personalScore);
// one-minute simulation: month runs, scores stay bounded, kingdom unchanged by view
const before=s.satisfaction;let sim:any=s;
const T=Date.now();for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
for(const c of sim.citizens){const v=citizenSatisfactionView(c,sim,0);ok('bounded',v.personalScore>=1&&v.personalScore<=100)}
ok('view pure',s.satisfaction===before);
console.log(fails?`${fails} FAIL`:'v3491 ok');process.exit(fails?1:0);
