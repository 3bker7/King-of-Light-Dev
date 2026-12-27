// V3.2560 — stale release manifest + silent 7% wait:
// manifest froze at V3.2555 while slices claimed digests,
// gate never compared the stored file; boot import slow
// notice waited 30s so a 16.88s 7% stall said nothing.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass=0,fail=0;
const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;
  console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const read=(p:string)=>readFileSync(p,'utf8');
ok('version shape',/^V3\.\d+$/.test(GAME_VERSION),GAME_VERSION);
ok('guard listed',read('scripts/run-tests.mjs').includes(
  "'tests/v32560-manifest-fresh-boot-slow-test.ts'"));
const m=JSON.parse(read('release-manifest.json'));
ok('manifest version current',m.version===GAME_VERSION,m.version);
const digest=createHash('sha256').update(
  [...m.files,...(m.buildInputs??[])].map((f:any)=>f.path+f.sha256+f.size).join('\n')).digest('hex');
ok('manifest digest self-consistent',digest===m.digest);
ok('every manifest hash matches file',m.files.every((f:any)=>
  createHash('sha256').update(readFileSync(f.path)).digest('hex')
    ===f.sha256));
const gate=read('scripts/check-release-gate.mjs');
ok('gate fails stale manifest',gate.includes('manifest fresh')
  &&gate.includes('stored.version===version')
  &&gate.includes('stored.digest===digest'));
const main=read('src/main.tsx');
ok('slow notice at 8s not 30s',
  main.includes('BOOT_SLOW_NOTICE_MS = 8000')
  &&/awaitBootImport\([\s\S]*?BOOT_SLOW_NOTICE_MS/.test(main));
ok('build runs release gate',read('package.json').includes('check-release-gate.mjs &&'));
ok('hard cap unchanged law',main.includes('bootImportHardCapMs'));
const entry=read('src/components/EntryExperience.tsx');
ok('stuck note below entry button (no 28px shift)',
  entry.indexOf('دخول المملكة الآن') < entry.indexOf('طال الانتظار'));
let sim:any=createFreshGameState(1_700_000_000_000,4242);
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK'} as any);
ok('60 tick simulation sound',Number.isFinite(sim.gold));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
