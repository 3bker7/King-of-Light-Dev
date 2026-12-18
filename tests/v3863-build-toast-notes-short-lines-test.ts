// V3.863: housing/job notes were glued onto the build-success
// toast with ' · ', so one visual line reached 12+ words
// (احمد law 2026-12-17: details in full must not reach 12 words).
// Each note now sits on its own visual line.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { syncArrivalCamp } from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const check = (cond: boolean, name: string, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const T = Date.UTC(2026, 11, 18, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const richWarehouse = Object.fromEntries(
  Object.keys(fresh.warehouse).map((k) => [k, 9999]));
const citizens = fresh.citizens.map((c: any) => c.id === 7
  ? { ...c, homeCubeId: null, householdId: 99, spouseId: null, housingRequestMonth: 0, inCamp: true }
  : c);
let st: any = {
  ...fresh, citizens, gold: 99999, level: 2, warehouse: richWarehouse,
  toasts: [],
  cubes: fresh.cubes.map((c: any) => c.id === 142 ? { ...c, secondThemeId: null } : c),
};
const camp = syncArrivalCamp(st.citizens, st.cubes, st.totalMonths, null);
st = {
  ...st, camp: camp.camp, citizens: camp.citizens,
  objectives: st.objectives.map((o: any) => ({ ...o, completed: true })),
};
const empty = st.cubes.find(
  (c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
const after: any = gameReducer(st, {
  type: 'PLACE_THEME', cubeId: empty.id, themeId: 'house', now: T,
} as never);
const c7 = after.citizens.find((c: any) => c.id === 7);
check(c7.homeCubeId !== null, 'house build houses camp citizen same press');
const toast = after.toasts.find(
  (t: any) => t.message.includes('سكنت بيت دائم'));
check(!!toast, 'toast names the move',
  JSON.stringify(after.toasts.map((t: any) => t.message)));
const lines: string[] = (toast?.message ?? '').split('\n');
check(lines.some((l) => l.includes('اتبنّى')), 'build named', toast?.message);
check(lines.some((l) => l.includes('سكنت بيت دائم') && !l.includes('اتبنّى')),
  'housing note on its own line', toast?.message);
for (const line of lines) {
  check(words(line) < 12, `short line: ${line}`, `${words(line)} words`);
}
check(GAME_VERSION === 'V3.863', 'version is V3.863', GAME_VERSION);

console.log(`\n==== V3.863 BUILD TOAST NOTES SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
