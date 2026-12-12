import { applyWageTaxTransform } from '../src/game/taxPolicy';
import { pickRichPartner } from '../src/game/investmentFinance';
const assert=(n:string,c:boolean)=>{console.log(c?'ok':'FAIL',n); if(!c)process.exitCode=1};
assert('grant full poor', applyWageTaxTransform(100,{mode:'grant',percent:20},Infinity,0).bonus===20);
assert('grant zero rich', applyWageTaxTransform(100,{mode:'grant',percent:20},Infinity,500).bonus===0);
assert('grant taper mid', applyWageTaxTransform(100,{mode:'grant',percent:20},Infinity,280).bonus===10);
const cs=[{id:1,wealth:1000,wealthClass:'rich'},{id:2,wealth:300,wealthClass:'rich'},{id:3,wealth:0}] as any;
assert('partner smallest sufficient', pickRichPartner({citizens:cs,founderId:3,amountGold:100,reserveGold:50})?.id===2);
