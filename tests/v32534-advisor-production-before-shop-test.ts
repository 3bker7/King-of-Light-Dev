import { readFileSync } from 'node:fs';
import { deriveFirstStep } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
function state(warehouse:any, staffShop=true, extraTheme?:string){
 const s:any=structuredClone(createFreshGameState(2534));
 const keep=['mosque','farm','shop','house','well'];
 s.cubes=s.cubes.filter((c:any)=>c.owner!=='player'||keep.includes(c.themeId));
 for(const c of s.cubes){c.secondThemeId=null;if(c.themeId==='mosque')c.degraded=true;}
 const by=(t:string)=>s.cubes.find((c:any)=>c.themeId===t);
 if(!staffShop)by('shop').degraded=true;
 if(extraTheme){const c=structuredClone(by('farm'));c.id=987;c.themeId=extraTheme;c.secondThemeId=null;s.cubes.push(c);}
 const jobs=staffShop?[by('shop'),by('farm'),by('farm'),by('farm'),by('farm')]:[by('farm'),by('farm'),by('farm'),by('farm')];
 const tmpl=s.citizens[0];
 s.citizens=jobs.map((jc:any,i:number)=>({...structuredClone(tmpl),id:200+i,illness:null,homeCubeId:by('house').id,hotelCubeId:null,inCamp:false,birthMonth:-30,spouseId:null,jobCubeId:jc.id,jobThemeId:jc.themeId,jobSlot:0,employerId:null}));
 s.population=s.citizens.length;
 s.warehouse={...s.warehouse,water:500,crops:500,bread:0,wheat:0,flour:0,...warehouse};
 s.chains={...(s.chains??{}),stores:{}};
 return s;
}
ok('version at least V3.2536',
  Number(GAME_VERSION.replace('V3.', '')) >= 2536, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32534-advisor-production-before-shop-test.ts'"));
let step=deriveFirstStep(state({wheat:30}),2);
ok('wheat before fill shop, source first (V3.2748)',step.id==='jobs'&&step.action.type==='arm_theme'&&(step.action as any).themeId==='forest',JSON.stringify(step));
step=deriveFirstStep(state({flour:10},false),2);
ok('flour before start shop, source first (V3.2748)',step.id==='jobs'&&step.action.type==='arm_theme'&&(step.action as any).themeId==='forest',JSON.stringify(step));
// V3.2536: engine pool truth — with 5 eligible the mill actually
// runs (farm 2 + mill 1 before shop), so a truly idle mill needs
// the pool exhausted by the farm crew alone.
const idleMill=state({wheat:30},true,'mill');
idleMill.citizens=idleMill.citizens.slice(1,3);idleMill.population=2;
step=deriveFirstStep(idleMill,2);
ok('idle mill opened not rebuilt',step.action.type==='focus_cube'&&(step.action as any).cubeId===987,JSON.stringify(step));
step=deriveFirstStep(state({bread:500}),2);
ok('sellable bread still fill shop',step.titleAr.includes('املأ المحل'),JSON.stringify(step));
const src=readFileSync('src/game/advisor.ts','utf8');
ok('chip title short enough',src.includes("titleAr: 'ابدأ من هنا: افتح شغلًا'")&&!src.includes('افتح شغلًا جديدًا'));
let sim:any=createFreshGameState(1700000000000,4242);for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
