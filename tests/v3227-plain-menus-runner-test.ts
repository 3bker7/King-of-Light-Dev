import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(c:boolean,n:string)=>{c?pass++:(fail++,console.log('FAIL',n));};
const read=(f:string)=>readFileSync(f,'utf8');
ok(read('src/components/WorldMapOverlay.tsx').includes('مفيش مملكة بالاسم ده.'),'plain kingdom search');
ok(!read('src/components/BuildDock.tsx').includes('مكعب بحر'),'no cube word bridge');
ok(!read('src/components/ProvincePanel.tsx').includes('مكعب من القصر'),'no cube word distance');
ok(!read('src/components/SharedWorldOverlay.tsx').includes('المزامنة'),'no sync word');
ok(read('scripts/run-tests.mjs').includes('printedFailure'),'runner printed failure gate');
console.log(`v3227 ${pass}/${pass+fail}`); if(fail)process.exit(1);
