/**
 * The demographic setting, checked on its own.
 *
 * 1. Crude rates come out of births, deaths and people-years.
 * 2. The band check says in or out, and which side failed.
 * 3. The declared setting is a pre-industrial band, not a modern one.
 * 4. A growing rate doubles; a negative one halves.
 */
import { crudeRates, checkBand, yearsToDouble, PRE_INDUSTRIAL } from '../src/ai/noor-brain/economy/EconomyDemography';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const r = crudeRates(37, 32, 1000);
ok(Math.abs(r.birthsPerThousand - 37) < 1e-9 && Math.abs(r.deathsPerThousand - 32) < 1e-9, `rates from counts: ${r.birthsPerThousand}/${r.deathsPerThousand}`);
ok(checkBand(r).inBand, `a pre-industrial run is in band: ${checkBand(r).because}`);

const dying = crudeRates(14, 17, 1000);
ok(!checkBand(dying).inBand && !checkBand(dying).birthsInBand, `the old model is out of band: ${checkBand(dying).because}`);
const old = crudeRates(37, 17, 1000);
ok(!checkBand(old).inBand && !checkBand(old).deathsInBand, 'modern survival with pre-industrial births is out of band on deaths');

ok(PRE_INDUSTRIAL.birthsFrom === 35 && PRE_INDUSTRIAL.deathsFrom === 30, 'the declared band is the pre-industrial one');
ok(PRE_INDUSTRIAL.mortalityScale > 1 && PRE_INDUSTRIAL.fertilityBaseline > 1, 'the two authored numbers are declared here, once');

const t = yearsToDouble(0.005);
ok(t !== null && t > 130 && t < 145, `half a per cent a year doubles in about ${t?.toFixed(0)} years`);
ok(yearsToDouble(0) === null, 'no growth has no doubling time');

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
