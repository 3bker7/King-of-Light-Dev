// V3.162 cert speed, exact-preserving: citizen money transfers
// slice+replace matching indexes instead of callback-mapping every
// citizen; filled-crew wage float is built once per chain tick.
// Rejected by measurement this cycle (seed11 no-tax): hunger signal
// naming palm before wheat -> poverty 13.33->35.29%, employment
// 86.67->76.47%; orchard+palm -> wallet poverty 20%, similarity
// unchanged 27.27%; orchard then wheat -> poverty 23.53%,
// employment 82.35%. All reverted; similarity 27.27% >15% FAIL.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { transferGold, transferSilverExact } from '../src/game/goldLedger';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s:any=createFreshGameState(1767225600000,11,createSeededRng(11));
s.citizens=s.citizens.map((c:any,i:number)=>({...c,wealth:i===0?50:10,wageSilver:0}));
s.citizenWealth=s.citizens.reduce((a:number,c:any)=>a+c.wealth,0);s.gold=1000;
const before=s.citizens;
const tx=transferSilverExact(s,{from:'citizens',to:'treasury',amountSilver:150,citizenId:before[0].id,kind:'trade',labelAr:'probe',exact:true});
check('silver transfer exact',tx.ok&&tx.movedSilver===150&&tx.state.citizens[0].wealth*100+(tx.state.citizens[0].wageSilver??0)===4850);
check('untouched citizens keep identity',tx.state.citizens.slice(1).every((c:any,i:number)=>c===before[i+1]));
check('input citizens never written',before[0].wealth===50&&tx.state.citizens!==before);
const dupState:any={...s,citizens:[before[0],{...before[0]},before[1]],citizenWealth:110};
const dup=transferSilverExact(dupState,{from:'treasury',to:'citizens',amountSilver:100,citizenId:before[0].id,kind:'trade',labelAr:'probe',exact:true});
check('forged duplicate ids keep old map semantics',dup.ok&&dup.state.citizens[0].wealth===51&&dup.state.citizens[1].wealth===51&&dup.state.citizens[2]===before[1]);
const gold=transferGold(s,{from:'treasury',to:'citizens',amount:5,citizenId:before[1].id,kind:'grant',labelAr:'probe',exact:true});
check('gold single transfer exact + identity',gold.ok&&gold.state.citizens[1].wealth===15&&gold.state.citizens[0]===before[0]&&before[1].wealth===10);
const shares=transferGold(s,{from:'citizens',to:'treasury',amount:8,citizenShares:[{citizenId:before[0].id,amount:5},{citizenId:before[1].id,amount:3}],kind:'trade',labelAr:'probe',exact:true});
check('gold shares exact + identity',shares.ok&&shares.state.citizens[0].wealth===45&&shares.state.citizens[1].wealth===7&&shares.state.citizens[2]===before[2]);
console.log(`v3162 ${pass}/${pass+fail}`);if(fail)process.exit(1);
