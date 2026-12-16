// V3.416 Instinct: bridge press on invalid point = silence; no
// bridge panel/demolition; segments separate in save.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const T=Date.UTC(2026,11,16,12);let st:any=createFreshGameState(T,11,createSeededRng(11));
st={...st,gold:5000};
const empty=st.cubes.find((c:any)=>c.owner==='player'&&!c.themeId&&!c.secondThemeId);
st=gameReducer(st,{type:'BUILD_BRIDGE',cubeId:empty.id,kind:'wooden'} as never);
ok((st.bridges??[]).length===1,'bridge built',JSON.stringify(st.toasts.at(-1)));
const before=st.gold;
st=gameReducer(st,{type:'DEMOLISH_BRIDGE',cubeId:empty.id} as never);
ok((st.bridges??[]).length===0&&st.gold===before,'bridge demolished, no charge');
ok(st.toasts.at(-1).message.includes('اتهد الكوبري'),'demolition named');
st=gameReducer(st,{type:'DEMOLISH_BRIDGE',cubeId:empty.id} as never);
ok(st.toasts.at(-1).message.includes('مفيش كوبري'),'empty demolition refused by name');
st=gameReducer(st,{type:'BUILD_BRIDGE',cubeId:-1,kind:'wooden'} as never);
ok(st.toasts.at(-1).message.includes('ما اتبناش كوبري'),'off-land bridge press named, not silence');
const app=readFileSync('src/App.tsx','utf8');
ok(app.includes("if (activeBridgeKind) {\n        dispatch({ type: 'BUILD_BRIDGE', cubeId"),'off-land press reaches reducer');
const insp=readFileSync('src/components/Inspector.tsx','utf8');
ok(insp.includes('اهدم الكوبري'),'bridge panel with demolition button');
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold),'one-minute simulation clean');
console.log(`v3416 ${pass}/${pass+fail}`);if(fail)process.exit(1);
