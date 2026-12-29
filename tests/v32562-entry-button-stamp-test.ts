// V3.2562 — Instinct V3.2560: entry button still moved
// 28.6px down after appearing (3 rounds). Root: auth
// resolving adds the feature list above the button and
// removes the pending note; centred shell shifts the
// story-start button by half the growth. Reserve both
// slots so card height is constant across the flip.
// Plus team-audit GO: build stamp untagged, tutorial
// card rested over it (75% covered at 390x844).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { tutorialCardPlacement } from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;
  console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const entry=readFileSync('src/components/EntryExperience.tsx','utf8');
const app=readFileSync('src/App.tsx','utf8');
const overlay=readFileSync('src/components/TutorialOverlay.tsx','utf8');
ok('version at least V3.2574',
  Number(GAME_VERSION.replace('V3.', '')) >= 2574, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8')
  .includes("'tests/v32562-entry-button-stamp-test.ts'"));
ok('feature list always rendered, hidden pre-auth',
  entry.includes("entry-feature-list mt-4 space-y-2.5 ${authFaceSettled ? '' : 'invisible'}") && entry.includes('const authFaceSettled = authResolved || (authFaceTimedOut && !user)')
  && !entry.includes('{authResolved && (\n              <ul className="entry-feature-list'));
ok('feature list aria-hidden pre-auth',
  entry.includes('aria-hidden={!authFaceSettled}'));
ok('pending note slot reserved',
  entry.includes('entry-auth-note-slot mt-4 min-h-5'));
ok('stamp tagged',app.includes('data-ui="build-stamp"'));
ok('stamp obstacle selector',
  overlay.includes('[data-ui="build-stamp"]'));
const stamp={x:8,y:760,w:92,h:16};
const dock={x:0,y:780,w:390,h:64};
const header={x:0,y:0,w:390,h:158};
const overlap=(p:any,r:any)=>Math.max(0,Math.min(p.x+360,r.x+r.w)-Math.max(p.x,r.x))
  *Math.max(0,Math.min(p.y+56,r.y+r.h)-Math.max(p.y,r.y));
const withStamp=tutorialCardPlacement({vw:390,vh:844,
  card:{w:360,h:56},obstacles:[header,dock,stamp],
  target:null,safeTop:170});
ok('card clears stamp',overlap(withStamp,stamp)===0,
  JSON.stringify(withStamp));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
