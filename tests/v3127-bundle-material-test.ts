// V3.127: material institutional bundles. V3.126 bundle was
// swamped by common evidence; shares 24-45%, no-tax craft-led.
import { createKingdomPathState, evolveKingdomPathMonth, economicPathShares, rawPathShares } from '../src/game/pathMemory';
import type { KingdomPathEvidence } from '../src/game/pathMemory';
let pass=0,fail=0; const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${d}`);};
const ev=(taxMode:KingdomPathEvidence['taxMode'],taxPercent:number):KingdomPathEvidence=>({taxMode,taxPercent,grantsPaidGold:taxMode==='grant'?40:0,taxWithheldGold:taxMode==='take'?60:0,exportUnits:900,importUnits:600,privateBusinesses:8,privateEmployees:16,landApprovals:1,landRejections:0,monopolyShare:0,marketHHI:0.5,specialization:{wheat:0.3,cloth:0.2},welfareBuildings:1,coerciveBuildings:0,arrearsGold:0,satisfaction:80,borderOpen:true});
const run=(m:KingdomPathEvidence['taxMode'],p:number)=>{let s=createKingdomPathState();for(let i=1;i<=18;i++)s=evolveKingdomPathMonth(s,ev(m,p),i);return{s,shares:economicPathShares(s),raw:rawPathShares(s)};};
const g=run('grant',20),n=run('none',0),t=run('take',15),x=run('take',40);
console.log('grant',g.shares,'none',n.shares,'take',t.shares,'extractive',x.shares);
check('grant sustenance dominant',g.shares.sustenance>g.shares.craft&&g.shares.sustenance>g.shares.trade);
check('no-tax trade dominant',n.shares.trade>n.shares.craft&&n.shares.trade>n.shares.sustenance);
check('moderate tax craft dominant',t.shares.craft>t.shares.trade&&t.shares.craft>t.shares.sustenance);
const spread=(s:Record<string,number>)=>Math.max(...Object.values(s))-Math.min(...Object.values(s));
check('spreads material >0.20',spread(g.shares)>0.20&&spread(n.shares)>0.20&&spread(t.shares)>0.20,`${spread(g.shares)} ${spread(n.shares)} ${spread(t.shares)}`);
const total=(r:Record<string,number>)=>Object.values(r).reduce((a,b)=>a+Math.max(0,b),0);
const totals=[total(g.raw),total(n.raw),total(t.raw)];
check('raw totals comparable within 20% (no dominant strength)',Math.max(...totals)/Math.min(...totals)<1.20,totals.join(','));
check('grant pays openness/trust',g.s.institutions.openness<n.s.institutions.openness&&g.s.institutions.marketTrust<n.s.institutions.marketTrust);
check('no-tax pays welfare/solidarity',n.s.institutions.welfareCapacity<g.s.institutions.welfareCapacity&&n.s.culture.solidarity<g.s.culture.solidarity);
check('take pays openness, wins admin/enterprise',t.s.institutions.openness<n.s.institutions.openness&&t.s.institutions.administrativeCapacity>n.s.institutions.administrativeCapacity&&t.s.culture.enterprise>n.s.culture.enterprise);
check('extractive weaker raw than moderate',total(x.raw)<total(t.raw));
console.log(`v3127 ${pass}/${pass+fail}`); if(fail)process.exit(1);
