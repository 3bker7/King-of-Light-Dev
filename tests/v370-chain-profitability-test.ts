// V3.70 — profitability of each chain (ChatGPT summary): a signal
// must not father a project whose chain loses money at live prices.
// Margin per cycle = output wholesale value - input wholesale value
// (recipe amounts x live prices); a downstream theme with a
// non-positive margin is gated to its upstream (the input is dear
// because the upstream is scarce), exactly like the balance gate.
// Run: bun tests/v370-chain-profitability-test.ts
import { chainMarginSilver, computeBusinessSignals } from '../src/game/businessSignals';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
import { BASE_BUY_PRICES } from '../src/game/constants';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

check('mill margin at anchors = 2*flour - 2*wheat > 0',
  chainMarginSilver('mill') === 2 * BASE_BUY_PRICES.flour - 2 * BASE_BUY_PRICES.wheat,
  String(chainMarginSilver('mill')));
check('bakery margin at anchors = 2*bread - flour > 0',
  chainMarginSilver('bakery') === 2 * BASE_BUY_PRICES.bread - BASE_BUY_PRICES.flour);
check('weaver margin is the thin one at anchors',
  chainMarginSilver('weaver') > 0 && chainMarginSilver('weaver') < chainMarginSilver('bakery'),
  String(chainMarginSilver('weaver')));
{
  // Live prices invert the weaver: cotton dear, cloth cheap.
  const prices: any = { ...BASE_BUY_PRICES, cotton: 30, flax: 28, cloth: 10 };
  check('inverted live prices make weaver margin negative',
    chainMarginSilver('weaver', prices) < 0, String(chainMarginSilver('weaver', prices)));
}
{
  // Signal integration: unmet food names bakery, but flour so dear
  // that baking loses money -> signal redirects upstream to mill.
  let id = 0;
  const cube = (themeId: string | null) => ({
    id: id++, row: 0, col: id, owner: 'player', themeId, secondThemeId: null,
    privateOwnerId: null, isRocky: false,
  } as any);
  const cubes = [cube('wheat_farm'), cube('wheat_farm'), cube('mill'), cube('bakery')];
  const wh = new Proxy({ flour: 50 }, { get: (t, k) => (t as any)[k] ?? 0 }) as any;
  const stats: any = { ...createZeroLastMonthStats(), unmetFood: 10, stalledChainSlots: [] };
  const prices: any = { ...BASE_BUY_PRICES, flour: 60, bread: 20 };
  const signals = computeBusinessSignals({
    cubes, chains: createEmptyChainState(), warehouse: wh,
    citizens: [], totalMonths: 60, lastMonthStats: stats,
    staffedSlots: new Set(), prices,
  } as any);
  check('loss-making bakery signal redirected upstream',
    signals.length > 0 && signals.every((s) => s.themeId !== 'bakery'),
    JSON.stringify(signals.map((s) => s.themeId)));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
