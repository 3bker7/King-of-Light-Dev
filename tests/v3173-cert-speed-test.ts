// V3.173: absence unchanged-detection by direct equality with
// early exit instead of dual-hash snapshots every quiet tick.
// Rejected by measurement (seed11 no-tax diag, not shipped):
// grand_market as first-of-family trade depth instead of a second
// shop — never requested (founder capital), trajectory worsened
// (poor 3/19, jobless 4, wheat farm died month 11). Hotel stays
// uneconomic locally (3 wages vs rare 15-gold stays).
import { readFileSync } from 'node:fs';
import { advanceAbsenceProduction } from '../src/game/absenceProduction';
import { createFreshGameState } from '../src/game/gameState';
import type { GameState } from '../src/game/types';
let pass=0, fail=0;
const check=(n:string,ok:boolean)=>{ if(ok){pass++;console.log('ok -',n);}else{fail++;console.log('FAIL -',n);} };
const src=readFileSync(new URL('../src/game/absenceProduction.ts',import.meta.url),'utf8');
check('no hash snapshot on quiet ticks', !src.includes('function hashPair') && !src.includes('function cnWalk'));
check('direct equality with early exit', src.includes('function numericMapEqual') && src.includes('function jobsEqual'));
check('job order cloned in snapshot (in-place price rewrite)', src.includes('order: j.order ? { ...j.order } : undefined'));
function chainKingdom(): GameState {
  const state=createFreshGameState(1700000000000);
  const empty=state.cubes.filter(c=>c.owner==='player'&&c.themeId===null&&c.secondThemeId===null);
  (['wheat_farm','mill','bakery','clothing_shop'] as const).forEach((theme,i)=>{empty[i].themeId=theme;empty[i].builtAt=1;});
  state.warehouse.water=500; state.warehouse.seeds=200; state.population=30;
  return state;
}
function productionInput(state:GameState,seconds:number){
  return { cubes:structuredClone(state.cubes), warehouse:{...state.warehouse},
    chains:structuredClone(state.chains), population:state.population,
    citizens:structuredClone(state.citizens), prices:{...state.prices}, livePressure:{},
    gold:{ gold:state.gold, treasurySilver:state.treasurySilver, citizenWealth:state.citizenWealth,
      palaceOfPeople:structuredClone(state.palaceOfPeople), peoplesBank:structuredClone(state.peoplesBank),
      ledger:[...state.ledger], day:state.day, citizens:structuredClone(state.citizens) },
    kingdomPath:state.kingdomPath, bridges:state.bridges, day:state.day,
    totalMonths:state.totalMonths, startTotalGameMinutes:0, seconds };
}
const state=chainKingdom();
const input=productionInput(state,3600);
const beforeStores=JSON.stringify(input.chains.stores);
const beforeJobs=JSON.stringify(input.chains.jobs);
const bulk=advanceAbsenceProduction(input);
check('input stores not mutated', JSON.stringify(input.chains.stores)===beforeStores);
check('input jobs not mutated', JSON.stringify(input.chains.jobs)===beforeJobs);
let cur=productionInput(state,1);
let last=advanceAbsenceProduction(cur);
for(let i=1;i<3600;i++){
  cur={...cur,cubes:last.cubes,warehouse:last.warehouse,chains:last.chains,citizens:last.citizens,
    prices:last.prices,livePressure:last.livePressure,gold:last.gold,startTotalGameMinutes:i/60,seconds:1};
  last=advanceAbsenceProduction(cur);
}
check('skipped hour equals per-second hour warehouse', JSON.stringify(bulk.warehouse)===JSON.stringify(last.warehouse));
check('skipped hour equals per-second hour stores', JSON.stringify(bulk.chains.stores)===JSON.stringify(last.chains.stores));
check('skipped hour equals per-second hour totals', JSON.stringify(bulk.chains.totals)===JSON.stringify(last.chains.totals));
check('skipped hour equals per-second hour gold', bulk.gold.gold===last.gold.gold);
check('event skipping actually engaged', bulk.skippedTicks>0);
console.log(`v3173-cert-speed: ${pass}/${pass+fail} skipped=${bulk.skippedTicks} event=${bulk.eventTicks}`);
if(fail) process.exit(1);
