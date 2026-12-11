// V3.29: visit must show brother's REAL building models at readable
// scale with his terrain/interface — sim V3.27 still showed simple
// substitute blocks. Actual shape data through the placement path.
import { readFileSync } from 'node:fs';
import { neighbourPlacements } from '../src/game/openWorld';
import { sanitizeKingdomShape } from '../src/game/kingdomShape';
let pass=0,fail=0; const check=(n:string,c:boolean)=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'}  ${n}`)};
const read=(p:string)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
// Real shape as published (banner in owner screenshot)
const shape=sanitizeKingdomShape({cells:[
 {r:5,c:5,theme:'palace'},{r:4,c:4,theme:'house'},{r:4,c:6,theme:'house'},
 {r:6,c:4,theme:'diamond_shop'},{r:6,c:6,theme:'signal_tower'},
 {r:7,c:5,theme:'cemetery'},{r:3,c:5,theme:'farm'},{r:8,c:8,theme:'sea'},
],counts:{},updatedAt:123});
const placed=neighbourPlacements({wx:0,wy:0,uid:'me'},[{uid:'bro',nameAr:'مملكة نور الشعب',rulerName:'Mohamed Nasr',wx:0,wy:-1,reputation:50,population:10,provincesCount:1,goldBand:'mid',updatedAt:1,shape} as any]);
check('real shape reaches placement', placed.length===1 && placed[0].shape?.cells.length===8);
const e=read('src/world3d/WorldEngine.ts');
const seg=e.slice(e.indexOf('private syncNeighbourKingdoms'),e.indexOf('public applyTerrainIdentity'));
check('visit buildings at readable scale >=0.63', /setScalar\(0\.6[3-9]\)|setScalar\(0\.[7-9]/.test(seg));
check('visit cell spacing >=6.3 like own kingdom proportion', /6\.[3-9]/.test(seg) && !/\(cell\.c - 5\.5\) \* 4\.2/.test(seg));
check('signature includes cell themes (shape change rebuilds)', /cells\.map|theme/.test(seg.slice(0,400)));
check('focus visit frames his kingdom', /focusNeighbourKingdom[\s\S]{0,300}desiredFrustumHeight/.test(e));
check('real models via createBuildingVisual', seg.includes('createBuildingVisual'));
check('version V3.29', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.29'"));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
