// V3.119 material path founding (احمد): prevent similarity through
// changes and player effects that change their path — decisions and
// performance tuned as different paths, equal strength different
// kind (swordsman/mage/warrior), same in economic performance.
// Measured root: composition similarity ~94% because genesis
// buildings dominate shares AND every kingdom founded in the same
// deterministic order (shop->wheat->mill); within-class path
// tie-breaks (V3.118) never changed WHAT was founded. Gemini paths
// model example 14.9% inspected: an example, not proof, not linked.
import { computeBusinessSignals, THEME_PATH } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`);
};

const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const base = {
  cubes: s.cubes, chains: createEmptyChainState(), warehouse: s.warehouse,
  citizens: s.citizens, totalMonths: 6,
  lastMonthStats: createZeroLastMonthStats(), staffedSlots: new Set<string>(),
};
const craft = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.1, craft: 0.8, trade: 0.1 } });
const sust = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.8, craft: 0.1, trade: 0.1 } });
const trade = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.1, craft: 0.1, trade: 0.8 } });
const none = computeBusinessSignals(base);
check('signals exist', craft.length > 0 && sust.length > 0 && trade.length > 0,
  `${craft.map(x=>x.themeId)} / ${sust.map(x=>x.themeId)} / ${trade.map(x=>x.themeId)}`);
// Protected: missing broker first whatever the path.
check('missing-shop broker still first in every path',
  [craft, sust, trade, none].every(a => a[0]?.themeId === 'shop'),
  `${craft[0]?.themeId} ${sust[0]?.themeId} ${trade[0]?.themeId} ${none[0]?.themeId}`);
// Material divergence: order after broker differs by path, or the
// second signal's family matches the dominant path.
const secondFam = (a: typeof craft) => a[1] ? THEME_PATH[a[1].themeId] : undefined;
check('second founding signal follows dominant path family (craft or sustenance)',
  secondFam(craft) === 'craft' || secondFam(sust) === 'sustenance',
  `craft2=${craft[1]?.themeId} sust2=${sust[1]?.themeId} trade2=${trade[1]?.themeId}`);
check('founding order differs across paths (not one deterministic order)',
  JSON.stringify(craft.map(x=>x.themeId)) !== JSON.stringify(sust.map(x=>x.themeId))
  || JSON.stringify(craft.map(x=>x.themeId)) !== JSON.stringify(trade.map(x=>x.themeId)),
  `${craft.map(x=>x.themeId)} vs ${sust.map(x=>x.themeId)} vs ${trade.map(x=>x.themeId)}`);
// Deterministic + no path = old order preserved shape.
const again = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.1, craft: 0.8, trade: 0.1 } });
check('path founding deterministic',
  JSON.stringify(again.map(x=>x.themeId)) === JSON.stringify(craft.map(x=>x.themeId)));
// Unmet food is starvation, never beaten by path preference.
const hungry = computeBusinessSignals({
  ...base,
  lastMonthStats: { ...createZeroLastMonthStats(), unmetFood: 5 },
  pathShares: { sustenance: 0.05, craft: 0.9, trade: 0.05 },
});
check('unmet-food signal present and ahead of craft preference',
  hungry.some(x => x.source === 'unmet_demand')
  && hungry.findIndex(x => x.source === 'unmet_demand') <= 1,
  `${hungry.map(x=>x.themeId+':'+x.source)}`);
// Equal strength: deviation budget zero-sum across families.
check('theme families cover all three paths',
  ['sustenance','craft','trade'].every(f => Object.values(THEME_PATH).includes(f as never)));
console.log(`v3119: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
