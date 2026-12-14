// V3.205 Ahmed: citizens paid daily; monthly only as month-start advance.
import { runPrivatePayroll } from '../src/game/privateJobs';
let pass=0,fail=0; const check=(n:string,ok:boolean)=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n}`);};
const cit=(id:number,wealth:number,extra:any={})=>({id,name:'x',wealth,wageSilver:0,ageMonths:360,attrs:{},parentIds:null,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,jobSinceMonth:null,cvFiled:false,cvFiledMonth:null,...extra} as any);
const owner=()=>cit(1,100);
const worker=()=>cit(2,0,{jobCubeId:7,jobSlot:0,jobThemeId:'shop',employerId:1,jobSinceMonth:0});
const ad=()=>({id:'a',ownerId:1,cubeId:7,themeId:'shop',wage:14,filledBy:2} as any);
// 30 daily installments sum exactly to monthly wage, owner->worker exact.
let citizens=[owner(),worker()], ads=[ad()], paid=0;
for(let d=1;d<=30;d++){const r=runPrivatePayroll({citizens,privateAds:ads,totalMonths:1,cadence:'daily',dayOfMonth:d});citizens=r.citizens;ads=r.privateAds;paid+=r.privateWagesPaid;}
check('30 daily private installments = 14 gold exactly',Math.round(paid*100)===1400&&citizens[0].wealth===86&&citizens[1].wealth===14&&(citizens[1].wageSilver??0)===0);
// Monthly advance pays full wage at month start in one settlement.
const m=runPrivatePayroll({citizens:[owner(),worker()],privateAds:[ad()],totalMonths:1,cadence:'monthlyAdvance'});
check('monthly advance = full 14 gold at start',m.privateWagesPaid===14&&m.citizens[1].wealth===14);
// Daily insolvency records exact silver debt and releases, no mint.
const poor=runPrivatePayroll({citizens:[cit(1,0),worker()],privateAds:[ad()],totalMonths:1,cadence:'daily',dayOfMonth:1});
check('unpaid daily wage recorded in silver, worker kept (no beginning harm)',poor.releasedWorkers===0&&(poor.privateAds[0].unpaidWageSilver??0)===46&&poor.citizens[1].wealth===0);
// Later daily payroll settles recorded silver debt before current wage reserve.
const settle=runPrivatePayroll({citizens:[cit(1,1),cit(2,0)],privateAds:[{...ad(),filledBy:null,unpaidWage:0,unpaidWageSilver:46,unpaidWorkerId:2}],totalMonths:1,cadence:'daily',dayOfMonth:2});
check('recorded daily debt settled exact silver',settle.privateWagesPaid===0.46&&(settle.citizens[1].wageSilver??0)===46&&(settle.privateAds[0].unpaidWageSilver??0)===0);
console.log(`${pass} pass, ${fail} fail`); if(fail)process.exit(1);
