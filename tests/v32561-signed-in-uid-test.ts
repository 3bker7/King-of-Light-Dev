// V3.2561 — signedInThisEntry boolean inherited by B:
// A signs in, external A->B switch, story effect saw
// true and auto-started B's story with no explicit act.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;
  console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const src=readFileSync('src/components/EntryExperience.tsx','utf8');
ok('version at least V3.2561',/^V3\.(\d+)$/.test(GAME_VERSION)&&Number(GAME_VERSION.slice(3))>=2561,GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8')
  .includes("'tests/v32561-signed-in-uid-test.ts'"));
ok('no bare boolean',!src.includes('signedInThisEntry')
  &&src.includes('signedInUid'));
ok('redirect binds uid',src.includes('setSignedInUid(u.uid)'));
ok('popup binds returned uid',
  src.includes('const signed = await signInWithGoogle()')
  &&src.includes('if (signed) setSignedInUid(signed.uid)'));
ok('story requires same uid',
  src.includes('signedInUid !== user.uid'));
ok('sign-out clears',src.includes('setSignedInUid(null)'));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
