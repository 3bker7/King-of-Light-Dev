// V3.2564 — story permit survived A->B->A: signedInUid
// cleared only by sign-out from this screen; external
// switch kept it, return to A matched again and story
// auto-started with no explicit act (team audit proven,
// ChatGPT HOLD). Auth callback now clears permit+just
// on identity switch unless explicit popup pending;
// classification consumes just so it cannot go stale.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { authSwitchClearsStoryPermit }
  from '../src/components/entryCloudGate';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;
  console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const read=(p:string)=>readFileSync(p,'utf8');
const entry=read('src/components/EntryExperience.tsx');
ok('version V3.2564',Number(GAME_VERSION.replace('V3.', '')) >= 2564,GAME_VERSION);
ok('guard listed',read('scripts/run-tests.mjs').includes(
  "'tests/v32564-story-permit-aba-test.ts'"));
ok('first callback keeps permit',
  authSwitchClearsStoryPermit(undefined,'A','A')===false);
ok('same uid keeps permit',
  authSwitchClearsStoryPermit('A','A',null)===false);
ok('A->B clears permit',
  authSwitchClearsStoryPermit('A','B',null)===true);
ok('B->A return clears permit',
  authSwitchClearsStoryPermit('B','A',null)===true);
ok('A->null clears permit',
  authSwitchClearsStoryPermit('A',null,null)===true);
ok('null->A external clears permit',
  authSwitchClearsStoryPermit(null,'A',null)===true);
ok('explicit popup pending keeps permit',
  authSwitchClearsStoryPermit('B','A','pending')===false &&
  authSwitchClearsStoryPermit(null,'A','pending')===false);
ok('stale just does not save permit',
  authSwitchClearsStoryPermit('A','B','A')===true);
ok('callback clears permit on switch',
  entry.includes('authSwitchClearsStoryPermit(') &&
  entry.includes('prevAuthUidRef'));
ok('classification consumes just',
  entry.includes('justSignedInUidRef.current = null;'));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
