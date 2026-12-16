import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
const BASE=1767225600000, STEP=30*3600*1000;
let s=createFreshGameState(BASE,11,createSeededRng(11));
const at=(col:number,row:number)=>s.cubes.find(c=>c.col===col&&c.row===row)!;
s=gameReducer(s,{type:'BUY_MATERIALS',items:{wood:10,stone:5}});
for(const [col,row,themeId] of [[9,9,'well'],[9,10,'sea'],[9,11,'farm'],[11,11,'house']] as const)
  s=gameReducer(s,{type:'PLACE_THEME',cubeId:at(col,row).id,themeId,now:BASE});
s=gameReducer(s,{type:'SET_TAX_POLICY',mode:'grant',percent:20});
let savedAt=BASE, persisted=serializeGameState(s,savedAt);
for(let m=1;m<=12;m++){
  const t0=Date.now();
  const {restored}=simulateOfflineProgress(persisted,savedAt+STEP);
  s=hydrateGameState(restored); savedAt+=STEP; persisted=serializeGameState(s,savedAt);
  const priv=s.cubes.filter(c=>typeof c.privateOwnerId==='number'&&(c.themeId||c.secondThemeId)).length;
  console.log(`month ${m} ms=${Date.now()-t0} pop=${s.population} priv=${priv} cubes=${s.cubes.length} citizens=${s.citizens.length}`);
}
console.log('prodMs',(globalThis as any).__prodMs,'chainMs',(globalThis as any).__chainMs);
console.log('phases p0setup p1deliv p2prod p3disp',(globalThis as any).__p0,(globalThis as any).__p1,(globalThis as any).__p2,(globalThis as any).__p3);
import { canonicalSaveJson, saveFingerprint } from '../src/game/integrationAudit';
console.log('fingerprint', saveFingerprint(canonicalSaveJson(persisted)));
