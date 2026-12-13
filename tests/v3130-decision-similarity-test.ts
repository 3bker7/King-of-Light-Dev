// V3.130 DeepSeek objections: decision composition (private only)
// beside old families; private evidence complete; real seat capture.
import { privateEvidence, compositionSimilarity, judgeJusticeStop } from '../src/game/kingdomIdentity';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const cube=(id:number,owner:number|null,themeId:string|null,secondThemeId:string|null=null)=>({id,owner:'player',privateOwnerId:owner,themeId,secondThemeId});
const ev=privateEvidence([cube(1,null,'house'),cube(2,null,'mosque'),cube(3,7,'shop'),cube(4,7,'mill'),cube(5,9,'bakery')]);
check('founding constants excluded',ev.privateSlots===3&&!('house' in ev.privateThemes));
check('distinct owners real',ev.distinctOwners===2);
check('top owner share 2/3',Math.abs(ev.topOwnerShare-2/3)<1e-9);
check('empty private = unpublished null',compositionSimilarity({},{shop:1})===null);
check('disjoint private mixes sim 0',compositionSimilarity({shop:2},{mill:3})===0);
check('identical private mixes sim 1',compositionSimilarity({shop:1,mill:1},{shop:2,mill:2})===1);
check('seat capture >0.5 stops justice',judgeJusticeStop({arrearsGold:0,seatCaptureShare:ev.topOwnerShare,informationCaptureShare:0,classImpoverished:false}).stop);
check('no capture no stop',!judgeJusticeStop({arrearsGold:0,seatCaptureShare:0.4,informationCaptureShare:0,classImpoverished:false}).stop);
console.log(`v3130 ${pass}/${pass+fail}`);if(fail)process.exit(1);
