// V3.541 — a degraded (unpaid-upkeep, stopped) food building
// produces nothing (production.ts returns early), yet
// foodSourceState counted it "working" while staffed, silencing
// the advisor food warning and dropping the stored warning line.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { foodSourceState, filterStaleAdvisorLines } from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.541', parseFloat(GAME_VERSION.slice(1)) >= 3.541, GAME_VERSION);

const s = createFreshGameState();
const farmIdx = s.cubes.findIndex((c) => c.owner === 'player' &&
  ['farm', 'wheat_farm', 'sea', 'orchard', 'pasture'].includes(c.themeId ?? ''));
ok('fresh kingdom has a food source', farmIdx >= 0);
const degraded = s.cubes.map((c, i) => i === farmIdx ? { ...c, degraded: true } : c);
const only = [degraded[farmIdx]];
const st = foodSourceState(only as never, 20, []);
ok('degraded food source exists but does not work', st.exists && !st.working, JSON.stringify(st));
ok('degraded food source is the idle remedy target', st.idleCubeId === only[0].id);
const healthy = foodSourceState([s.cubes[farmIdx]] as never, 20, []);
ok('healthy staffed food source still works', healthy.exists && healthy.working);
const line = { severity: 'high', textAr: 'لا مصدر طعام؛ المخزون 0 أيام — ابنِ مزرعة.', action: { type: 'none' } } as never;
ok('stale filter keeps food line beside degraded source',
  filterStaleAdvisorLines([line], only as never, 20, []).length === 1);
ok('stale filter drops food line beside working source',
  filterStaleAdvisorLines([line], [s.cubes[farmIdx]] as never, 20, []).length === 0);
console.log(fails ? `${fails} FAIL` : 'v3541 ok');
process.exit(fails ? 1 : 0);
