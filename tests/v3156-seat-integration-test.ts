// V3.156 seat integration: crown labor matching at (b) ran BEFORE
// reconcileCitizens, so an arrival wave (wealth 0, CV filed) could
// not take an open crown seat until the next month — zero income
// beside empty seats. A second crown pass now runs after reconcile
// when arrivals/emigration changed hands, same competence law,
// before payroll. Measured seed11 12mo in checkpoint v3156.
import { runLaborMatching } from '../src/game/laborOffice';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1000000);
const cubes=s.cubes.map(c=>({...c}));
const empty=cubes.filter(c=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
empty[0].themeId='farm' as never; empty[1].themeId='well' as never;
// arrival-like adults: wealth 0, CV filed this month, no job
const arrivals=s.citizens.slice(0,4).map((c,i)=>({...c,id:9000+i,wealth:0,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,cvFiled:true,cvFiledMonth:12,ageMonths:360,birthMonth:-348}));
const res=runLaborMatching(arrivals as never,cubes,41,12);
const seated=res.citizens.filter(c=>c.jobCubeId!==null);
check('arrivals seat same pass',seated.length>0,`seated=${seated.length}`);
check('no double seat',new Set(seated.map(c=>c.id)).size===seated.length);
check('crew cap respected',seated.length<=6);
const again=runLaborMatching(res.citizens as never,cubes,41,12);
check('second pass stable',JSON.stringify(again.citizens.map(c=>c.jobCubeId))===JSON.stringify(res.citizens.map(c=>c.jobCubeId)));
console.log(`v3156 ${pass}/${pass+fail}`);if(fail)process.exit(1);
