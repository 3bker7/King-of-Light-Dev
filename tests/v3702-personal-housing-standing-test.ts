// V3.702: personal satisfaction housing read raw home/hotel ids,
// so a citizen in a degraded (stopped) house read housing 100 and
// in a degraded hotel 50, although housing office/camp law says a
// stopped hotel roofs nobody (V3.557; degraded-house residents
// keep their home, V3.600). Stale ids pointing
// at demolished/non-house plots also read roofed.
import { createFreshGameState } from '../src/game/gameState';
import { citizenSatisfactionView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.702', parseFloat(GAME_VERSION.slice(1))>=3.702, GAME_VERSION);
const base:any=createFreshGameState(Date.UTC(2026,11,17,12),11);
const plot=base.cubes.find((c:any)=>c.owner==='player');
const citizen={...base.citizens[0], homeCubeId:null, hotelCubeId:null};
const view=(themeId:any,degraded:boolean,home:boolean,secondThemeId:any=null)=>{
 const cubes=base.cubes.map((c:any)=>c.id===plot.id?{...c,owner:'player',themeId,secondThemeId,degraded}:c);
 const cit={...citizen, homeCubeId:home?plot.id:null, hotelCubeId:home?null:plot.id};
 return citizenSatisfactionView(cit,{...base,cubes,citizens:[cit]}).housingScore;
};
ok('degraded house residents keep home 100', view('house',true,true)===100);
ok('degraded hotel not 50', view('hotel',true,false)===0, String(view('hotel',true,false)));
ok('stale home id on farm not 100', view('farm',false,true)===0, String(view('farm',false,true)));
ok('stale hotel id on empty not 50', view(null,false,false)===0, String(view(null,false,false)));
ok('standing house 100', view('house',false,true)===100);
ok('standing second-slot house 100', view('farm',false,true,'house')===100);
ok('standing hotel 50', view('hotel',false,false)===50);
ok('standing second-slot hotel 50', view('farm',false,false,'hotel')===50);
console.log(fails?`${fails} FAIL`:'v3702 ok'); if(fails)process.exit(1);
