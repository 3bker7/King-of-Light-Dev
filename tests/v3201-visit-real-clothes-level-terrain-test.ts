import { buildKingdomShape, kingdomShapeWire, sanitizeKingdomShape } from '../src/game/kingdomShape';
import { neighbourPatchHeightAt, setKingdomTerrainSeed } from '../src/world3d/worldMath';
let pass=0,fail=0; const ok=(n:string,c:boolean)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n)};
const cubes:any[]=[]; for(let r=0;r<12;r++)for(let c=0;c<12;c++)cubes.push({owner:r>8&&c>8?'player':'neutral',row:r,col:c,themeId:r===10&&c===10?'palace':null,secondThemeId:null,pastureAnimal:null,naturalFeature:r<3?'forest':null});
const {createFreshGameState}=await import('../src/game/gameState'); const citizens:any[]=createFreshGameState().citizens.slice(0,3);
// pharaonic selection to trigger old _f collision
const shape=buildKingdomShape(cubes,1,{visualSelection:{packageId:'pharaonic',overrides:{},ownedPackages:['base','pharaonic']} as any,population:1,terrainSeed:7,citizens,totalMonths:12,bridges:[]});
const wire=kingdomShapeWire(shape); const back=sanitizeKingdomShape(wire);
ok('forest rows survive pharaonic publish', back.land!.forest[0]===0xfff && back.land!.forest[1]===0xfff);
ok('pharaonic clothing flag survives', back.visual!.appearances![0].pharaonic===true);
ok('real robe colour published', typeof back.visual!.appearances![0].robe==='number');
setKingdomTerrainSeed(12345);
let maxAbs=0; for(let x=-55;x<=55;x+=5)for(let z=-55;z<=55;z+=5)maxAbs=Math.max(maxAbs,Math.abs(neighbourPatchHeightAt(x,z,[],3,[])+0.06));
ok('kingdom interior level (no relief burying buildings)', maxAbs<0.01);
const seaH=neighbourPatchHeightAt(45-45,45-45,[],0,[{x:45,z:45}]);
ok('sea basin still dips', seaH<-0.3);
console.log(`${pass}/${pass+fail}`); if(fail)process.exit(1);
