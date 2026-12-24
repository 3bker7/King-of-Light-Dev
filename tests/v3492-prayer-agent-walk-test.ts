import { readFileSync } from 'fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}else console.log('ok',n,d)};
const s:any=createFreshGameState(99);
const mosque=s.cubes.find((c:any)=>c.themeId==='mosque'||c.secondThemeId==='mosque');
ok('mosque exists',!!mosque);
const adults=s.citizens.filter((c:any)=>(s.totalMonths-c.birthMonth)>=14);
const session={id:777,key:'maghrib',nameAr:'المغرب',day:s.day,triggerAbsMinute:1080,deadlineAbsMinute:1110,attendees:adults.map((c:any)=>({citizenId:c.id,mosqueCubeId:mosque.id,mosqueSlot:mosque.themeId==='mosque'?0:1})),completedCitizenIds:[],logged:false};
const mgr=new PeopleAgentsManager(null);
const done:number[]=[];
(mgr as any).setOnPrayerCompleted?.((sid:number,cid:number)=>done.push(cid));
const sea=s.cubes.filter((c:any)=>c.themeId==='sea').map((c:any)=>cellToWorldCenter(c.row,c.col));
const sync=(sess:any)=>mgr.sync(s.cubes,s.population,s.satisfaction,computeStaffing(s.cubes,s.population,s.citizens).staffedSlots,sea,undefined,s.citizens,18*3600,0,sess,1);
sync(session);
const states=new Set<string>();
for(let i=0;i<750;i++){mgr.setClockSeconds(18*3600+i*2.4);mgr.update(0.1);if(i%50===0)sync(session);for(const a of mgr.getAgentSnapshots())states.add(a.state);}
console.log('states',[...states].join(','),'done',done.length,'/',adults.length);
ok('some complete by walking',done.length>0,`${done.length}`);
ok('most complete in window',done.length>=Math.ceil(adults.length/2),`${done.length}/${adults.length}`);
mgr.dispose();
// menu pill: 44px touch target above canvas chips (Instinct: menu
// button failed 6 attempts, advisor 0x0 inside folded menu)
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('menu pill 44px',top.includes('2xl:hidden flex items-center gap-1 min-h-11'));
ok('menu cluster z-40',top.includes('max-2xl:z-40'));
console.log(fails?`${fails} FAIL`:'v3492 ok');process.exit(fails?1:0);
