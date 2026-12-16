// V3.413 owner: dynamic search in resources/everything, one press
// opens the result's place; Arabic/English; honest empty.
import { readFileSync } from 'node:fs';
import { searchEverything, normalizeSearchText } from '../src/game/globalSearch';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
ok(searchEverything('بيت').some(r=>r.kind==='building'&&r.themeId==='house'),'Arabic house found');
ok(searchEverything('house').some(r=>r.kind==='building'&&r.themeId==='house'),'English house found');
ok(searchEverything('قمح').some(r=>r.kind==='resource'),'wheat resource found');
ok(searchEverything('بنك').some(r=>r.kind==='menu'&&r.menuId==='bank'),'bank menu found');
ok(searchEverything('طاحونه').length>0,'ة/ه normalization finds mill');
ok(searchEverything('زززز').length===0,'honest empty result');
ok(normalizeSearchText('الإعدادات')==='الاعدادات','normalize hamza');
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
ok(dock.includes('بحث في كل شيء')&&dock.includes('onChange'),'dynamic search input wired');
ok(dock.includes('مفيش نتيجة لكده'),'empty state shown');
const T=Date.UTC(2026,11,16,12);let sim:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold)&&sim.citizens.length>0,'one-minute simulation clean');
console.log(`v3413 ${pass}/${pass+fail}`);if(fail)process.exit(1);
