// V3.781 — embassy consideration/arrears line obeys under-12-words law (owner 2026-12-17).
import { GAME_VERSION } from '../src/game/updateGuard';
import { embassyRequestFeePrivilegeView } from '../src/net/worldEmbassies';
import type { EmbassyAgreement } from '../src/net/worldTypes';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const ag=(id:string,hostUid:string,guestUid:string,status:EmbassyAgreement['status'],extra:Partial<EmbassyAgreement>={}):EmbassyAgreement=>({
  id,hostUid,guestUid,status,priceAgreed:300,feeArrearsMonths:0,createdMonth:1,
  priceSettled:false,dissolveEffectiveMonth:null,rejectedMonth:null,
  hostNameAr:'المضيفة',guestNameAr:'الضيفة',...extra});
const view=embassyRequestFeePrivilegeView({
  agreements:[ag('guest-active','ally4','me','active'),ag('guest-suspended','ally5','me','suspended',{feeArrearsMonths:2})],
  myUid:'me',worldInflationIndex:120,pendingPaymentGold:450,embassyPlotAgreementIds:[]});
const text=view.linesAr[2]??'';
const lines=text.split('\n').map(s=>s.trim()).filter(Boolean);
const counts=lines.map(s=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length);
check('arrears line found',text.includes('المقابل والمتأخرات'),text);
check('every visual line under 12 words',counts.every(c=>c<12),`${counts.join(',')}: ${text}`);
check('unsettled amount kept',text.includes('600'),text);
check('collect amount kept',text.includes('450'),text);
check('catchup amount kept',text.includes('900'),text);
check('monthly settlement kept',text.includes('معالجة الشهر')||text.includes('بمعالجة الشهر'),text);
check('version is V3.781',GAME_VERSION==='V3.781',GAME_VERSION);
console.log(`\n==== V3.781 EMBASSY ARREARS LINE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
