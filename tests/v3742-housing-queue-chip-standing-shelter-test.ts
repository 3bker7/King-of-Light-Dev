// V3.742: palace housing-office chip (Inspector) and province
// waitingHouseholds read getHousingQueue WITHOUT cubes, so queue
// fell back to raw home record — waiting applicant stale home on
// farm/foreign plot read housed head, vanished from chip/province
// count while housing office (with cubes) still held his family.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeProvinces } from '../src/game/provinces';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.742', Number(GAME_VERSION.replace('V3.', '')) >= 742, GAME_VERSION);
const fresh=createFreshGameState(99); const TM=fresh.totalMonths; const t=fresh.citizens[0];
const person=(over:Partial<Citizen>={}):Citizen=>({...t,id:401,birthMonth:TM-360,householdId:401,spouseId:null,parentIds:null,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,homeCubeId:null,hotelCubeId:null,housingRequestMonth:TM-3,inCamp:false,attrs:{...t.attrs,health:90},...over});
const stateWith=(cube0:Partial<Cube>,citizen:Citizen)=>({...fresh,citizens:[citizen],population:1,cubes:fresh.cubes.map((c,i)=>i===0?{...c,owner:'player' as Cube['owner'],degraded:false,secondThemeId:null,...cube0}:c)});
const waiting=(s:ReturnType<typeof stateWith>)=>computeProvinces(s as never).reduce((m,p)=>m+p.waitingHouseholds,0);
// stale farm home: waiting counted
ok('farm stale waiting', waiting(stateWith({themeId:'wheat_farm' as Cube['themeId']},person({homeCubeId:fresh.cubes[0].id})))===1);
// foreign house: waiting
ok('foreign stale waiting', waiting(stateWith({themeId:'house',owner:'neighbor' as Cube['owner']},person({homeCubeId:fresh.cubes[0].id})))===1);
// standing house control: housed head, not waiting
ok('house control', waiting(stateWith({themeId:'house'},person({homeCubeId:fresh.cubes[0].id})))===0);
// second-slot house control
ok('second slot house', waiting(stateWith({themeId:'wheat_farm' as Cube['themeId'],secondThemeId:'house'},person({homeCubeId:fresh.cubes[0].id})))===0);
// roofless control
ok('roofless waiting', waiting(stateWith({themeId:'wheat_farm' as Cube['themeId']},person()))===1);
// source: both call sites pass cubes
for(const f of ['src/components/Inspector.tsx','src/game/provinces.ts']){
 const src=readFileSync(f,'utf8');
 const calls=[...src.matchAll(/getHousingQueue\(([^)]*)\)/g)].map(m=>m[1]);
 ok(f+' calls pass cubes', calls.length>0 && calls.every(a=>/cubes/.test(a)), JSON.stringify(calls));
}
console.log(fails?`v3742 ${fails} FAIL`:'v3742 OK'); if(fails)process.exit(1);
