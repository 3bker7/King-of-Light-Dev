import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { generateTraits, inheritTraits } from '../src/game/personality';
let fails=0;const ok=(n:string,c:boolean,d='')=>{if(!c){fails++;console.log('FAIL',n,d)}else console.log('ok',n,d)};
const mother={generosity:'tight',sociability:'reserved',ambition:'balanced',honesty:'balanced',piety:'observant'} as const;
const key=(t:any)=>[t.generosity,t.sociability,t.ambition,t.honesty,t.piety].join('|');
let clones=0;const combos=new Set<string>();const soc:Record<string,number>={};
for(let id=1000;id<2000;id++){
  const c=inheritTraits(id,50,mother,null);
  if(key(c)===key(mother))clones++;
  combos.add(key(c));soc[c.sociability]=(soc[c.sociability]??0)+1;
}
ok('one-parent never exact clone',clones===0,String(clones));
ok('siblings spread',combos.size>50,String(combos.size));
ok('reserved not total', (soc['reserved']??0)<900,JSON.stringify(soc));
// two identical parents also not clone
let clones2=0;
for(let id=2000;id<3000;id++)if(key(inheritTraits(id,50,mother,mother))===key(mother))clones2++;
ok('identical parents not clone',clones2===0,String(clones2));
// generator distribution balanced piety exists
let bal=0;for(let id=1;id<=2000;id++)if(generateTraits(id,0).piety==='balanced')bal++;
ok('balanced piety ~20%',bal>300&&bal<500,String(bal));
// existing citizens untouched: fresh state traits unchanged by view
const s:any=createFreshGameState(99);const before=s.citizens.map((c:any)=>key(c.traits)).join(';');
let sim:any=s;const T=Date.now();
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok('sim existing kept',sim.citizens.slice(0,10).map((c:any)=>key(c.traits)).join(';')===before);
console.log(fails?`${fails} FAIL`:'v3495 ok');process.exit(fails?1:0);
