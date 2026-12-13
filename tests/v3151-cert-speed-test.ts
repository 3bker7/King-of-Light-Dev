// V3.151 cert speed: storageUsage fast rows + slot-worker index,
// exact-preserving (seed11 welfare fingerprint unchanged, ~21%
// faster 12-month cell). Unknown goods ignored, non-positive
// quantities skipped — same law as before.
import { storageUsage, GOOD_PHYSICAL } from '../src/game/storageDistribution';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const stock={bread:3,coal:2,steel:1} as never;
const u=storageUsage(stock);
check('weight exact',u.weightGrams===3*GOOD_PHYSICAL.bread.weightGrams+2*GOOD_PHYSICAL.coal.weightGrams+GOOD_PHYSICAL.steel.weightGrams);
check('volume exact',u.volumeMl===3*GOOD_PHYSICAL.bread.volumeMl+2*GOOD_PHYSICAL.coal.volumeMl+GOOD_PHYSICAL.steel.volumeMl);
check('unknown ignored, negative skipped',storageUsage({bread:1,forged:99,coal:-5} as never).weightGrams===GOOD_PHYSICAL.bread.weightGrams);
check('empty zero',storageUsage({} as never).weightGrams===0);
console.log(`v3151 ${pass}/${pass+fail}`);if(fail)process.exit(1);
