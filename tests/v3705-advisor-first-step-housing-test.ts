// V3.705: advisor first step counted homeless from raw homeCubeId,
// so a citizen lodged in a standing hotel was named «بلا سكن»
// although registry/satisfaction roof him (V3.702-V3.704), and a
// stale home id on a plot with no house hid real homelessness.
import { createFreshGameState } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.705', parseFloat(GAME_VERSION.slice(1))>=3.705, GAME_VERSION);
const base:any=createFreshGameState(Date.UTC(2026,11,17,12),11);
const plot=base.cubes.find((c:any)=>c.owner==='player');
const stepFor=(patch:any,themeId:any,degraded=false,secondThemeId:any=null,owner='player')=>{
  const citizen={...base.citizens[0],homeCubeId:null,hotelCubeId:null,...patch};
  const cubes=base.cubes.map((c:any)=>c.id===plot.id?{...c,owner,themeId,secondThemeId,degraded}:c);
  return deriveFirstStep({...base,citizens:[citizen],population:1,cubes},2);
};
const hotel=stepFor({hotelCubeId:plot.id},'hotel');
ok('standing hotel tenant not named homeless', hotel.id!=='housing', JSON.stringify(hotel));
const hotel2=stepFor({hotelCubeId:plot.id},'farm',false,'hotel');
ok('second-slot hotel tenant not named homeless', hotel2.id!=='housing', JSON.stringify(hotel2));
const stale=stepFor({homeCubeId:plot.id},'farm');
ok('stale home id on farm named homeless', stale.id==='housing' && stale.reasonAr.includes('1'), JSON.stringify(stale));
const degradedHotel=stepFor({hotelCubeId:plot.id},'hotel',true);
ok('degraded hotel tenant named homeless', degradedHotel.id==='housing', JSON.stringify(degradedHotel));
const foreign=stepFor({homeCubeId:plot.id},'house',false,null,'neighbor');
ok('foreign house named homeless', foreign.id==='housing', JSON.stringify(foreign));
const house=stepFor({homeCubeId:plot.id},'house');
ok('standing house not homeless', house.id!=='housing', JSON.stringify(house));
const degradedHouse=stepFor({homeCubeId:plot.id},'house',true);
ok('degraded house keeps home', degradedHouse.id!=='housing', JSON.stringify(degradedHouse));
if(fails){console.log(`v3705 FAIL ${fails}`);process.exit(1);}
console.log('v3705 PASS');
