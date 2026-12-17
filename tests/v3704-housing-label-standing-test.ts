// V3.704: registry/people-house housing label read raw homeCubeId,
// so a citizen lodged in a standing hotel read «بلا سكن» (and fell
// in the homeless filter) although the hotel panel lists him as a
// tenant and satisfaction roofs him at 50 (V3.702/V3.703); a stale
// home id on a plot with no house read «عنده سكن».
import { createFreshGameState } from '../src/game/gameState';
import { citizenHousingLabelAr, peopleHouseView } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.704', parseFloat(GAME_VERSION.slice(1))>=3.704, GAME_VERSION);
const base:any=createFreshGameState(Date.UTC(2026,11,17,12),11);
const plot=base.cubes.find((c:any)=>c.owner==='player');
const mk=(patch:any)=>({...base.citizens[0],homeCubeId:null,hotelCubeId:null,...patch});
const cubesFor=(themeId:any,degraded=false,secondThemeId:any=null,owner='player')=>
  base.cubes.map((c:any)=>c.id===plot.id?{...c,owner,themeId,secondThemeId,degraded}:c);
const label=(citizen:any,cubes:any)=>citizenHousingLabelAr(citizen,cubes);
ok('standing hotel tenant named lodged',
  label(mk({hotelCubeId:plot.id}),cubesFor('hotel'))==='نازل بالفندق',
  label(mk({hotelCubeId:plot.id}),cubesFor('hotel')));
ok('second-slot hotel tenant named lodged',
  label(mk({hotelCubeId:plot.id}),cubesFor('farm',false,'hotel'))==='نازل بالفندق');
ok('degraded hotel tenant roofless',
  label(mk({hotelCubeId:plot.id}),cubesFor('hotel',true))==='بلا سكن');
ok('stale home id on farm roofless',
  label(mk({homeCubeId:plot.id}),cubesFor('farm'))==='بلا سكن',
  label(mk({homeCubeId:plot.id}),cubesFor('farm')));
ok('foreign house roofless',
  label(mk({homeCubeId:plot.id}),cubesFor('house',false,null,'neighbor'))==='بلا سكن');
ok('standing house housed', label(mk({homeCubeId:plot.id}),cubesFor('house'))==='عنده سكن');
ok('degraded house keeps home', label(mk({homeCubeId:plot.id}),cubesFor('house',true))==='عنده سكن');
ok('second-slot house housed',
  label(mk({homeCubeId:plot.id}),cubesFor('farm',false,'house'))==='عنده سكن');
ok('no ids roofless', label(mk({}),cubesFor('house'))==='بلا سكن');
// homeless filter: hotel tenant out, stale-home citizen in
const tenant=mk({id:9001,hotelCubeId:plot.id});
const stale=mk({id:9002,homeCubeId:plot.id});
const view=peopleHouseView([tenant,stale],cubesFor('hotel'),
  {query:'',filter:'homeless',page:0,pageSize:20,totalMonths:base.totalMonths});
ok('homeless filter excludes hotel tenant, includes stale home',
  view.rows.length===1&&view.rows[0].citizen.id===9002,
  view.rows.map((r:any)=>r.citizen.id).join(','));
console.log(fails?`${fails} FAIL`:'v3704 ok'); if(fails)process.exit(1);
