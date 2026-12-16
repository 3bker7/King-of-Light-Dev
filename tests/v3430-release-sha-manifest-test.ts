// V3.430 release SHA-256 manifest gate.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let fail=0;const ok=(c:boolean,n:string,x?:unknown)=>{if(c)console.log('PASS -',n);else{fail++;console.log('FAIL -',n,x);}};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version',GAME_VERSION);
const gate=readFileSync('scripts/check-release-gate.mjs','utf8');
ok(gate.includes('sha256 manifest')&&gate.includes('DO NOT TRANSFER'),'gate hashes + loud fail');
const m=JSON.parse(readFileSync('release-manifest.json','utf8'));
ok(m.files.length>100&&/^[0-9a-f]{64}$/.test(m.digest),'manifest digest',m.files.length);
ok(!m.files.some((f:any)=>f.path==='firestore.rules'),'rules excluded');
const one=m.files.find((f:any)=>f.path==='src/game/updateGuard.ts');
ok(createHash('sha256').update(readFileSync(one.path)).digest('hex')===one.sha256,'hash matches file');
const T=Date.UTC(2026,11,16,12);let s:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)s=gameReducer(s,{type:'TICK',now:T+i*1000} as never);
ok(s.citizens.length>0,'1-min sim alive');
if(fail)process.exit(1);console.log('ALL PASS');
