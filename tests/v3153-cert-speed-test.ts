// V3.153 cert speed: copy-on-write cubes in advanceChainTick.
// Unchanged cubes keep identity; a mutated cube is cloned once and
// the input cube is never written. Exact-preserving (seed11 welfare
// fingerprint 3a211cc6 before/after, ~59s -> ~54s).
import { advanceChainTick } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const s=createFreshGameState(1000000);
const res=advanceChainTick({cubes:s.cubes,warehouse:s.warehouse,chains:s.chains,population:s.population,citizens:undefined});
check('no chain mutation: every cube identical',res.cubes.every((c,i)=>c===s.cubes[i]));
const s2=createFreshGameState(1000000);
const empty=s2.cubes.find(c=>c.owner==='player'&&c.themeId===null&&c.secondThemeId===null)!;
empty.themeId='wheat_farm' as never; empty.builtAt=1; empty.shortage=null;
const before={...empty};
const res2=advanceChainTick({cubes:s2.cubes,warehouse:s2.warehouse,chains:s2.chains,population:30,citizens:undefined});
const out=res2.cubes.find(c=>c.id===empty.id)!;
check('mutated cube cloned or value-equal',out===empty||out.shortage!==before.shortage||out.progress!==before.progress);
check('input cube never written',empty.shortage===before.shortage&&empty.progress===before.progress);
check('other cubes identical',res2.cubes.every((c,i)=>c.id===empty.id||c===s2.cubes[i]));
console.log(`v3153 ${pass}/${pass+fail}`);if(fail)process.exit(1);
