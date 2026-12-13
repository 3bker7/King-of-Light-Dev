// V3.139 broker-margin law. Measured seed11 no-tax V3.138: wheat
// seed purchases 43.285 gold > wheat sales 42.165 gold, yet the
// live-mid margin law read the cycle profitable — the owner sells
// output at the broker BID and buys input at the broker ASK, so
// mid-price valuation overstates every cycle by the spread.
// Fix: chainCycleLossMaking values output at bid, input at ask
// (neutral quote). No price change, no subsidy, no minted money.
import { brokerSidePrice, chainCycleLossMaking } from '../src/game/chains';
import { BASE_BUY_PRICES } from '../src/game/constants';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
check('bid below mid', brokerSidePrice('wheat', 10, 'bid') < 10);
check('ask above mid', brokerSidePrice('seeds', 10, 'ask') > 10);
check('unpriced stays zero', brokerSidePrice('drink', 0, 'bid') === 0);
// Wheat: 3 wheat out vs 1 seed in. At mid wheat 3.5 / seeds 10
// the old law read 10.5 > 10 profitable; at broker sides the
// bid/ask spread erases it (10.5 <= 10.5) and the cycle pauses.
const prices = { ...BASE_BUY_PRICES, wheat: 3.5, seeds: 10 };
check('mid basis still reads wheat profitable', !chainCycleLossMaking('wheat_farm', prices));
check('broker basis blocks new seed buys', chainCycleLossMaking('wheat_farm', prices, 'broker'));
check('genesis wheat still runs', !chainCycleLossMaking('wheat_farm', { ...BASE_BUY_PRICES }));
check('genesis bakery still runs', !chainCycleLossMaking('bakery', { ...BASE_BUY_PRICES }));
check('bakery flour24.5 bread8 still pauses', chainCycleLossMaking('bakery', { ...BASE_BUY_PRICES, flour: 24.5, bread: 8 }));
check('unpriced output never pauses', !chainCycleLossMaking('cafe', { ...BASE_BUY_PRICES, crops: 400 }));
console.log(`v3139 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
