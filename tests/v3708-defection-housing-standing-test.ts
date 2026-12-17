// V3.708: household defection loyalty read raw homeCubeId for its
// homeless share — a standing-hotel tenant (roofed per V3.702-V3.707)
// took the full -18 homeless penalty and the «بلا سكن» reason, while
// a stale home id on a plot with no house (or a foreign house) hid
// real homelessness from loyalty.
import { assessHousehold, type DefectionContext } from '../src/game/defection';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.708', parseFloat(GAME_VERSION.slice(1))>=3.708, GAME_VERSION);
const citizen=(patch:Partial<Citizen>={}):Citizen=>({
  id:1,name:'مواطن',householdId:10,birthMonth:-360,
  homeCubeId:null,hotelCubeId:null,inCamp:false,
  jobThemeId:null,jobCubeId:null,jobSlot:null,employerId:null,
  spouseId:null,wealth:500,opinionOfKing:0,
  needHistory7:[80,80,80],cvFiled:false,cvFiledMonth:null,
  deniedLandMonth:null,illness:null,memories:[],
  traits:{ambition:'balanced'} as Citizen['traits'],
  attrs:{physical:50,professional:50,social:50,health:50,intelligence:50},
  ...patch} as Citizen);
const cube=(over:Partial<Cube>):Cube=>({id:7,owner:'player',themeId:'farm',secondThemeId:null,degraded:false,...over} as Cube);
const ctx=(cubes:Cube[]):DefectionContext=>({totalMonths:10,satisfaction:55,reputation:55,
  taxPolicy:{mode:'none',percent:0} as DefectionContext['taxPolicy'],arrears:0,cubes} as DefectionContext);
const assess=(c:Citizen,cubes:Cube[])=>assessHousehold(10,[c],ctx(cubes));
const homelessReason=(a:ReturnType<typeof assess>)=>a.reasonsAr.some(r=>r.includes('بلا سكن'));
const roofless=assess(citizen(),[cube({themeId:'house'})]);
ok('roofless named homeless', homelessReason(roofless), roofless.reasonsAr.join('|'));
const hotel=assess(citizen({hotelCubeId:7}),[cube({themeId:'hotel'})]);
ok('standing hotel tenant not homeless', !homelessReason(hotel), hotel.reasonsAr.join('|'));
ok('standing hotel tenant scores above roofless', hotel.score>roofless.score, `${hotel.score} vs ${roofless.score}`);
const hotelSecond=assess(citizen({hotelCubeId:7}),[cube({themeId:'farm',secondThemeId:'hotel'})]);
ok('second-slot hotel tenant not homeless', !homelessReason(hotelSecond), hotelSecond.reasonsAr.join('|'));
const stale=assess(citizen({homeCubeId:7}),[cube({themeId:'farm'})]);
ok('stale home id on farm homeless', homelessReason(stale), stale.reasonsAr.join('|'));
const foreign=assess(citizen({homeCubeId:7}),[cube({themeId:'house',owner:'neighbor' as any})]);
ok('foreign house homeless', homelessReason(foreign), foreign.reasonsAr.join('|'));
const degradedHotel=assess(citizen({hotelCubeId:7}),[cube({themeId:'hotel',degraded:true})]);
ok('degraded hotel homeless', homelessReason(degradedHotel), degradedHotel.reasonsAr.join('|'));
const house=assess(citizen({homeCubeId:7}),[cube({themeId:'house'})]);
ok('standing house not homeless', !homelessReason(house), house.reasonsAr.join('|'));
const degradedHouse=assess(citizen({homeCubeId:7}),[cube({themeId:'house',degraded:true})]);
ok('degraded house keeps home', !homelessReason(degradedHouse), degradedHouse.reasonsAr.join('|'));
if(fails){console.log(`v3708 FAIL ${fails}`);process.exit(1);}
console.log('v3708 PASS');
