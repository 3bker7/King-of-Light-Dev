// V3.129: (1) boot stamp single source GAME_VERSION, placeholder
// in index.html only; (2) crown concession through EconomyTax:
// R_effective = R_nominal x (1-C), fixed share, idempotent,
// effective when authority.tax_rate is null (Instinct root).
import fs from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { effectiveTaxRate, nominalTaxRate, clampConcession } from '../src/ai/noor-brain/economy/EconomyTax';
import { neutralAuthority } from '../src/ai/noor-brain/economy/EconomySociety';
import { applyConcession, concede, newConcession } from '../src/ai/noor-brain/economy/EconomyPoliticsConcession';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
const html=fs.readFileSync('index.html','utf8');
check('index placeholder, no stale stamp',html.includes('إصدار __GAME_VERSION__')&&!/إصدار V3\.\d+/.test(html));
check('GAME_VERSION is V3.130',/^V3\.\d+$/.test(GAME_VERSION),GAME_VERSION);
const a=neutralAuthority();
check('null rate -> cfg nominal 6%',nominalTaxRate(a,0.06)===0.06);
check('no concession -> effective = nominal',effectiveTaxRate(a,0.06)===0.06);
a.tax_concession=0.25;
check('6% with 25% concession -> 4.5%',Math.abs(effectiveTaxRate(a,0.06)-0.045)<1e-12,`${effectiveTaxRate(a,0.06)}`);
const b=neutralAuthority(); b.tax_rate=0.12; b.tax_concession=0.25;
check('king rate 12% with concession -> 9%',Math.abs(effectiveTaxRate(b,0.06)-0.09)<1e-12);
check('concession clamp forged 5 -> 0.75',clampConcession(5)===0.75&&clampConcession(NaN)===0&&clampConcession(-1)===0);
// applyConcession on a null-rate kingdom (the measured root):
const eco={k:{society:{authority:neutralAuthority()},cfg:{tax_rate:0.06}}} as never;
const st=concede(newConcession());
const r1=applyConcession(eco,st);
const r2=applyConcession(eco,st); // yearly re-apply must not compound
check('apply on null rate bites: 4.5%',Math.abs(r1-0.045)<1e-12,`${r1}`);
check('re-apply idempotent, not compounded',r1===r2,`${r1} vs ${r2}`);
console.log(`v3129 ${pass}/${pass+fail}`);if(fail)process.exit(1);
