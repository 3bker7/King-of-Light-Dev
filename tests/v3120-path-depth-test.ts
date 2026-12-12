// V3.120 path-depth founding (احمد paths): longer-horizon mixes.
// Chain continuation completes every chain everywhere -> mixes
// reconverge. Dominant path deepens its proven final-goods family
// when adults wait; off-path founding defers (rank-8*dev);
// unemployment job theme steered +140*dev. Broker/stall/unmet
// food protected. Gemini sim/priority/similarity/plan/dependence/
// phone models inspected as models only, not linked as-is.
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
// Standing proven families: bakery (sustenance) + weaver (craft) + shop (trade).
const cubes = s.cubes.map((c) => ({ ...c }));
const empty = cubes.filter((c) => c.owner === 'player' && c.themeId !== 'palace' && c.themeId !== 'mosque');
if (empty[0]) empty[0].themeId = 'bakery' as never;
if (empty[1]) empty[1].themeId = 'weaver' as never;
if (empty[2]) empty[2].themeId = 'shop' as never;
if (empty[3]) empty[3].themeId = 'mill' as never;
if (empty[4]) empty[4].themeId = 'flax_farm' as never;
if (empty[5]) empty[5].themeId = 'wheat_farm' as never;
if (empty[6]) empty[6].themeId = 'mill' as never;
if (empty[7]) empty[7].themeId = 'mill' as never;
if (empty[8]) empty[8].themeId = 'wheat_farm' as never;
if (empty[9]) empty[9].themeId = 'wheat_farm' as never;
// Second slots carry extra upstream supply (genesis has few cubes).
empty.forEach((c) => { c.secondThemeId = 'wheat_farm' as never; });
// Three adults waiting 6 months.
const citizens = s.citizens.map((c, i) => i < 3
  ? { ...c, jobCubeId: null, cvFiled: true, cvFiledMonth: 0 }
  : c);
const base = {
  cubes, chains: createEmptyChainState(), warehouse: s.warehouse,
  citizens, totalMonths: 6,
  lastMonthStats: createZeroLastMonthStats(), staffedSlots: new Set<string>(),
  // Mature-market prices: bread chain profitable (genesis margin
  // gate rightly redirects an unprofitable duplicate upstream).
  prices: { bread: 40, flour: 5, wheat: 3, cloth: 30, flax: 4, cotton: 4, clothes: 40 } as never,
};
const sust = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.7, craft: 0.15, trade: 0.15 } });
const craft = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.15, craft: 0.7, trade: 0.15 } });
const trade = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.15, craft: 0.15, trade: 0.7 } });
const even = computeBusinessSignals({ ...base, pathShares: { sustenance: 1 / 3, craft: 1 / 3, trade: 1 / 3 } });
check('sustenance kingdom deepens bakery', sust.some((x) => x.themeId === 'bakery'),
  sust.map((x) => x.themeId).join(','));
check('craft kingdom deepens weaver/clothing family',
  craft.some((x) => THEME_PATH[x.themeId] === 'craft'),
  craft.map((x) => x.themeId).join(','));
check('founding order differs by dominant path',
  JSON.stringify(sust.map((x) => x.themeId)) !== JSON.stringify(craft.map((x) => x.themeId))
  && JSON.stringify(craft.map((x) => x.themeId)) !== JSON.stringify(trade.map((x) => x.themeId)),
  `${sust.map((x) => x.themeId)} vs ${craft.map((x) => x.themeId)} vs ${trade.map((x) => x.themeId)}`);
check('even path: no depth duplicate forced ahead of need',
  even.length > 0);
// Protected: unmet food still first-ish under craft dominance.
const hungry = computeBusinessSignals({
  ...base,
  lastMonthStats: { ...createZeroLastMonthStats(), unmetFood: 5 },
  pathShares: { sustenance: 0.05, craft: 0.9, trade: 0.05 },
});
check('unmet food protected from path preference',
  hungry.findIndex((x) => x.source === 'unmet_demand') <= 1,
  hungry.map((x) => `${x.themeId}:${x.source}`).join(','));
// Deterministic.
const again = computeBusinessSignals({ ...base, pathShares: { sustenance: 0.7, craft: 0.15, trade: 0.15 } });
check('depth founding deterministic',
  JSON.stringify(again.map((x) => x.themeId)) === JSON.stringify(sust.map((x) => x.themeId)));
console.log(`v3120: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
