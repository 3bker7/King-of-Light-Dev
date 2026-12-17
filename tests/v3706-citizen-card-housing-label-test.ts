// V3.706: citizen-card family line read raw homeCubeId, so a
// standing-hotel tenant was named «بلا سكن بعد» although registry,
// satisfaction and advisor roof him (V3.702-V3.705), and a stale
// home id on a plot with no house hid real homelessness.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { citizenHousingLabelAr } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.706', parseFloat(GAME_VERSION.slice(1))>=3.706, GAME_VERSION);
const card=readFileSync(new URL('../src/components/CitizenCard.tsx',import.meta.url),'utf8');
ok('card does not read raw family home id', !card.includes('familyView.homeCubeId === null'));
ok('card reads standing housing label', card.includes('citizenHousingLabelAr(registryCitizen, state.cubes)'));
const base:any=createFreshGameState(Date.UTC(2026,11,17,12),11);
const plot=base.cubes.find((c:any)=>c.owner==='player');
const labelFor=(patch:any,themeId:any,degraded=false,secondThemeId:any=null,owner='player')=>{
  const citizen={...base.citizens[0],homeCubeId:null,hotelCubeId:null,...patch};
  const cubes=base.cubes.map((c:any)=>c.id===plot.id?{...c,owner,themeId,secondThemeId,degraded}:c);
  return citizenHousingLabelAr(citizen,cubes);
};
ok('standing hotel tenant lodged', labelFor({hotelCubeId:plot.id},'hotel')==='نازل بالفندق');
ok('second-slot hotel tenant lodged', labelFor({hotelCubeId:plot.id},'farm',false,'hotel')==='نازل بالفندق');
ok('stale home id on farm roofless', labelFor({homeCubeId:plot.id},'farm')==='بلا سكن');
ok('degraded hotel roofless', labelFor({hotelCubeId:plot.id},'hotel',true)==='بلا سكن');
ok('standing house housed', labelFor({homeCubeId:plot.id},'house')==='عنده سكن');
ok('degraded house keeps home', labelFor({homeCubeId:plot.id},'house',true)==='عنده سكن');
if(fails){console.log(`v3706 FAIL ${fails}`);process.exit(1);}
console.log('v3706 PASS');
