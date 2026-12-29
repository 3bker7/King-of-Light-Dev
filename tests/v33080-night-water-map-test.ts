import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3080', Number(GAME_VERSION.replace('V3.',''))>=3080, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33080-night-water-map-test.ts'"));
const night=evaluateSkyState(0), noon=evaluateSkyState(43200);
// owner night/map defects open: sea red channel 0.20 crushed
// merged water to black; original map identity needs readable sea
ok('night darkness full', night.darkness===1 && night.lampGlow===1);
ok('night water red floor readable', night.waterTintRgb.r>=0.36, String(night.waterTintRgb.r));
ok('night water still night', night.waterTintRgb.b<0.62 && night.waterTint<0.55);
ok('night terrain warm readable', night.terrainTintRgb.r>=0.5 && night.terrainTintRgb.r>night.terrainTintRgb.b);
ok('noon untouched', noon.terrainTintRgb.r===1 && noon.waterTintRgb.r===1);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
