// V3.412 owner: header full in landscape, dev mode missing on laptop,
// vertical return button squeezes screen and blocks X.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok(top.includes('إخفاء الشريط')&&top.includes('إظهار الشريط'),'header folds and returns');
ok(top.includes('headerFolded'),'fold state wired');
ok(!top.includes('2xl:hidden fixed left-[max(0.5rem'),'dev chip visible at laptop widths too');
ok(top.includes('z-50'),'dev chip above dock');
const app=readFileSync('src/App.tsx','utf8');
ok(!app.includes('[writing-mode:vertical-rl]'),'no vertical edge return button');
ok(app.includes('rounded-full border border-[#C9962E] bg-[#14524A]/95 px-3 py-2'),'small floating return button');
const T=Date.UTC(2026,11,16,12);let sim:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold)&&sim.citizens.length>0,'one-minute simulation clean');
console.log(`v3412 ${pass}/${pass+fail}`);if(fail)process.exit(1);
