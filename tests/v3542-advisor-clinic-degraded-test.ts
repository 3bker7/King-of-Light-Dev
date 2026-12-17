// V3.542 — a degraded (unpaid-upkeep, stopped) clinic treats
// nobody (health.ts requires staffed + non-degraded), yet the
// advisor counted it built and a doctor assigned to it as
// working, silencing the sick warning entirely.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import * as advisor from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.542', parseFloat(GAME_VERSION.slice(1)) >= 3.542, GAME_VERSION);

const s = createFreshGameState();
const base = s.cubes.find((c) => c.owner === 'player')!;
const clinic = { ...base, themeId: 'clinic', secondThemeId: undefined, degraded: true };
const fn = (advisor as Record<string, unknown>).advisorClinicState as
  | ((cubes: unknown, citizens: unknown, population: number) => { built: boolean; working: boolean; degraded: boolean; idleCubeId: number | null })
  | undefined;
ok('advisorClinicState exported', typeof fn === 'function');
if (fn) {
  const st = fn([clinic], [], 20);
  ok('degraded clinic built but not working', st.built && !st.working && st.degraded, JSON.stringify(st));
  ok('degraded clinic is remedy target', st.idleCubeId === clinic.id);
  const none = fn([], [], 20);
  ok('no clinic reads unbuilt', !none.built && !none.working && !none.degraded);
}
console.log(fails ? `${fails} FAIL` : 'v3542 ok');
process.exit(fails ? 1 : 0);
