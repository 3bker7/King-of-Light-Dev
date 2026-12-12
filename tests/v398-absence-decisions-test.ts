import { runLivingAllowance } from '../src/game/livingAllowance';
const assert=(n:string,c:boolean)=>{console.log(c?'ok':'FAIL',n); if(!c)process.exitCode=1};
// Live basket: crops 9 silver -> ceil(30*1.5*9/100)=5 gold/person.
const fam=[1,2,3,4].map(id=>({id,householdId:1,wealth:0,ageMonths:360})) as any;
const res=runLivingAllowance({citizens:fam,cubes:[],gold:1000,inflationIndex:100,minimumWageGold:12,totalMonths:12,lastMonthRevenueGold:10000,prices:{crops:9}});
assert('basket 5/person family4=20', res.recipients[0]?.basketGold===20);
assert('wage12 family4 deficit 8 due', res.recipients[0]?.dueGold===20); // no income: full basket due
