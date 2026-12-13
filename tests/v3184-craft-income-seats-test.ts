// V3.184 craft alternative income seats: craft-dominant kingdom
// with stocked crops + standing broker names sheep_pasture
// (wheat's exact 2 seats / 10 wage, wool -> weaver) for
// income-gap unmet food; trade keeps cotton, sustenance keeps
// wheat chain, true shortage keeps wheat/mill.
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
const craft = { sustenance: 0.27, craft: 0.46, trade: 0.27 };
const trade = { sustenance: 0.27, craft: 0.27, trade: 0.46 };
const sust = { sustenance: 0.46, craft: 0.27, trade: 0.27 };
const flat = { sustenance: 1 / 3, craft: 1 / 3, trade: 1 / 3 };
check('sheep seats/wage exactly wheat seats/wage',
  THEMES.sheep_pasture.workers === THEMES.wheat_farm.workers
  && WAGE_BY_THEME.sheep_pasture === WAGE_BY_THEME.wheat_farm);
const alt = run(['shop', 'weaver'], craft);
check('craft+shop+crops names sheep income seats',
  alt.some((x) => x.themeId === 'sheep_pasture' && x.source === 'unmet_demand'),
  alt.map((x) => x.themeId).join(','));
check('craft does not copy wheat chain for income gap',
  !alt.some((x) => (x.themeId === 'wheat_farm' || x.themeId === 'mill') && x.source === 'unmet_demand'));
check('trade still names cotton (V3.183 unchanged)',
  run(['shop', 'flax_farm'], trade).some((x) => x.themeId === 'cotton_farm' && x.source === 'unmet_demand'));
check('sustenance keeps mill/wheat chain',
  run(['shop', 'weaver'], sust).some((x) => x.themeId === 'mill' || x.themeId === 'wheat_farm'));
check('no material dominance -> no income alternative',
  !run(['shop', 'weaver'], flat).some((x) => x.themeId === 'sheep_pasture' && x.source === 'unmet_demand'));
check('no broker -> no sheep alternative',
  !run(['weaver'], craft).some((x) => x.themeId === 'sheep_pasture' && x.source === 'unmet_demand'));
check('no crops stocked -> true shortage, no sheep',
  !run(['shop', 'weaver'], craft, { crops: 0 }).some((x) => x.themeId === 'sheep_pasture' && x.source === 'unmet_demand'));
check('standing mill completes chain, no sheep swap',
  !run(['shop', 'mill'], craft).some((x) => x.themeId === 'sheep_pasture' && x.source === 'unmet_demand'));
console.log(`v3184-craft-income-seats: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
