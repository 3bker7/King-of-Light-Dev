import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
let pass=0,fail=0;const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`)};
// V3.2538: tutorial progress was one global localStorage key, so
// account A's progress / skip-all silence crossed to B and guest
// on the same browser (tutorial opened 7/16 for every identity).
const store=new Map<string,string>();
(globalThis as any).localStorage={
  getItem:(k:string)=>store.has(k)?store.get(k)!:null,
  setItem:(k:string,v:string)=>{store.set(k,String(v))},
  removeItem:(k:string)=>{store.delete(k)},
};
const tutorial:any=await import('../src/game/tutorial');
const save:any=await import('../src/game/save');
ok('version at least V3.2541',
  Number(GAME_VERSION.replace('V3.', '')) >= 2541, GAME_VERSION);
ok('guard listed',readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v32538-tutorial-identity-test.ts'"));
ok('identity key shape',typeof tutorial.tutorialStorageKey==='function'
  &&tutorial.tutorialStorageKey('guest')==='noor:tutorial:v2:guest'
  &&tutorial.tutorialStorageKey('uid:A')==='noor:tutorial:v2:uid%3AA',
  String(tutorial.tutorialStorageKey?.('uid:A')));
// A progresses and skips all; B and guest must see nothing.
tutorial.saveTutorialProgress('uid:A',{index:16,skipped:true,autoOff:true,seen:['bourse-trade']});
ok('B sees no A progress',tutorial.loadTutorialProgress('uid:B')===null);
ok('guest sees no A progress',tutorial.loadTutorialProgress('guest')===null);
ok('A skip-all silences A only',tutorial.tutorialAutoStepsOff(tutorial.loadTutorialProgress('uid:A'))===true
  &&tutorial.tutorialAutoStepsOff(tutorial.loadTutorialProgress('uid:B'))===false);
const aBefore=store.get(tutorial.tutorialStorageKey('uid:A'));
tutorial.saveTutorialProgress('uid:B',{index:2,skipped:false,seen:[]});
ok('B write leaves A byte-identical',store.get(tutorial.tutorialStorageKey('uid:A'))===aBefore);
ok('A resumes own progress',tutorial.loadTutorialProgress('uid:A')?.index===16
  &&tutorial.loadTutorialProgress('uid:A')?.seen?.includes('bourse-trade'));
ok('B resumes own progress',tutorial.loadTutorialProgress('uid:B')?.index===2);
// New kingdom clears only its own bucket.
store.set('noor-alshaab-save-v1','{}');
ok('clear B kingdom',save.clearSavedGame('uid:B')===true);
ok('B bucket cleared',tutorial.loadTutorialProgress('uid:B')===null);
ok('A bucket survives B new kingdom',tutorial.loadTutorialProgress('uid:A')?.index===16);
// Legacy migration matrix.
store.clear();
store.set('noor:tutorial:v1',JSON.stringify({index:6,skipped:false,seen:[]}));
tutorial.migrateLegacyTutorialProgress('B','A');
ok('legacy stays for owner A when B arrives',store.has('noor:tutorial:v1')
  &&tutorial.loadTutorialProgress('uid:B')===null
  &&tutorial.loadTutorialProgress('uid:A')===null);
tutorial.migrateLegacyTutorialProgress('A','A');
ok('owner A migrates legacy',tutorial.loadTutorialProgress('uid:A')?.index===6&&!store.has('noor:tutorial:v1'));
store.clear();
store.set('noor:tutorial:v1',JSON.stringify({index:3,skipped:false,seen:[]}));
tutorial.migrateLegacyTutorialProgress(null,null);
ok('unmarked legacy migrates to guest',tutorial.loadTutorialProgress('guest')?.index===3&&!store.has('noor:tutorial:v1'));
store.clear();
store.set('noor:tutorial:v1',JSON.stringify({index:4,skipped:false,seen:[]}));
tutorial.migrateLegacyTutorialProgress('C',null);
ok('unmarked legacy converts with guest kingdom to uid',tutorial.loadTutorialProgress('uid:C')?.index===4&&!store.has('noor:tutorial:v1'));
store.clear();
tutorial.saveTutorialProgress('uid:A',{index:9,skipped:false,seen:[]});
store.set('noor:tutorial:v1',JSON.stringify({index:1,skipped:false,seen:[]}));
tutorial.migrateLegacyTutorialProgress('A','A');
ok('v2 wins over legacy',tutorial.loadTutorialProgress('uid:A')?.index===9&&!store.has('noor:tutorial:v1'));
// Structural wiring.
const app=readFileSync('src/App.tsx','utf8');
const overlay=readFileSync('src/components/TutorialOverlay.tsx','utf8');
ok('no identity-less load/save in src',!/(load|save)TutorialProgress\(\)/.test(app+overlay)
  &&!/(load|save)TutorialProgress\(\{/.test(app+overlay));
ok('composite overlay key identity+nonce',app.includes('key={`${tutorialIdentity}:${tutorialNonce}`}'));
ok('migration before setWorldUser',app.indexOf('migrateLegacyTutorialProgress(u?.uid')>-1
  &&app.indexOf('migrateLegacyTutorialProgress(u?.uid')<app.indexOf('setWorldUser(u)'));
ok('overlay identity prop threaded',overlay.includes('identity: string')
  &&(overlay.match(/loadTutorialProgress\(identity\)/g)?.length??0)>=5
  &&(overlay.match(/saveTutorialProgress\(identity,/g)?.length??0)>=4);
let sim:any=createFreshGameState(1700000000000,4242);for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick',Number.isFinite(sim.gold)&&sim.population>=0);
console.log(`\n${pass} passed, ${fail} failed`);if(fail)process.exit(1);
