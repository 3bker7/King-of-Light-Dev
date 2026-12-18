// V3.777 — every alert summary line obeys under-12-words law
// (owner 2026-12-17), with and without an ally.
import { buildingAlertProblemCauseFixView } from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const words=(s:string)=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const alerts=[
 {kind:'degraded',cubeId:1},{kind:'unstaffed',cubeId:1},
 {kind:'shortage',cubeId:2},{kind:'land_request',cubeId:2},
 {kind:'project_waiting',cubeId:3},
] as never[];
for (const alliedCount of [0,2]) {
 const view=buildingAlertProblemCauseFixView({alerts,selectedCubeId:1,alliedCount});
 check(`all lines under 12 words (allies=${alliedCount})`,
   view.linesAr.every(l=>words(l)<12),
   view.linesAr.map(l=>`${words(l)}:${l}`).join(' | '));
 const text=view.linesAr.join(' ');
 check(`counts kept (allies=${alliedCount})`,
   view.total===5&&view.cubes===3&&view.selectedTotal===2&&text.includes('صيانة1'),text);
 check(`honesty kept (allies=${alliedCount})`,
   text.includes('مش مخزن ولا وعد')&&text.includes('السكان مش للشراء')&&
   text.includes('المخزن المركزي مغطي')&&text.includes('تكرار الفشل بيرجع الأرض للتاج'),text);
}
check('version is V3.777',GAME_VERSION==='V3.777',GAME_VERSION);
console.log(`\n==== V3.777 ALERT SUMMARY LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
