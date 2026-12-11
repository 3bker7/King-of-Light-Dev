// V3.31 owner V3.30 screenshot: visit still not real like Mohamed's
// kingdom — simple coloured blocks, not his real buildings. Cause:
// visit rendered compressed (0.63 scale) like a glance silhouette.
// Fix: visiting renders FULL scale exactly like own kingdom —
// scale 1, CELL_SIZE spacing, cellSlotToWorld positions, brick
// texture paving, his terrain at full height.
import { readFileSync } from 'node:fs';
import { neighbourPlacements } from '../src/game/openWorld';
import { sanitizeKingdomShape } from '../src/game/kingdomShape';
let pass=0,fail=0; const check=(n:string,c:boolean)=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'}  ${n}`)};
const read=(p:string)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const shape=sanitizeKingdomShape({cells:[
 {r:5,c:5,theme:'palace'},{r:4,c:4,theme:'house'},{r:4,c:4,theme:'house'},
 {r:4,c:6,theme:'house'},{r:6,c:4,theme:'diamond_shop'},{r:6,c:6,theme:'signal_tower'},
 {r:7,c:5,theme:'cemetery'},{r:3,c:5,theme:'farm'},{r:8,c:8,theme:'sea'},
],counts:{},updatedAt:456});
const placed=neighbourPlacements({wx:0,wy:0,uid:'me'},[{uid:'bro',nameAr:'مملكة نور الشعب',rulerName:'Mohamed Nasr',wx:0,wy:-1,reputation:50,population:10,provincesCount:1,goldBand:'mid',updatedAt:1,shape} as any]);
check('real shape reaches placement intact', placed.length===1 && placed[0].shape?.cells.length===9);
const e=read('src/world3d/WorldEngine.ts');
const seg=e.slice(e.indexOf('private syncNeighbourKingdoms'),e.indexOf('public applyTerrainIdentity'));
check('visit renders full scale 1 like own kingdom', /visiting \? 1 :/.test(seg) && /setScalar\(S\)/.test(seg));
check('visit spacing is CELL_SIZE via cellSlotToWorld positions', seg.includes('cellSlotToWorld(cell.r, cell.c'));
check('visit paving uses real brick texture', seg.includes('this.brickTexture'));
check('focus visit switches to full-scale rendering', /focusNeighbourKingdom[\s\S]{0,400}visitingUid/.test(e));
check('returning home restores glance rendering', /focusHomeKingdom[\s\S]{0,300}visitingUid = null/.test(e));
check('no substitute blocks when shape published', seg.includes('cells.length > 0'));
check('version V3.31', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.31'"));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
