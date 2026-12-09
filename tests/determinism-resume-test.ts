import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
// Preventive gate: same seed rerun + mid-save resume must be byte-identical.
// Root causes pinned: wall-clock builtAt/kingsCoin stamps, module ledger
// counter leaking across kingdoms, level-2 objective registering only on
// a later hydrate. Run: bun tests/determinism-resume-test.ts
const BASE=1767225600000, STEP=30*3600*1000, MONTHS=Number(process.env.M??6);
function run(resume=false){
 let s=createFreshGameState(BASE,11,createSeededRng(11));
 const at=(st:any,c:number,r:number)=>st.cubes.find((x:any)=>x.col===c&&x.row===r);
 s=gameReducer(s,{type:'BUY_MATERIALS',items:{wood:10,stone:5}} as any);
 for(const [c,r,t] of [[9,9,'well'],[9,10,'sea'],[9,11,'farm'],[11,11,'house']] as const)
   s=gameReducer(s,{type:'PLACE_THEME',cubeId:at(s,c,r).id,themeId:t,now:BASE} as any);
 let savedAt=BASE, persisted=serializeGameState(s,savedAt);
 const snaps:any[]=[JSON.parse(JSON.stringify(persisted))];
 for(let m=1;m<=MONTHS;m++){
   const {restored}=simulateOfflineProgress(persisted,savedAt+STEP);
   s=hydrateGameState(restored); savedAt+=STEP; persisted=serializeGameState(s,savedAt);
   if(resume&&m===Math.floor(MONTHS/2)){persisted=JSON.parse(JSON.stringify(persisted));s=hydrateGameState(persisted);persisted=serializeGameState(s,savedAt);}
   snaps.push(JSON.parse(JSON.stringify(persisted)));
 }
 return snaps;
}
function diff(a:any,b:any,p='',out:string[]=[]){
 if(JSON.stringify(a)===JSON.stringify(b))return out;
 if(typeof a!=='object'||typeof b!=='object'||!a||!b){out.push(`${p}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);return out;}
 const keys=new Set([...Object.keys(a),...Object.keys(b)]);
 for(const k of keys){diff(a[k],b[k],p?`${p}.${k}`:k,out); if(out.length>60)return out;}
 return out;
}
const A=run(),B=run(),C=run(true);
for(let i=0;i<A.length;i++){const d=diff(A[i],B[i]);console.log(`month ${i} rerun diffs ${d.length}`);d.slice(0,25).forEach(x=>console.log(' ',x));}
for(let i=0;i<A.length;i++){const d=diff(A[i],C[i]);console.log(`month ${i} resume diffs ${d.length}`);d.slice(0,25).forEach(x=>console.log(' ',x));}

const bad=[...A.map((x,i)=>diff(x,B[i]).length),...A.map((x,i)=>diff(x,C[i]).length)].reduce((a,b)=>a+b,0);
console.log(`determinism-resume: ${bad===0?'PASS':'FAIL'} diffs=${bad}`);
if(bad)process.exit(1);
