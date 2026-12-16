// V3.423 Instinct: unemployed tip -> investment section; sick tip
// opens existing clinic or says build; Escape closes one layer.
import { readFileSync } from 'node:fs';
import { populationDashboard } from '../src/game/hudDetails';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const T=Date.UTC(2026,11,16,12);
const st:any=createFreshGameState(T,11,createSeededRng(11));
st.citizens=st.citizens.map((c:any,i:number)=>({...c,illness:i===0?'flu':c.illness,jobCubeId:null}));
const dash=populationDashboard(st);
const un=dash.stats.find(s=>s.id==='unemployed');
if(un&&un.value>0) ok(un.fix?.kind==='investment','unemployed fix is investment',JSON.stringify(un.fix));
const sick=dash.stats.find(s=>s.id==='sick');
const hasClinic=st.cubes.some((c:any)=>c.themeId==='clinic'||c.secondThemeId==='clinic');
if(sick&&sick.value>0){
  ok(hasClinic? sick.fix?.kind==='cube' : sick.fix?.kind==='build','sick fix matches clinic existence',JSON.stringify(sick.fix));
  ok(hasClinic? (sick.adviceAr??'').includes('الموجودة') : (sick.adviceAr??'').includes('ابنِ عيادة'),'sick advice honest',sick.adviceAr);
}
const app=readFileSync('src/App.tsx','utf8');
ok(app.includes("handleOpenAdvisor('investment')"),'app routes investment fix');
const esc=app.slice(app.indexOf('V3.367: Escape closes'),app.indexOf('} else if (adviceNoticeAr)'));
ok(!esc.includes('setSelectedCubeId(null)')&&!esc.includes('setKingdomCardOpen(false)'),'escape build branch keeps panel underneath');
const adv=readFileSync('src/components/AdvisorOverlay.tsx','utf8');
ok(adv.includes('advisor-investment-section')&&adv.includes('scrollIntoView'),'investment section anchored+scrolled');
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold),'one-minute simulation clean');
console.log(`v3423 ${pass}/${pass+fail}`);if(fail)process.exit(1);
