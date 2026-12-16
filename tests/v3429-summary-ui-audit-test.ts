// V3.429 summary doc + UI audit guard (portrait/landscape/laptop).
import { readFileSync, readdirSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let fail=0;const ok=(c:boolean,n:string,x?:unknown)=>{if(c)console.log('PASS -',n);else{fail++;console.log('FAIL -',n,x);}};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version',GAME_VERSION);
const doc=readFileSync('docs/summary-2026-12-16.md','utf8');
for(const s of ['محاكاة 30 دقيقة','البناء','البحث الموحد','AUD 0/24','V0.08'])ok(doc.includes(s),'summary covers '+s);
// Every fixed overlay panel caps height in dvh and scrolls inside.
const overlays=['AdvisorOverlay','BankOverlay','BuildingInfoCard','DesignsStoreOverlay','EmbassyOverlay','HudDetailsPanel','MarketOverlay','PalaceOfficesOverlay','SharedWorldOverlay','StockOverlay','WorldMapOverlay'];
for(const f of overlays){const t=readFileSync(`src/components/${f}.tsx`,'utf8');
  ok(/max-h-\[\d+dvh\]/.test(t)&&t.includes('overflow-y-auto'),f+' dvh cap + scroll');
  ok(!/max-h-\[\d+vh\]/.test(t),f+' no stale vh cap');}
// Header: fold + drag + landscape/portrait rules present.
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok(top.includes('header-fold-btn')&&top.includes('orientation:landscape')&&top.includes('max-sm:portrait'),'header fold + orientations');
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
ok(dock.includes('max-h-[45dvh]')&&dock.includes('hidden lg:flex'),'build dock phone cap + laptop rail');
const insp=readFileSync('src/components/Inspector.tsx','utf8');
ok(insp.includes('max-h-[55dvh]')&&insp.includes('lg:max-h-[calc(100dvh-140px)]'),'inspector caps');
const housing=readFileSync('src/game/housingOffice.ts','utf8');
ok(housing.includes('سكن مؤقت لخمسة')&&!housing.includes('مش سكن دائم ومش داخل'),'hotel text matches V3.410 temporary-5');
ok(insp.includes('مدمج معاه ككوبري واحد'),'bridge panel names merging');
// 1-minute sim
const T=Date.UTC(2026,11,16,12);let s:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)s=gameReducer(s,{type:'TICK',now:T+i*1000} as never);
ok(s.citizens.length>0&&Number.isFinite(s.gold),'1-min sim alive');
if(fail)process.exit(1);console.log('ALL PASS');
