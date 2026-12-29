
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3068', Number(GAME_VERSION.replace('V3.',''))>=3068, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33068-night-map-identity-test.ts'"));
const night=evaluateSkyState(0), noon=evaluateSkyState(12*3600), dawn=evaluateSkyState(5.75*3600), dusk=evaluateSkyState(18.25*3600);
// Owned land night brightness: ownedTint x brick x terrainTintRgb
const owned=[0xe2/255*0xe8/255*night.terrainTintRgb.r,0xc4/255*0xd8/255*night.terrainTintRgb.g,0x91/255*0xc0/255*night.terrainTintRgb.b];
const lum=0.2126*owned[0]+0.7152*owned[1]+0.0722*owned[2];
ok('owned land readable moonlit not black', lum>=0.16, String(lum));
ok('night still night', night.darkness===1 && night.terrainTintRgb.r<0.65);
ok('warm sand hue kept r>=b', night.terrainTintRgb.r>=night.terrainTintRgb.b);
ok('noon unchanged tint', noon.terrainTintRgb.r===1 && noon.exposure===1.08);
ok('dawn dusk distinct', dawn.sunColorHex!==dusk.sunColorHex);
ok('lamp glow full night', night.lampGlow===1);
const eng=readFileSync('src/world3d/WorldEngine.ts','utf8');
ok('desert identity palette blend', eng.includes('desert identity'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
