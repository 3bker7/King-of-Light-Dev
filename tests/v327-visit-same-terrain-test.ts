// V3.27 owner: visit must be like the real thing — same terrain and
// interface/look of brother's kingdom, not buildings only.
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const check=(n:string,c:boolean)=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'}  ${n}`)};
const read=(p:string)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const e=read('src/world3d/WorldEngine.ts');
const seg=e.slice(e.indexOf('private syncNeighbourKingdoms'),e.indexOf('public applyTerrainIdentity'));
check('visit terrain sampled with brother seed', /setKingdomTerrainSeed\(n\.seed\)/.test(seg));
check('own seed restored after sampling', /setKingdomTerrainSeed\(this\.ownTerrainSeed\)/.test(seg));
check('terrain colours from his pattern landforms', /getLandformWeightsAt/.test(seg) && /pat\.desert/.test(seg) && /pat\.plain/.test(seg));
check('brick kingdom paving under his buildings', /brick|paving/i.test(seg));
check('version V3.27', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.27'"));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
