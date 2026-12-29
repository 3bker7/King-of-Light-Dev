import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
// @ts-ignore helpers land with V3.2537
import { bootRetryDecision, bootSlowRetryDecision, readBootCounter, writeBootCounter } from '../src/components/bootMilestone';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
// V3.2537: Instinct live V3.2535 entry hung at 7% (1/14) again.
// Team audit proved three strand paths: slow-retry counter never
// expires (localStorage fallback made it cross sessions), a storage
// throw on counter write swallowed the reload itself, and a stale
// session value shadowed fresh local counters forever.
ok('version at least V3.2537',
  Number(GAME_VERSION.replace('V3.', '')) >= 2537, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32537-boot-retry-strand-test.ts'"));
const now=1_700_000_000_000;
ok('future retry stamp is fresh',bootRetryDecision(2,now+600_000,now).allowed===true);
ok('spent fast budget still capped',bootRetryDecision(2,now-60_000,now).allowed===false);
ok('slow poisoned legacy counter expires',typeof bootSlowRetryDecision==='function'&&bootSlowRetryDecision(4,0,now).allowed===true&&bootSlowRetryDecision(4,0,now).nextCount===1);
ok('slow spent fresh capped',bootSlowRetryDecision(4,now-60_000,now).allowed===false);
ok('slow spent old expires',bootSlowRetryDecision(4,now-360_000,now).allowed===true);
ok('slow future stamp fresh',bootSlowRetryDecision(4,now+600_000,now).allowed===true);
ok('slow under cap counts up',bootSlowRetryDecision(2,now-60_000,now).nextCount===3);
const store=(v:string|null)=>({getItem:()=>v,setItem:()=>{}});
ok('read takes max of both stores',readBootCounter('k',store('2'),store('5'))===5&&readBootCounter('k',store('5'),store('2'))===5);
const throwing={getItem:()=>{throw new Error('blocked')},setItem:()=>{throw new Error('blocked')}};
ok('read survives throwing store',readBootCounter('k',throwing,store('3'))===3&&readBootCounter('k',throwing,throwing)===0);
ok('read survives null stores',readBootCounter('k',null,null)===0);
let wroteA='',wroteB='';
const a={getItem:()=>null,setItem:(_k:string,v:string)=>{wroteA=v}};
const b={getItem:()=>null,setItem:(_k:string,v:string)=>{wroteB=v}};
let threw=false;try{writeBootCounter('k',7,a,b)}catch{threw=true}
ok('write reaches both stores',!threw&&wroteA==='7'&&wroteB==='7',`${wroteA}/${wroteB}`);
threw=false;try{writeBootCounter('k',7,throwing,throwing)}catch{threw=true}
ok('write never throws',!threw);
threw=false;try{writeBootCounter('k',7,null,null)}catch{threw=true}
ok('write survives null stores',!threw);
const main=readFileSync('src/main.tsx','utf8');
const index=readFileSync('index.html','utf8');
ok('main slow expiry key',main.includes('noor:boot-slow-retry-at'));
ok('index slow expiry key',index.includes('noor:boot-slow-retry-at'));
ok('main clears slow stamp on entry',/boot-slow-retry-at/.test(main.slice(main.indexOf('Entry truly reached'))));
ok('main write never blocks reload',!main.includes('catch{localStorage.setItem'));
ok('index write never blocks reload',!index.includes('catch(e) { try{localStorage.setItem'));
let sim:any=createFreshGameState(1700000000000,4242);for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
