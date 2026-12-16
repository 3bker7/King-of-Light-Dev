// V3.420: permanent cloud-save failure root cause — payload carried
// progressSeconds, published rules hasOnly 3 keys, every write denied.
import { readFileSync } from 'node:fs';
import { buildCloudSavePayload, parseCloudSaveJson, saveProgressSeconds } from '../src/net/cloudSync';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const rules=readFileSync('firestore.rules','utf8');
const m=rules.match(/match \/cloudKingdoms\/\{uid\} \{[\s\S]*?hasOnly\(\[([^\]]+)\]\)/);
ok(!!m,'rules cloudKingdoms hasOnly found');
const allowed=(m?.[1]??'').split(',').map(x=>x.trim().replace(/'/g,'')).sort();
const src=readFileSync('src/net/cloudSync.ts','utf8');
const tx=src.match(/tx\.set\(saveRef, \{([^}]+)\}\)/);
ok(!!tx,'tx.set shape found');
const written=[...(tx?.[1]??'').matchAll(/(\w+):/g)].map(x=>x[1]).sort();
ok(JSON.stringify(written)===JSON.stringify(allowed),'written keys == rules keys',`${written} vs ${allowed}`);
ok(src.includes("failure: 'too-large'")&&src.includes("'denied'"),'failure reason returned, never silent');
const T=Date.UTC(2026,11,16,12);let st:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)st=gameReducer(st,{type:'TICK',now:T+i*1000} as never);
const payload=buildCloudSavePayload(st,T);
const parsed=parseCloudSaveJson(payload.saveJson);
ok(!!parsed,'payload saveJson parses back');
ok(saveProgressSeconds(parsed)>0,'progress derived from saveJson clock on read');
ok(payload.saveJson.length<=900000,'within rules size cap',String(payload.saveJson.length));
console.log(`v3420 ${pass}/${pass+fail}`);if(fail)process.exit(1);
