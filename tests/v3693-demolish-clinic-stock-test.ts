// V3.693: demolishing a clinic left its medicine stock orphaned
// under the slot key — the advisor still counted it as usable
// medicine, and rebuilding a clinic on the slot resurrected it.
// Promoting a second-slot clinic to slot 0 (demolishing slot 0)
// also stranded its stock under the old key, so the standing
// clinic read empty. Stock now follows the standing clinic only.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { advisorMedicineStockTotal } from '../src/game/advisor';
import { clinicSlotKey, getClinicPanelView } from '../src/game/health';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.693', parseFloat(GAME_VERSION.slice(1)) >= 3.693, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const key0 = clinicSlotKey(plot.id, 0);
const key1 = clinicSlotKey(plot.id, 1);
const panelStock = (st: any, slot: 0 | 1) => getClinicPanelView({
  cubes: st.cubes, citizens: st.citizens, health: st.health,
  staffedSlots: new Set([clinicSlotKey(plot.id, slot)]),
  cubeId: plot.id, slot, totalMonths: st.totalMonths,
}).stock;
const mk = (themeId: string, secondThemeId: string | null, stock: any) => ({
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, degraded: false } : c),
  health: { clinicStock: stock, clinicLastMonth: { [key0]: { treated: 2, waiting: 1 } } },
});

// 1) Demolish the only clinic: its medicine must not stay counted.
let st = act(mk('clinic', null, { [key0]: 20 }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('clinic demolished', st.cubes[plot.id].themeId !== 'clinic');
ok('demolished clinic stock cleared', !(key0 in st.health.clinicStock),
  JSON.stringify(st.health.clinicStock));
ok('advisor counts no orphan medicine',
  advisorMedicineStockTotal(st.health.clinicStock) === 0,
  String(advisorMedicineStockTotal(st.health.clinicStock)));
ok('demolished clinic last-month cleared', !(key0 in st.health.clinicLastMonth));

// 2) Demolish slot 0, second-slot clinic promoted: stock follows it.
st = act(mk('farm', 'clinic', { [key1]: 15 }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('clinic promoted to slot 0', st.cubes[plot.id].themeId === 'clinic'
  && st.cubes[plot.id].secondThemeId === null);
ok('promoted clinic keeps its stock', panelStock(st, 0) === 15,
  String(panelStock(st, 0)));
ok('no stock stranded under old key', !(key1 in st.health.clinicStock),
  JSON.stringify(st.health.clinicStock));

// 3) Both slots clinics, demolish slot 0: promoted keeps ONLY its own.
st = act(mk('clinic', 'clinic', { [key0]: 20, [key1]: 7 }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('promoted clinic stock is its own 7', panelStock(st, 0) === 7,
  String(panelStock(st, 0)));

// Control: demolishing a farm elsewhere keeps clinic stock intact.
const farm = fresh.cubes.find((c: any) => c.themeId === 'farm' && c.id !== plot.id);
st = act(mk('clinic', null, { [key0]: 12 }),
  { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
ok('farm demolish keeps clinic stock', panelStock(st, 0) === 12,
  String(panelStock(st, 0)));

// Control: demolishing second-slot clinic clears only its stock.
st = act(mk('clinic', 'clinic', { [key0]: 9, [key1]: 6 }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('slot0 clinic stock stays', panelStock(st, 0) === 9, String(panelStock(st, 0)));
ok('slot1 clinic stock cleared', !(key1 in st.health.clinicStock),
  JSON.stringify(st.health.clinicStock));

console.log(fails ? `${fails} FAIL` : 'v3693 ok');
if (fails) process.exit(1);
