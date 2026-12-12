// V3.121 retail-split root: seller receives full retail price.
// Measured seed11 no-tax: 30% palace confiscation paid broker 70%
// of live price while bid ~87% -> guaranteed loss, shop died m18,
// citizen wealth 514->302 vs treasury 5902, founder gate 49 > 46.
// Taxation = declared wage/business tax policy only.
import { retailSellerShare } from '../src/game/spending';
import { brokerQuote } from '../src/game/liveBourse';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`);
};
check('seller receives full price', retailSellerShare(100) === 100);
check('zero stays zero', retailSellerShare(0) === 0);
check('negative forged bounded', retailSellerShare(-5) === 0);
check('fractional silver exact', retailSellerShare(10.5) === 10.5);
const q = brokerQuote({ resource: 'bread', midSilver: 10, stock: 5, capacity: 20, cashSilver: 10000, competitors: 0, reputation: 50 } as never);
check('broker bid below mid, retail full price covers bid (margin exists)',
  q.bidSilver < 10 && retailSellerShare(10) > q.bidSilver, `bid ${q.bidSilver}`);
check('old 70% share was below bid (root reproduced)',
  Math.floor(10 * 0.7 * 2) / 2 < q.bidSilver, `bid ${q.bidSilver}`);
console.log(`v3121 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
