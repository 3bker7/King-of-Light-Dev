// V3.694: demolishing a chain building (shop/bakery/warehouse...)
// left its shelf store + cycle progress orphaned under the slot
// key — rebuilding on the slot resurrected the goods free.
// Promoting a second-slot building to slot 0 stranded its store
// under the old key, so the standing building read empty (or
// inherited the demolished building's goods). Same law as the
// clinic stock V3.693: store follows the standing building only.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { makeSlotKey } from '../src/game/production';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.694', parseFloat(GAME_VERSION.slice(1)) >= 3.694, GAME_VERSION);

const T = Date.UTC(2026, 11, 17, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'house');
ok('owned plot present', !!plot);
const key0 = makeSlotKey(plot.id, 0);
const key1 = makeSlotKey(plot.id, 1);
const mk = (themeId: string, secondThemeId: string | null, stores: any, progress: any = {}) => ({
  ...fresh, toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === plot.id
    ? { ...c, themeId, secondThemeId, degraded: false, privateOwnerId: null } : c),
  chains: { ...fresh.chains, stores, progress },
});

// 1) Demolish the only shop: shelf + progress must not stay behind.
let st = act(mk('shop', null, { [key0]: { bread: 20 } }, { [key0]: 40 }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('shop demolished', st.cubes[plot.id].themeId !== 'shop');
ok('demolished shop store cleared', !(key0 in st.chains.stores),
  JSON.stringify(st.chains.stores));
ok('demolished shop progress cleared', !(key0 in st.chains.progress),
  JSON.stringify(st.chains.progress));

// 2) Demolish slot 0, second-slot shop promoted: store follows it.
st = act(mk('farm', 'shop', { [key1]: { bread: 15 } }, { [key1]: 25 }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('shop promoted to slot 0', st.cubes[plot.id].themeId === 'shop'
  && st.cubes[plot.id].secondThemeId === null);
ok('promoted shop keeps its store', st.chains.stores[key0]?.bread === 15,
  JSON.stringify(st.chains.stores));
ok('promoted shop keeps its progress', st.chains.progress[key0] === 25,
  JSON.stringify(st.chains.progress));
ok('no store stranded under old key', !(key1 in st.chains.stores),
  JSON.stringify(st.chains.stores));

// 3) Both slots shops, demolish slot 0: promoted keeps ONLY its own.
st = act(mk('shop', 'shop', { [key0]: { bread: 20 }, [key1]: { bread: 7 } }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
ok('promoted shop store is its own 7', st.chains.stores[key0]?.bread === 7,
  JSON.stringify(st.chains.stores));

// Control: demolishing a farm elsewhere keeps the shop store intact.
const farm = fresh.cubes.find((c: any) => c.themeId === 'farm' && c.id !== plot.id);
st = act(mk('shop', null, { [key0]: { bread: 12 } }),
  { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
ok('farm demolish keeps shop store', st.chains.stores[key0]?.bread === 12,
  JSON.stringify(st.chains.stores));

// Control: demolishing second-slot shop clears only its store.
st = act(mk('shop', 'shop', { [key0]: { bread: 9 }, [key1]: { bread: 6 } }),
  { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 1 });
ok('slot0 shop store stays', st.chains.stores[key0]?.bread === 9,
  JSON.stringify(st.chains.stores));
ok('slot1 shop store cleared', !(key1 in st.chains.stores),
  JSON.stringify(st.chains.stores));

console.log(fails ? `${fails} FAIL` : 'v3694 ok');
if (fails) process.exit(1);
