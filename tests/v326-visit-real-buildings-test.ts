// V3.26 — owner live defect: two accounts, visit banner lists real
// buildings yet scene shows white/pale shapes. Cause: neighbour visit
// rendered generic boxes; many themes missing from THEME_STYLE fell
// back to pale plateau colour, houses/palace cream + pale roofs.
// Fix: render the game's real building visuals (createBuildingVisual)
// for every published shape cell, coloured/shaped as in own kingdom.
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const check=(n:string,c:boolean)=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'}  ${n}`)};
const read=(p:string)=>readFileSync(new URL(`../${p}`,import.meta.url),'utf8');
const e=read('src/world3d/WorldEngine.ts');
const seg=e.slice(e.indexOf('private syncNeighbourKingdoms'),e.indexOf('public applyTerrainIdentity'));
check('visit uses real building visuals', /createBuildingVisual\(/.test(seg));
check('no generic pale box style table', !seg.includes('THEME_STYLE'));
check('no plateau-colour fallback for unknown themes', !/color: pat\.plateau, h: 5/.test(seg));
check('sea rendered blue water, not white shape', /sea/.test(seg) && /0x2e7fa8|water/.test(seg));
check('version V3.26', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.26'"));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
