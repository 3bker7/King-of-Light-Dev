// V3.183 alternative income seats: trade-dominant kingdom with
// stocked crops + standing broker names cotton_farm (wheat's exact
// 2 seats / 10 wage) for income-gap unmet food; true shortage,
// sustenance path, and standing chain links keep wheat/mill.
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
import { THEMES, WAGE_BY_THEME } from '../src/game/constants';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const mk = (themes: string[]) => {
  const cubes = s.cubes.map((c) => ({ ...c }));
  const empty = cubes.filter((c) => c.owner === 'player' && c.themeId !== 'palace' && c.themeId !== 'mosque');
  empty.forEach((c) => { c.themeId = null as never; c.secondThemeId = null as never; });
  themes.forEach((t, i) => { if (empty[i]) empty[i].themeId = t as never; });
  return cubes;
};
const citizens = s.citizens.map((c) => ({ ...c, jobCubeId: 0, cvFiled: false }));
const run = (themes: string[], pathShares: any, wh: any = {}) => computeBusinessSignals({
  cubes: mk(themes), chains: createEmptyChainState(),
  warehouse: { ...s.warehouse, crops: 100, wheat: 50, flour: 0, bread: 0, ...wh },
  citizens, totalMonths: 6, staffedSlots: new Set<string>(), prices: s.prices, pathShares,
  lastMonthStats: { ...createZeroLastMonthStats(), unmetFood: 5 },
});
const trade = { sustenance: 0.27, craft: 0.27, trade: 0.46 };
const sust = { sustenance: 0.46, craft: 0.27, trade: 0.27 };
check('cotton seats/wage exactly wheat seats/wage',
  THEMES.cotton_farm.workers === THEMES.wheat_farm.workers
  && WAGE_BY_THEME.cotton_farm === WAGE_BY_THEME.wheat_farm);
const alt = run(['shop', 'flax_farm'], trade);
check('trade+shop+crops names cotton income seats',
  alt.some((x) => x.themeId === 'cotton_farm' && x.source === 'unmet_demand'),
  alt.map((x) => x.themeId).join(','));
check('sustenance kingdom keeps mill/wheat chain',
  run(['shop', 'flax_farm'], sust).some((x) => x.themeId === 'mill' || x.themeId === 'wheat_farm'));
check('no broker -> no income alternative',
  !run(['flax_farm'], trade).some((x) => x.themeId === 'cotton_farm' && x.source === 'unmet_demand'));
check('no crops stocked -> true shortage, no cotton',
  !run(['shop', 'flax_farm'], trade, { crops: 0 }).some((x) => x.themeId === 'cotton_farm' && x.source === 'unmet_demand'));
check('standing mill completes chain, no cotton swap',
  !run(['shop', 'mill'], trade).some((x) => x.themeId === 'cotton_farm' && x.source === 'unmet_demand'));
console.log(`v3183-income-seats: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
