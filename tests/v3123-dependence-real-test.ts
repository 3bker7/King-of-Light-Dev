// V3.123: research map slices 1-3 — real dependence audit,
// justice stop, advisor wiring (kingdomPath was never passed).
import { auditDependenceNetwork, buildDependenceEdges, describeDependenceAr, seatCaptureShare } from '../src/game/kingdomIdentity';
import { advisorBriefing } from '../src/game/advisor';
import { createFreshGameState } from '../src/game/gameState';
let pass=0, fail=0;
const check=(n:string,ok:boolean,d='')=>{ if(ok){pass++;console.log('ok -',n);} else {fail++;console.log('FAIL -',n,d);} };
const cube=(id:number,owner:number|null,theme:string|null,second:string|null=null)=>({id,owner:'player',privateOwnerId:owner,themeId:theme,secondThemeId:second});
// three shops one owner = one alternative (R-067)
const shells=auditDependenceNetwork(buildDependenceEdges([cube(1,7,'shop'),cube(2,7,'shop'),cube(3,7,'grand_market')]));
check('shells one owner distinct=1', shells.distinctOwners===1);
check('shells single point', shells.singlePointOfFailure && shells.topOwnerShare===1);
// crown shop excluded, diverse owners not single point
const diverse=auditDependenceNetwork(buildDependenceEdges([cube(1,null,'shop'),cube(2,7,'shop'),cube(3,8,'shop'),cube(4,9,'clothing_shop')]));
check('crown excluded, 3 owners', diverse.distinctOwners===3 && !diverse.singlePointOfFailure, JSON.stringify(diverse));
// open contract weighted by undelivered, settled ignored
const withContract=buildDependenceEdges([cube(1,7,'shop')],[
 {counterpartyCitizenId:8,quantity:100,deliveredQuantity:25,status:'promised'},
 {counterpartyCitizenId:9,quantity:50,deliveredQuantity:50,status:'settled'}]);
check('contract edge open qty only', withContract.length===2 && withContract[1].share===75);
// seat capture real slots
check('seat capture 3/4', seatCaptureShare([cube(1,7,'shop'),cube(2,7,'mill'),cube(3,7,'bakery'),cube(4,8,'shop')])===0.75);
check('seat capture none=0', seatCaptureShare([cube(1,null,'shop')])===0);
check('describe unpublished honest', describeDependenceAr(auditDependenceNetwork([])).includes('غير منشور'));
check('describe single point named', describeDependenceAr(shells).includes('نقطة ارتكاز واحدة'));
// advisor wiring: fresh state briefing includes dependence line,
// and kingdomPath now reaches briefing (identity after month>0)
const state=createFreshGameState(11 as never);
const brief=advisorBriefing(state as never);
check('advisor dependence line present', brief.lines.some(l=>l.textAr.includes('الاعتماد على غيرك')), brief.lines.map(l=>l.textAr).join(' | ').slice(0,300));
console.log(`v3123 ${pass}/${pass+fail}`);
if(fail) process.exit(1);
