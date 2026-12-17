// V3.743: population dashboard married counts a living spouse
// (V3.330), but singles required spouseId === null — an adult whose
// spouse record points at nobody living (widowed/stale old save)
// vanished from BOTH married and «عزّاب بالغون».
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.743', parseFloat(GAME_VERSION.slice(1))>=3.743, GAME_VERSION);
const fresh=createFreshGameState(99); const TM=fresh.totalMonths; const t=fresh.citizens[0];
const person=(over:Partial<Citizen>={}):Citizen=>({...t,id:401,birthMonth:TM-360,householdId:401,spouseId:null,parentIds:null,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,homeCubeId:null,hotelCubeId:null,housingRequestMonth:null,inCamp:false,attrs:{...t.attrs,health:90},...over});
const stat=(citizens:Citizen[],id:string)=>{
 const s={...fresh,citizens,population:citizens.length};
 return populationDashboard(s as never).stats.find(x=>x.id===id)?.value;
};
// widowed/stale spouse record: single adult, not married
const widowed=[person({spouseId:9999})];
ok('stale spouse is single', stat(widowed,'singles')===1, String(stat(widowed,'singles')));
ok('stale spouse not married', stat(widowed,'married')===0, String(stat(widowed,'married')));
// living couple control: married 2, singles 0
const couple=[person({id:401,spouseId:402}),person({id:402,householdId:401,spouseId:401,gender:t.gender==='m'?'f':'m'})];
ok('couple married', stat(couple,'married')===2, String(stat(couple,'married')));
ok('couple not single', stat(couple,'singles')===0, String(stat(couple,'singles')));
// plain single + child controls
ok('plain single', stat([person()],'singles')===1);
ok('child not single adult', stat([person({birthMonth:TM-10,spouseId:9999})],'singles')===0);
// source: singles reads living spouse, not raw null only
const src=readFileSync('src/game/hudDetails.ts','utf8');
ok('source living spouse singles', /const singles = citizens\.filter\(\(c\) => age\(c\) >= 18 && \(c\.spouseId === null \|\| c\.spouseId === c\.id \|\| !livingIds\.has\(c\.spouseId\)\)\)/.test(src));
console.log(fails?`v3743 ${fails} FAIL`:'v3743 OK'); if(fails)process.exit(1);
