// V3.116 insolvency purse + path calibration.
// Measured seed11 no-tax: mills vanished m15/m17 despite positive
// margin (wheat2 -> flour15.5); insolvency cash judged owner gold
// alone, ignoring silver sales purse (root repeated V3.111/V3.115).
// Paths: trade 44% flat m1-m18, craft 15->24 — convergence.
// ChatGPT inspected: dominance/convergence falsification, numbers
// assumptions not canon; similarity <15% + natural variable stand.
import { computeBusinessMetrics, evaluateBusinessSolvency } from '../src/game/insolvency';
import { sanitizeCubesOnHydrate } from '../src/game/production';
import {
  createKingdomPathState, evolveKingdomPathMonth, economicPathShares,
} from '../src/game/pathMemory';

let pass=0,fail=0;
const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};

const cube:any={id:1,themeId:'mill',secondThemeId:null,privateOwnerId:7,owner:'player'};
const ads:any=[{cubeId:1,filledBy:9,wage:14,unpaidWage:20}];
const chains:any={stores:{}};
const silverOwner:any={id:7,wealth:0,wageSilver:3000}; // 30 gold in silver
const m=computeBusinessMetrics({cube,owner:silverOwner,ads,chains,prices:undefined,day:5});
check('cash counts silver purse (0g+3000s=30)', m.cash===30, String(m.cash));
check('equity positive with silver (30-20 unpaid)', m.equity===10, String(m.equity));
let rec:any=undefined, trans:any=null;
for(let d=1;d<=3;d++){const e=evaluateBusinessSolvency(rec,m,d);rec=e.record;trans=e.transition;}
check('silver owner not insolvent after 3 days', trans!=='insolvent'&&rec.state!=='insolvent', JSON.stringify(rec));
const broke:any={id:7,wealth:0,wageSilver:0};
const m2=computeBusinessMetrics({cube,owner:broke,ads,chains,prices:undefined,day:5});
rec=undefined;
for(let d=1;d<=3;d++){const e=evaluateBusinessSolvency(rec,m2,d);rec=e.record;trans=e.transition;}
check('truly broke owner still insolvent (no rescue mint)', trans==='insolvent', JSON.stringify(rec));

// Path calibration: typical stocks level, pushed paths dominate,
// patterns diverge (not all trade).
const base:any={grantsPaidGold:0,taxWithheldGold:0,exportUnits:0,importUnits:0,
  privateBusinesses:4,privateEmployees:8,landApprovals:1,landRejections:0,
  monopolyShare:0.2,marketHHI:0.3,specialization:{wheat:0.25,flour:0.2},
  welfareBuildings:1,coerciveBuildings:0,arrearsGold:0,satisfaction:60,borderOpen:true};
function run(ev:any){let s=createKingdomPathState();
  for(let mo=1;mo<=18;mo++)s=evolveKingdomPathMonth(s,ev,mo);
  return economicPathShares(s);}
const dom=(sh:any)=>Object.entries(sh).sort((a:any,b:any)=>b[1]-a[1])[0][0];
const welfare=run({...base,taxMode:'grant',taxPercent:20,grantsPaidGold:80,welfareBuildings:3});
const craft=run({...base,taxMode:'take',taxPercent:15,exportUnits:500,
  specialization:{cloth:0.7},privateBusinesses:8,privateEmployees:20});
const trade=run({...base,taxMode:'none',taxPercent:0,exportUnits:3000,importUnits:3000,privateBusinesses:8});
const notax=run({...base,taxMode:'none',taxPercent:0});
check('welfare pattern -> sustenance dominant', dom(welfare)==='sustenance', JSON.stringify(welfare));
check('craft-export pattern -> craft dominant', dom(craft)==='craft', JSON.stringify(craft));
check('trade-open pattern -> trade dominant', dom(trade)==='trade', JSON.stringify(trade));
check('no convergence: 3 patterns 3 dominants',
  new Set([dom(welfare),dom(craft),dom(trade)]).size===3);
check('no-tax shares balanced (each 20-45%)',
  Object.values(notax).every((v:any)=>v>0.2&&v<0.45), JSON.stringify(notax));
const gen=economicPathShares(createKingdomPathState());
check('genesis craft not buried (>15%)', gen.craft>0.15, JSON.stringify(gen));
// Frontier bridge: empty reverted plot bridges private mill.
{
  const cubes:any[]=[];
  for(let i=0;i<144;i++)cubes.push({id:i,row:Math.floor(i/12),col:i%12,owner:'neutral',themeId:null,secondThemeId:null,privateOwnerId:null});
  const set=(r:number,c:number,t:any,priv:any=null)=>{const x=cubes[r*12+c];x.owner='player';x.themeId=t;x.privateOwnerId=priv;};
  set(4,8,'mill',16);set(5,8,null,null);set(6,7,'wheat_farm',4);set(7,7,'bakery',28);
  set(7,8,'shop',7);set(8,9,'house');set(9,9,'well');set(10,10,'palace');set(9,10,'diamond_shop');
  set(2,2,'grand_market',null); // forged diagonal-ish crown building, scattered
  set(0,0,'mill',99); // forged scattered private
  const out=sanitizeCubesOnHydrate(cubes,Date.now());
  const at=(r:number,c:number)=>out[r*12+c];
  check('mill behind empty bridge plot survives hydrate', at(4,8).owner==='player'&&at(4,8).themeId==='mill');
  check('empty bridge plot kept', at(5,8).owner==='player');
  check('forged scattered crown building stripped', at(2,2).owner==='neutral'&&at(2,2).themeId===null);
  check('forged scattered private stripped', at(0,0).owner==='neutral'&&at(0,0).themeId===null);
}
console.log(`v3116: ${pass}/${pass+fail}`);
if(fail)process.exit(1);
