// V3.2563 — carpenter saw is a bench station, not field
// work: actionForRole returns 'saw' for carpenter theme
// and woodcutter role alike, and V3.2556 classified saw
// as field (1.0u mill + 0.55 separation = 2.10u worst
// visible from his bench). Owner law: worker inside his
// workplace or right beside it. Cap carpenter saw like
// other stations (0.45u); woodcutter saw stays field.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { millAnchorCap, millRadii }
  from '../src/world3d/peopleAgents';
import { actionForRole } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;
  console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const read=(p:string)=>readFileSync(p,'utf8');
ok('version at least V3.2563',Number(GAME_VERSION.replace('V3.',''))>=2563,GAME_VERSION);
ok('guard listed',read('scripts/run-tests.mjs').includes(
  "'tests/v32563-carpenter-saw-station-test.ts'"));
ok('carpenter action is saw',
  actionForRole('craftsman','carpenter')==='saw');
ok('woodcutter action is saw',
  actionForRole('woodcutter')==='saw');
ok('carpenter saw cap beside bench',
  (millAnchorCap as any)('WORKING',false,'saw','carpenter')<=0.45);
ok('carpenter saw crowded cap beside bench',
  (millAnchorCap as any)('WORKING',true,'saw','carpenter')<=0.45);
ok('carpenter saw radii within cap',
  Math.max(...(millRadii as any)('WORKING',false,'saw','carpenter'))<=0.45);
ok('woodcutter saw field unchanged',
  (millAnchorCap as any)('WORKING',false,'saw','forest')===1.0 &&
  JSON.stringify((millRadii as any)('WORKING',false,'saw','forest'))===
    '[0.45,0.7,0.95]');
ok('saw without theme field unchanged',
  millAnchorCap('WORKING',false,'saw' as any)===1.0);
ok('station law kept',
  millAnchorCap('WORKING',false,'hammer' as any)<=0.45 &&
  millAnchorCap('WORKING',false,'serve' as any)<=0.45);
ok('mill call passes theme',
  read('src/world3d/peopleAgents.ts').includes(
    'millRadii(a.state, crowdedEscape, millAction, a.workSpot?.themeId)') &&
  read('src/world3d/peopleAgents.ts').includes(
    'millAnchorCap(a.state, crowdedEscape, millAction, a.workSpot?.themeId)'));
ok('settings stamp tagged obstacle',
  read('src/components/Modals.tsx').includes(
    'data-ui="build-stamp"') &&
  read('src/components/Modals.tsx').includes(
    'settings-build-stamp'));
ok('old version pin removed',
  !/GAME_VERSION\s*===\s*'V3\.2561'/.test(
    read('tests/v32561-signed-in-uid-test.ts')));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
