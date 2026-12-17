// V3.696: demolishing a chain building cleared its shelf store
// outright (V3.694), destroying the goods — but the chain tick's
// demolition law (chains.ts step 0) returns a vanished slot's
// stock to the central warehouse: "goods are never silently
// destroyed", only prepared meal/drink spoil as a ledgered loss.
// The demolish action must follow the same law immediately, so
// the player sees the goods back in the warehouse, not gone.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { makeSlotKey } from '../src/game/production';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.696', parseFloat(GAME_VERSION.slice(1)) >= 3.696, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const key0 = makeSlotKey(plot.id, 0);
const key1 = makeSlotKey(plot.id, 1);
const fullStore = (over: any) => {
  const base: any = {};
  for (const k of Object.keys(fresh.chains.stores[key0] ?? {})) base[k] = 0;
  return { ...base, meal: 0, drink: 0, ...over };
};
const mk = (themeId: string, secondThemeId: string | null, stores: any) => ({
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, degraded: false, privateOwnerId: null } : c),
  chains: { ...fresh.chains, stores, progress: {} },
  warehouse: { ...fresh.warehouse, bread: 5, flour: 3 },
});

// 1) Demolish the only shop: shelf goods return to the warehouse.
let st = act(mk('shop', null, { [key0]: fullStore({ bread: 20, flour: 4, meal: 3, drink: 2 }) }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('demolished shop store cleared', !(key0 in st.chains.stores),
  JSON.stringify(st.chains.stores));
ok('bread returned to warehouse 5+20', st.warehouse.bread === 25,
  String(st.warehouse.bread));
ok('flour returned to warehouse 3+4', st.warehouse.flour === 7,
  String(st.warehouse.flour));
ok('meal spoils ledgered, not returned',
  st.chains.totals.mealsDiscarded === fresh.chains.totals.mealsDiscarded + 3,
  String(st.chains.totals.mealsDiscarded));
ok('drink spoils ledgered, not returned',
  st.chains.totals.drinksDiscarded === fresh.chains.totals.drinksDiscarded + 2,
  String(st.chains.totals.drinksDiscarded));

// 2) Both slots shops, demolish slot 0: only demolished goods
//    return; promoted shop keeps its own shelf untouched.
st = act(mk('shop', 'shop', {
  [key0]: fullStore({ bread: 20 }), [key1]: fullStore({ bread: 7 }),
}), { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('promoted shop keeps its own 7', st.chains.stores[key0]?.bread === 7,
  JSON.stringify(st.chains.stores));
ok('demolished slot bread returned 5+20', st.warehouse.bread === 25,
  String(st.warehouse.bread));

// 3) Demolish second-slot shop: its goods return, slot 0 stays.
st = act(mk('shop', 'shop', {
  [key0]: fullStore({ bread: 9 }), [key1]: fullStore({ bread: 6 }),
}), { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('slot0 shop store stays 9', st.chains.stores[key0]?.bread === 9,
  JSON.stringify(st.chains.stores));
ok('slot1 bread returned 5+6', st.warehouse.bread === 11,
  String(st.warehouse.bread));

// Control: demolishing a farm elsewhere returns nothing and
// keeps the shop shelf + warehouse exactly as they were.
const farm = fresh.cubes.find((c: any) => c.themeId === 'farm' && c.id !== plot.id);
st = act(mk('shop', null, { [key0]: fullStore({ bread: 12 }) }),
  { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
ok('farm demolish keeps shop store', st.chains.stores[key0]?.bread === 12,
  JSON.stringify(st.chains.stores));
ok('farm demolish warehouse unchanged', st.warehouse.bread === 5,
  String(st.warehouse.bread));

console.log(fails ? `${fails} FAIL` : 'v3696 ok');
if (fails) process.exit(1);
