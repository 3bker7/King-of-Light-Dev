// V3.421: every building summary face <=15 words (owner cap).
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const themes=(STRINGS as any).themes as Record<string,{summary?:string}>;
let checked=0;
for(const [id,t] of Object.entries(themes)){
  if(!t.summary) continue; checked++;
  ok(t.summary.split(/\s+/).filter(Boolean).length<=15,`summary ${id} <=15 words`,t.summary);
}
ok(checked>=50,'all building summaries checked',String(checked));
ok(themes.wheat_farm.summary!.includes('90'),'numbers kept wheat');
ok(themes.mosque.summary!.includes('+30'),'numbers kept mosque');
ok(themes.shop.summary!.includes('20'),'numbers kept shop');
const gold=readFileSync('src/game/goldLedgerView.ts','utf8');
ok(!gold.includes('فمش هنخترع'),'gold face shortened');
const land=readFileSync('src/game/landView.ts','utf8');
ok(!land.includes('مش عرض وطلب ولا تفاوض'),'land face shortened');
const T=Date.UTC(2026,11,16,12);let st:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)st=gameReducer(st,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(st.gold),'one-minute simulation clean');
console.log(`v3421 ${pass}/${pass+fail}`);if(fail)process.exit(1);
