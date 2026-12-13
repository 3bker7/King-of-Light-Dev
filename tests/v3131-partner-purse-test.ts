// V3.131 partner purse + private payroll conservation evidence.
// DeepSeek asked for monthlyProcessor full evidence of no double/loss:
// the private leg is owner -wage (whole purse), worker +(wage-withheld
// +bonus), treasury +remitted-bonus (monthlyProcessor transferGold on
// a slice whose citizenWealth is then recomputed from citizens, never
// double-subtracted). These tests pin the citizen-side identity.
import { pickPartnerSyndicate, pickRichPartner, purseGold } from '../src/game/investmentFinance';
import { runPrivatePayroll } from '../src/game/privateJobs';
import type { Citizen, PrivateAd } from '../src/game/types';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const cit=(id:number,wealth:number,wageSilver=0,extra:object={}):Citizen=>({id,name:`c${id}`,wealth,wageSilver,wealthClass:'middle',attrs:{},...extra} as unknown as Citizen);
const ad=(ownerId:number,filledBy:number,wage:number):PrivateAd=>({id:'pad-9-0-1',ownerId,cubeId:9,themeId:'shop',wage,filledBy} as PrivateAd);
// Silver purse is partner liquidity (sales settle in silver).
check('purseGold gold+silver',purseGold(cit(2,10,2500))===35);
{
  const citizens=[cit(1,10),cit(2,10,9000)]; // 100 gold purse, 10 gold only
  const p=pickRichPartner({citizens,founderId:1,amountGold:74,reserveGold:20});
  check('silver-rich partner eligible',p?.id===2,JSON.stringify(p));
}
{
  const citizens=[cit(1,10),cit(2,5,4000),cit(3,5,4000),cit(4,5,4000)];
  const syn=pickPartnerSyndicate({citizens,founderId:1,amountGold:74,reserveGold:20});
  check('syndicate pools silver surplus',!!syn&&syn.reduce((a,x)=>a+x.amountGold,0)===74,JSON.stringify(syn));
  check('nobody below reserve in purse terms',!!syn&&syn.every(x=>purseGold(citizens[x.citizenId-1])-x.amountGold>=20));
}
// Payroll identity under take policy: citizen delta = -withheld,
// so treasury +withheld (monthlyProcessor) conserves exactly.
{
  const owner=cit(2,100),worker=cit(7,0,0,{jobCubeId:9,employerId:2,jobThemeId:'shop'});
  const res=runPrivatePayroll({citizens:[owner,worker],privateAds:[ad(2,7,20)],totalMonths:12,taxPolicy:{mode:'take',percent:25}});
  const delta=res.citizens.reduce((a,c)=>a+c.wealth*100+(c.wageSilver??0),0)-10000;
  check('take: worker credit wage-withheld',res.citizens[1].wealth===15&&res.taxWithheld===5,JSON.stringify(res.citizens));
  check('take: citizen delta = -withheld (treasury leg conserves)',delta===-500,`delta ${delta}`);
}
// Grant policy: citizen delta = +bonus, treasury -bonus conserves.
{
  const owner=cit(2,100),worker=cit(7,0,0,{jobCubeId:9,employerId:2,jobThemeId:'shop'});
  const res=runPrivatePayroll({citizens:[owner,worker],privateAds:[ad(2,7,20)],totalMonths:12,taxPolicy:{mode:'grant',percent:20},availableGrantGold:50});
  const delta=res.citizens.reduce((a,c)=>a+c.wealth*100+(c.wageSilver??0),0)-10000;
  check('grant: bonus paid once',res.grantsPaid===4&&res.citizens[1].wealth===24,JSON.stringify(res.citizens));
  check('grant: citizen delta = +bonus (treasury leg conserves)',delta===400,`delta ${delta}`);
}
console.log(`v3131 ${pass}/${pass+fail}`);if(fail)process.exit(1);
