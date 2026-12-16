// V3.397 — a successful building demolish answers by name.
// Proven by execution before the fix: demolishing the founding
// farm removed it with no demolish toast at all (only an unrelated
// objective toast), while bridge demolish already announced.
// Now every demolish success names the building and plot, names
// what remains when a second building is promoted, charges
// nothing, and never merges into a standing identical toast.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.399', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const farm = fresh.cubes.find((c: any) => c.themeId === 'farm');
check('founding farm present', !!farm);

let st: any = { ...fresh, toasts: [] };
const goldBefore = st.gold;
st = act(st, { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
check('farm demolished', st.cubes[farm.id].themeId === null);
check('demolish success announced by name and plot',
  st.toasts.some((t: any) => t.kind === 'action-success'
    && t.message.includes('اتهد')
    && t.message.includes(`(${farm.row + 1}،${farm.col + 1})`)),
  JSON.stringify(st.toasts.map((t: any) => t.message)));
check('demolish charges nothing', st.gold === goldBefore);

// Repeating on the now-empty plot still refuses by name.
const toastCount = st.toasts.length;
st = act(st, { type: 'DEMOLISH_THEME', cubeId: farm.id, slot: 0 });
check('repeat demolish on empty plot answers again',
  st.toasts.length > toastCount
    && st.toasts[st.toasts.length - 1].message.includes('مفيش مبنى'));

// Second building promoted: demolishing the well names the bakery
// that remains standing on the plot.
const well = fresh.cubes.find((c: any) => c.themeId === 'well');
check('founding well with second building present',
  !!well && !!well.secondThemeId);
let st2: any = { ...fresh, toasts: [] };
st2 = act(st2, { type: 'DEMOLISH_THEME', cubeId: well.id, slot: 0 });
check('promoted building named in demolish announcement',
  st2.cubes[well.id].themeId === well.secondThemeId
    && st2.toasts.some((t: any) => t.kind === 'action-success'
      && t.message.includes('وبقي')),
  JSON.stringify(st2.toasts.map((t: any) => t.message)));

// Identical bridge-demolish successes never merge: two separate
// segments demolished in a row each answer.
const empty = fresh.cubes.filter((c: any) =>
  !c.themeId && !c.secondThemeId && !c.isVillage
    && typeof c.privateOwnerId !== 'number');
check('two empty plots for bridges', empty.length >= 2);
let st3: any = { ...fresh, bridges: [], toasts: [], gold: fresh.gold + 500 };
st3 = act(st3, { type: 'BUILD_BRIDGE', cubeId: empty[0].id, kind: 'wooden' });
st3 = act(st3, { type: 'BUILD_BRIDGE', cubeId: empty[empty.length - 1].id, kind: 'wooden' });
check('two bridges built', st3.bridges.length === 2);
st3 = { ...st3, toasts: [] };
st3 = act(st3, { type: 'DEMOLISH_THEME', cubeId: empty[0].id, slot: 0 });
const afterFirst = st3.toasts.filter(
  (t: any) => t.message === 'اتهدت قطعة الكوبري دي').length;
st3 = act(st3, { type: 'DEMOLISH_THEME', cubeId: empty[empty.length - 1].id, slot: 0 });
const afterSecond = st3.toasts.filter(
  (t: any) => t.message === 'اتهدت قطعة الكوبري دي').length;
check('identical bridge demolish successes never merge',
  afterFirst === 1 && afterSecond === 2,
  `${afterFirst} -> ${afterSecond}`);

// One-minute simulation clean after demolishes.
let sim = st;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
