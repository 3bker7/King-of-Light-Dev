// V3.709: civil-registry + population-dashboard homeless counts read
// raw homeCubeId — a standing-hotel tenant (roofed per V3.702-V3.708)
// was counted «بلا سكن» in both panels, while a stale home id on a
// plot with no house (or a foreign house) hid real homelessness.
import { civilRegistryView, populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.709', parseFloat(GAME_VERSION.slice(1))>=3.709, GAME_VERSION);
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
const state=(c:Citizen,cubes:Cube[])=>({citizens:[c],cubes,totalMonths:10,eternalRecord:[],population:1} as any);
const reg=(c:Citizen,cubes:Cube[])=>civilRegistryView(state(c,cubes)).homeless;
const dash=(c:Citizen,cubes:Cube[])=>populationDashboard(state(c,cubes)).stats.find(s=>s.id==='homeless')!.value;
const both=(n:string,c:Citizen,cubes:Cube[],want:number)=>{
  ok(`${n} registry`, reg(c,cubes)===want, String(reg(c,cubes)));
  ok(`${n} dashboard`, dash(c,cubes)===want, String(dash(c,cubes)));
};
both('roofless', citizen(), [cube({themeId:'house'})], 1);
both('standing hotel tenant', citizen({hotelCubeId:7}), [cube({themeId:'hotel'})], 0);
both('second-slot hotel tenant', citizen({hotelCubeId:7}), [cube({themeId:'farm',secondThemeId:'hotel'})], 0);
both('stale home id on farm', citizen({homeCubeId:7}), [cube({themeId:'farm'})], 1);
both('foreign house', citizen({homeCubeId:7}), [cube({themeId:'house',owner:'neighbor' as any})], 1);
both('degraded hotel', citizen({hotelCubeId:7}), [cube({themeId:'hotel',degraded:true})], 1);
both('standing house', citizen({homeCubeId:7}), [cube({themeId:'house'})], 0);
both('second-slot house', citizen({homeCubeId:7}), [cube({themeId:'farm',secondThemeId:'house'})], 0);
both('degraded house keeps home', citizen({homeCubeId:7}), [cube({themeId:'house',degraded:true})], 0);
if(fails){console.log(`v3709 FAIL ${fails}`);process.exit(1);}
console.log('v3709 PASS');
