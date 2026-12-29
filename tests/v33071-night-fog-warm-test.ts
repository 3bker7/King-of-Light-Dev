import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3071', Number(GAME_VERSION.replace('V3.',''))>=3071, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33071-night-fog-warm-test.ts'"));
for(const h of [21,23,0,3]){
  const s=evaluateSkyState(h*3600);
  const r=(s.fogColorHex>>16)&255,g=(s.fogColorHex>>8)&255,b=s.fogColorHex&255;
  const lum=(0.2126*r+0.7152*g+0.0722*b)/255;
  ok(`night fog warm desert ${h}h r>=b`, r>=b, `${r},${g},${b}`);
  ok(`night fog readable ${h}h`, lum>=0.22, String(lum));
  ok(`lamp full ${h}h`, s.lampGlow===1);
  ok(`terrain warm ${h}h`, s.terrainTintRgb.r>=s.terrainTintRgb.b);
}
const noon=evaluateSkyState(12*3600);
ok('noon unchanged', noon.terrainTintRgb.r===1&&noon.exposure===1.08);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
