// V3.125: R-034 difference vs freedom/justice/measurement/imitation.
import { judgeDifferenceStrategy } from '../src/game/kingdomIdentity';
let pass=0,fail=0; const check=(n:string,ok:boolean)=>{ok?pass++:fail++;console.log(ok?'ok -':'FAIL -',n)};
const base={similarity:[{family:'buildings',readingsPct:[10,14.9]},{family:'jobs',readingsPct:[12]}],
 justice:{arrearsGold:0,seatCaptureShare:0.3,informationCaptureShare:0.2,classImpoverished:false},
 pathCells:[{path:'sustenance' as const,adultEmploymentPct:95,adultIncomePoorPct:20,arrearsGold:0},{path:'craft' as const,adultEmploymentPct:85,adultIncomePoorPct:5,arrearsGold:0}],
 dependence:{topOwnerShare:0.4,removalLoss:0.4,distinctOwners:3,singlePointOfFailure:false},
 forcedDifference:false,playerPunishedForConvergence:false};
check('all lenses pass',judgeDifferenceStrategy(base).pass);
check('forced fails freedom',!judgeDifferenceStrategy({...base,forcedDifference:true}).lenses.freedom);
check('punish fails freedom',!judgeDifferenceStrategy({...base,playerPunishedForConvergence:true}).pass);
check('arrears fails justice despite similarity pass',!judgeDifferenceStrategy({...base,justice:{...base.justice,arrearsGold:1}}).lenses.justice);
check('15.000 fails measurement',!judgeDifferenceStrategy({...base,similarity:[{family:'x',readingsPct:[15]}]}).lenses.measurement);
check('no data fails closed',!judgeDifferenceStrategy({...base,similarity:[]}).pass);
check('single point fails imitation',!judgeDifferenceStrategy({...base,dependence:{topOwnerShare:1,removalLoss:1,distinctOwners:1,singlePointOfFailure:true}}).lenses.imitation);
check('dominant path fails imitation',!judgeDifferenceStrategy({...base,pathCells:[{path:'sustenance' as const,adultEmploymentPct:95,adultIncomePoorPct:5,arrearsGold:0},{path:'craft' as const,adultEmploymentPct:85,adultIncomePoorPct:20,arrearsGold:0}]}).lenses.imitation);
console.log(`v3125 ${pass}/${pass+fail}`); if(fail)process.exit(1);
