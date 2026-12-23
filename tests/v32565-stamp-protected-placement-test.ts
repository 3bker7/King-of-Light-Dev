// V3.2565 — Instinct live: tutorial card covered 40.3%
// of the in-game build stamp when settings opened
// (card [22,768,360x68], stamp [8,760,72x16]).
// Placement scored overlap by AREA only, so the small
// stamp lost against the big settings panel: resting
// below the panel covered the stamp instead of resting
// where the stamp stays fully visible. Stamp rects are
// protected lexicographically first; ordinary overlap,
// clearance and low rest decide only among spots that
// cover the stamp least (zero whenever a candidate
// allows it).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement } from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;
  console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const read=(p:string)=>readFileSync(p,'utf8');
const overlay=read('src/components/TutorialOverlay.tsx');
const num=(v:string)=>Number(v.replace('V3.',''));
ok('version at least V3.2565',num(GAME_VERSION)>=2565,GAME_VERSION);
ok('guard listed',read('scripts/run-tests.mjs').includes(
  "'tests/v32565-stamp-protected-placement-test.ts'"));
const overlap=(a:any,b:any)=>Math.max(0,
  Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
  Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
// Instinct geometry 390x844: settings panel above,
// in-game stamp bottom-left, card 360x68.
const stamp={x:8,y:760,w:72,h:16};
const panel={x:18,y:120,w:354,h:648};
const spot=tutorialCardPlacement({vw:390,vh:844,
  card:{w:360,h:68},obstacles:[panel,stamp],
  target:null,safeTop:190,
  protectedRects:[stamp]} as any);
ok('stamp fully visible with settings open',
  overlap(spot,stamp)===0,JSON.stringify(spot));
// No protected rects: ordinary placement unchanged
// (free screen rests low, zero overlap).
const free=tutorialCardPlacement({vw:390,vh:844,
  card:{w:360,h:68},obstacles:[],target:null,safeTop:190});
ok('unprotected placement rests low',
  free.y>=700,JSON.stringify(free));
// Impossible geometry: stamp covers whole bottom band
// and safeTop leaves only the bottom spot — least
// protected overlap, never a crash or off-screen card.
const trapped=tutorialCardPlacement({vw:390,vh:844,
  card:{w:360,h:68},
  obstacles:[{x:0,y:190,w:390,h:654}],
  target:null,safeTop:190,
  protectedRects:[{x:0,y:776,w:390,h:68}]} as any);
ok('impossible geometry stays on screen',
  trapped.x>=0&&trapped.y>=0&&
  trapped.x+trapped.w<=390&&trapped.y+trapped.h<=844,
  JSON.stringify(trapped));
ok('overlay passes stamp rects as protected',
  overlay.includes('protectedRects')&&
  overlay.includes("dataset.ui === 'build-stamp'"));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
