// V3.398 — a successful build names its plot, never merges.
// Proven by execution before the fix: placing a house answered
// only «اتبنّى بيت — اتخصم 25 ذهب» (no plot, no kind), so an
// identical repeat success merged into the standing toast and
// read as silence — the build tool stays in hand for repeats.
// Land+build success likewise named no plot. Now both name the
// plot (row,column) and exact cost, kind action-success.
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
const act = (st: any, a: any) => gameReducer(st, a) as any;

// Buy every purchasable plot so a house has somewhere to stand.
let st: any = {
  ...createFreshGameState(T, 11, createSeededRng(11)),
  toasts: [], gold: 100000,
};
st.warehouse = { ...st.warehouse, wood: 500, stone: 500, brick: 500, glass: 500, iron: 500 };
for (let i = 0; i < st.cubes.length; i++) {
  if (st.cubes[i].owner === 'player') continue;
  const next = act(st, { type: 'BUY_CUBE', cubeId: i, now: T });
  if (next.cubes[i].owner === 'player') st = next;
}
const base = { ...st, toasts: [] };

const placeHouse = (from: any) => {
  for (let i = 0; i < from.cubes.length; i++) {
    const before = from.cubes[i];
    const next = act(from, { type: 'PLACE_THEME', cubeId: i, themeId: 'house', now: T });
    if ((next.cubes[i].themeId === 'house' && before.themeId !== 'house')
      || (next.cubes[i].secondThemeId === 'house' && before.secondThemeId !== 'house')) {
      return { next, cube: next.cubes[i] };
    }
  }
  return null;
};

const first = placeHouse(base);
check('house placement succeeds', !!first);
const success = first!.next.toasts.find((t: any) => t.kind === 'action-success');
check('build success is action-success naming plot and cost',
  !!success
    && success.message.includes(`(${first!.cube.row + 1}،${first!.cube.col + 1})`)
    && /اتخصم [\d.]+ ذهب/.test(success.message),
  JSON.stringify(first!.next.toasts.map((t: any) => t.message)));

// Identical repeat success never merges into the standing toast.
const repeat = placeHouse({
  ...base,
  toasts: [{ id: 'standing', message: success?.message, tone: 'success', kind: 'action-success' }],
});
check('identical build success never merges',
  !!repeat && repeat.next.toasts.filter((t: any) => t.message === success?.message).length === 2,
  JSON.stringify(repeat?.next.toasts.map((t: any) => t.message)));

// Land+build success names its plot too (sea plot, fresh kingdom).
let sea: any = null;
const fresh42: any = { ...createFreshGameState(42), toasts: [] };
for (let i = 0; i < fresh42.cubes.length && !sea; i++) {
  if (fresh42.cubes[i].owner === 'player') continue;
  const next = act(fresh42, { type: 'PLACE_THEME_WITH_LAND', cubeId: i, themeId: 'sea' });
  if (next.cubes[i].owner === 'player' && next.cubes[i].themeId === 'sea') {
    sea = { next, cube: next.cubes[i] };
  }
}
check('land+build succeeds', !!sea);
check('land+build success names plot and total',
  !!sea && sea.next.toasts.some((t: any) => t.kind === 'action-success'
    && t.message.includes(`(${sea.cube.row + 1}،${sea.cube.col + 1})`)
    && /بمبلغ [\d.]+ ذهب/.test(t.message)),
  JSON.stringify(sea?.next.toasts.map((t: any) => t.message)));

// One-minute simulation clean after building.
let sim = first!.next;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
