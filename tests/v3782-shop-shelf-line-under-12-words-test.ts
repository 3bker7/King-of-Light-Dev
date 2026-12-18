// V3.782 — shop shelf line obeys under-12-words law (owner 2026-12-17).
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';
let pass=0, fail=0;
const check=(n:string,c:boolean,d='')=>{c?(pass++,console.log(`PASS  ${n}`)):(fail++,console.log(`FAIL  ${n} ${d}`));};
const counts=(t:string)=>t.split('\n').map(s=>s.trim()).filter(Boolean)
  .map(s=>s.split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length);
const T0=1_700_000_000_000;
const fresh=createFreshGameState(T0,T0,undefined,true,undefined,true);
const shopCube=fresh.cubes.find((c)=>c.themeId==='shop')!;
const foodText=clinicShopMedicineDoctorShelfView(fresh,shopCube.id,0,true).linesAr[0]??'';
check('food shelf line found',foodText.includes('الرف:'),foodText);
check('food shelf every visual line under 12 words',counts(foodText).every(c=>c<12),`${counts(foodText).join(',')}: ${foodText}`);
check('food shelf inbound-not-shelf kept',foodText.includes('مش على الرف لحد ما توصل'),foodText);
check('food shelf wholesale kept',foodText.includes('المخزن بالجملة بس'),foodText);
const clothingState:GameState={...fresh,cubes:fresh.cubes.map((c)=>
  c.id===shopCube.id?{...c,themeId:'clothing_shop' as const}:c)};
const clothText=clinicShopMedicineDoctorShelfView(clothingState,shopCube.id,0,true).linesAr[0]??'';
check('clothing shelf line found',clothText.includes('لبس')&&clothText.includes('حذاء'),clothText);
check('clothing shelf every visual line under 12 words',counts(clothText).every(c=>c<12),`${counts(clothText).join(',')}: ${clothText}`);
check('version is V3.782',GAME_VERSION==='V3.782',GAME_VERSION);
console.log(`\n==== V3.782 SHOP SHELF LINE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if(fail)process.exit(1);
