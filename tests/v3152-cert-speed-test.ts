// V3.152 cert speed: cubeLookup direct dense-id read + per-tick
// slot-theme cache, exact-preserving (seed11 welfare fingerprint
// unchanged). Non-dense layouts fall back to Map semantics.
import { cubeLookup } from '../src/game/chains';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const dense=[{id:0},{id:1},{id:2}] as never[];
const look=cubeLookup(dense as never);
check('dense hit',look.get(1)===(dense[1] as never));
check('dense miss undefined',look.get(9)===undefined);
check('negative miss undefined',look.get(-1)===undefined);
const sparse=[{id:5},{id:2}] as never[];
const look2=cubeLookup(sparse as never);
check('sparse fallback hit',look2.get(2)===(sparse[1] as never)&&look2.get(5)===(sparse[0] as never));
check('sparse miss undefined',look2.get(0)===undefined);
console.log(`v3152 ${pass}/${pass+fail}`);if(fail)process.exit(1);
