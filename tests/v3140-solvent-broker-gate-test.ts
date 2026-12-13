// V3.140 solvent-owner broker-gate exemption. Measured seed11:
// V3.139 gate cut welfare employment 100 -> 86.67% (seats 15->13)
// while restoring no-tax poverty; actual-stock ask variants
// worsened poverty/similarity and were rejected. Exemption:
// same-owner internal leg (no spread paid), or owner purse >=
// two months of filled-crew wage bill (settlement still spends
// only above the one-month float, V3.112).
import { brokerBuyGateExempt, brokerSidePrice, chainCycleLossMaking } from '../src/game/chains';
import { BASE_BUY_PRICES } from '../src/game/constants';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
check('same owner exempt even when broke', brokerBuyGateExempt(true, 0, 28));
check('exactly two wage months exempt', brokerBuyGateExempt(false, 5600, 28));
check('one copper below two months not exempt', !brokerBuyGateExempt(false, 5599, 28));
check('no filled crew -> no solvent exemption', !brokerBuyGateExempt(false, 100000, 0));
check('broke owner not exempt', !brokerBuyGateExempt(false, 312, 28));
// Actual-quote pricing stays truthful for orders: glut ask below
// neutral ask below scarce ask; unpriced stays zero.
const glut = brokerSidePrice('seeds', 10, 'ask', { stock: 100, capacity: 100, competitors: 1 });
const neutral = brokerSidePrice('seeds', 10, 'ask');
const scarce = brokerSidePrice('seeds', 10, 'ask', { stock: 0, capacity: 100, competitors: 1 });
check('glut ask < neutral ask < scarce ask', glut < neutral && neutral < scarce, `${glut}/${neutral}/${scarce}`);
check('unpriced actual quote stays zero', brokerSidePrice('drink', 0, 'ask', { stock: 5, capacity: 10, competitors: 0 }) === 0);
// Mid law still binds exempt owners (bakery flour24.5 bread8).
check('mid-loss cycle still blocked for exempt owner',
  chainCycleLossMaking('bakery', { ...BASE_BUY_PRICES, flour: 24.5, bread: 8 }));
console.log(`v3140 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
