// V3.707: conversation book read raw homeCubeId for a housing
// complaint's resolved badge — a stale home id on a plot with no
// house marked it solved, and a standing-hotel tenant (roofed per
// V3.702-V3.706) never counted as sheltered.
import { formatConversationBook } from '../src/game/conversations';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';
let fails=0; const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d);}};
ok('version >=V3.707', parseFloat(GAME_VERSION.slice(1))>=3.707, GAME_VERSION);
const fresh=createFreshGameState(99); const template=fresh.citizens[0]; const TM=15;
const other:Citizen={...template,id:92,birthMonth:TM-30,spouseId:null,parentIds:null,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,homeCubeId:null,hotelCubeId:null,householdId:9002,conversationLog:[]};
const mk=(over:Partial<Citizen>):Citizen=>({...template,id:91,birthMonth:TM-30,spouseId:null,parentIds:null,jobCubeId:null,jobSlot:null,jobThemeId:null,employerId:null,homeCubeId:null,hotelCubeId:null,householdId:9001,wealth:100,memories:[],preferredVenueCubeId:null,conversationLog:[{id:'c1',month:TM,participantIds:[91,92],topic:'vacancy_home',lines:[{speakerId:91,textAr:'أحتاج سكنًا'}],affinityDelta:0,placeThemeId:null}],...over});
const idx=fresh.cubes.findIndex(x=>x.owner==='player'&&!x.themeId&&!x.secondThemeId);
const plotId=fresh.cubes[idx].id;
const cubesWith=(over:Partial<Cube>):Cube[]=>fresh.cubes.map((c,i)=>i===idx?{...c,...over}:c);
const resolved=(c:Citizen,cubes:Cube[])=>formatConversationBook(c,[c,other],cubes,TM)[0]?.resolved;
ok('stale home id on farm not resolved', resolved(mk({homeCubeId:plotId}),cubesWith({themeId:'farm'}))===false);
ok('foreign house not resolved', resolved(mk({homeCubeId:plotId}),cubesWith({themeId:'house',owner:'neighbor' as any}))===false);
ok('degraded hotel not resolved', resolved(mk({hotelCubeId:plotId}),cubesWith({themeId:'hotel',degraded:true}))===false);
ok('standing hotel tenant resolved', resolved(mk({hotelCubeId:plotId}),cubesWith({themeId:'hotel'}))===true);
ok('second-slot hotel tenant resolved', resolved(mk({hotelCubeId:plotId}),cubesWith({themeId:'farm',secondThemeId:'hotel'}))===true);
ok('standing house resolved', resolved(mk({homeCubeId:plotId}),cubesWith({themeId:'house'}))===true);
ok('degraded house keeps home resolved', resolved(mk({homeCubeId:plotId}),cubesWith({themeId:'house',degraded:true}))===true);
ok('roofless not resolved', resolved(mk({}),cubesWith({themeId:'house'}))===false);
if(fails){console.log(`v3707 FAIL ${fails}`);process.exit(1);}
console.log('v3707 PASS');
