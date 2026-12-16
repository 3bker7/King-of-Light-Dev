// V3.414 Instinct: neighbour rule blocked every house press and
// coordinates read reversed between panel/refusal/save.
import { evaluatePlacement, nearestValidPlotAr } from '../src/game/placementValidity';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
ok(STRINGS.inspector.cubeTitle(7,9)==='أرض (صف 8، عمود 10)','coordinates named صف then عمود',STRINGS.inspector.cubeTitle(7,9));
const T=Date.UTC(2026,11,16,12);const st:any=createFreshGameState(T,11,createSeededRng(11));
const ctx={cubes:st.cubes,level:2 as const};
const occupied=st.cubes.find((c:any)=>c.themeId==='house');
const guide=nearestValidPlotAr(ctx,occupied,'house');
ok(/صف \d+، عمود \d+|اشترِ أرض/.test(guide),'guidance names a real plot or buying land',guide);
// A refused press names where it fits instead of only refusing.
const crowded=st.cubes.map((c:any)=>c.owner==='player'&&!c.themeId?{...c,themeId:'house'}:c);
const emptyOwned=crowded.find((c:any)=>c.owner==='player'&&c.themeId==='house');
crowded[emptyOwned.id]={...emptyOwned,themeId:null,secondThemeId:null};
const v=evaluatePlacement({cubes:crowded,level:2},crowded[emptyOwned.id],'mill');
const refused=v.messageAr??'';
ok(refused.includes('أقرب أرض ينفع فيها: صف')||refused.includes('اشترِ أرض جديدة'),'refusal points to nearest valid plot or buying',refused);
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold)&&sim.citizens.length>0,'one-minute simulation clean');
console.log(`v3414 ${pass}/${pass+fail}`);if(fail)process.exit(1);
