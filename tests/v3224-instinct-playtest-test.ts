import assert from 'node:assert';
import { THEMES } from '../src/game/constants';
import { goldLedgerSummary, populationDashboard } from '../src/game/hudDetails';
import { createOpeningEndowmentLedger } from '../src/game/goldLedger';

let n=0; const ok=(c:boolean,m:string)=>{assert.ok(c,m);n++;};
// Food path open at level 1
ok(THEMES.shop.unlockLevel===1,'shop L1');
ok(THEMES.bakery.unlockLevel===1,'bakery L1');
ok(THEMES.mill.unlockLevel===1,'mill L1');
// Gold summary treasury only
const opening=createOpeningEndowmentLedger({treasuryGold:500,palaceGold:300,bankGold:200,citizenGold:100});
const s=goldLedgerSummary([...opening,
 {id:'x1',day:1,kind:'wages',amount:-17,labelAr:'خزينة المملكة ← المواطنون — أجور'} as any,
 {id:'x2',day:1,kind:'trade',amount:0,labelAr:'المواطنون ← قصر الشعب — نقل (50)'} as any]);
ok(s.inTotal===500,'treasury in only '+s.inTotal);
ok(s.outTotal===17,'treasury out only');
ok(s.recent.every(e=>e.labelAr.includes('خزينة المملكة')),'recent treasury only');
// Population total = registry
const state:any={citizens:[{id:1,birthMonth:0,jobCubeId:1,homeCubeId:1,householdId:1,spouseId:null},{id:2,birthMonth:0,jobCubeId:null,homeCubeId:1,householdId:1,spouseId:null}],population:9,totalMonths:360,eternalRecord:[],cubes:[]};
const d=populationDashboard(state);
ok(d.stats.find(x=>x.id==='total')?.value===2,'population registry truth');
console.log(`v3224 ${n}/${n} PASS`);
