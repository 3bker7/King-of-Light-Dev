// V3.703: hotel panel listed tenants by raw hotelCubeId, so a
// degraded (stopped) hotel still showed lodged families although
// housing law says it roofs nobody (V3.557/V3.702), and a stale id
// on a non-hotel plot invented tenants there.
import { createFreshGameState } from '../src/game/gameState';
import { hotelTenantsView } from '../src/game/hotelView';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.703', Number(GAME_VERSION.replace('V3.', '')) >= 703, GAME_VERSION);
const base:any=createFreshGameState(Date.UTC(2026,11,17,12),11);
const plot=base.cubes.find((c:any)=>c.owner==='player');
const tenant={...base.citizens[0], homeCubeId:null, hotelCubeId:plot.id};
const view=(themeId:any,degraded:boolean,secondThemeId:any=null,owner='player')=>{
 const cubes=base.cubes.map((c:any)=>c.id===plot.id?{...c,owner,themeId,secondThemeId,degraded}:{...c,themeId:null,secondThemeId:null});
 // V3.1360: a staffed hotel lists tenants — adult crew pool beside him.
 const crew=base.citizens.slice(1).map((c:any)=>({...c,birthMonth:base.totalMonths-30*12,homeCubeId:null,hotelCubeId:null,cvFiled:true,jobCubeId:null,jobThemeId:null,jobSlot:null,employerId:null}));
 return hotelTenantsView({...base,cubes,citizens:[tenant,...crew],hotelGuests:[]},plot.id).count;
};
ok('degraded hotel lists no tenants', view('hotel',true)===0, String(view('hotel',true)));
ok('stale id on farm lists no tenants', view('farm',false)===0, String(view('farm',false)));
ok('stale id on empty lists no tenants', view(null,false)===0, String(view(null,false)));
ok('foreign hotel lists no tenants', view('hotel',false,null,'neighbor')===0, String(view('hotel',false,null,'neighbor')));
ok('standing hotel lists tenant', view('hotel',false)===1);
ok('standing second-slot hotel lists tenant', view('farm',false,'hotel')===1);
console.log(fails?`${fails} FAIL`:'v3703 ok'); if(fails)process.exit(1);
