// V3.417 Instinct: absence modal covered the map; bridge card
// faces over the owner's 15-word cap.
import { readFileSync } from 'node:fs';
import { BRIDGE_DEFS } from '../src/game/bridges';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const away=readFileSync('src/components/AwayReport.tsx','utf8');
ok(!away.includes('bg-black/50')&&away.includes('pointer-events-none'),'no backdrop, map pressable');
ok(away.includes('max-h-[55dvh]'),'sheet capped, map visible');
for(const d of Object.values(BRIDGE_DEFS))ok(d.descAr.split(/\s+/).length<=15,`${d.nameAr} face <=15 words`,d.descAr);
const T=Date.UTC(2026,11,16,12);let sim:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold),'one-minute simulation clean');
console.log(`v3417 ${pass}/${pass+fail}`);if(fail)process.exit(1);
