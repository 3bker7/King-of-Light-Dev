// V3.896 — ChatGPT mosque audit claim checked first by execution:
// displayed mosque capacity (mosqueView: standing mosques x 24) vs
// staffed capacity (getStaffedMosqueCubes x 24, the cap prayer
// selection enforces). Refuted: a mosque needs 0 workers, so every
// standing player mosque is staffed — displayed == staffed in every
// scenario below (degraded / non-player / slot-1 / both-slots /
// private-owned). No mosque change; this test pins the equality so
// the gap cannot silently appear.
//
// Real proven gap (pattern V3.893-V3.895): exact face titles
// «المستشار — تشخيص وطريق وإصلاح» (advisor),
// «البنك — طلب ومصدر وسداد» (bank),
// «البورصة — سعر وصفقة ومصدر» (bourse),
// «الإعدادات — صوت ورسوم وحفظ» (settings) and
// «السكان — مسجل وظاهر وانتقال» (population) are on the player's
// face, but dynamic search returned nothing. Full-title keys added.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import {
  getStaffedMosqueCubes,
  MOSQUE_CAPACITY_PER_BUILDING,
  selectPrayerAttendees,
} from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const findMenu = (q: string, menuId: string) => searchEverything(q)
  .find((r) => r.kind === 'menu' && r.menuId === menuId);

for (const [q, menuId] of [
  ['المستشار — تشخيص وطريق وإصلاح', 'advisor'],
  ['البنك — طلب ومصدر وسداد', 'bank'],
  ['البورصة — سعر وصفقة ومصدر', 'bourse'],
  ['الإعدادات — صوت ورسوم وحفظ', 'settings'],
  ['السكان — مسجل وظاهر وانتقال', 'population'],
] as const) {
  const r = findMenu(q, menuId);
  check(!!r, `search «${q}» finds its panel`, JSON.stringify(r));
  check(!!r && searchResultKey(r) === `menu-${menuId}`,
    `«${q}» result key is stable`);
}

check(!!findMenu('مستشار', 'advisor'), 'control: مستشار still finds advisor');
check(!!findMenu('بنك', 'bank'), 'control: بنك still finds bank');
check(!!findMenu('بورصة', 'bourse'), 'control: بورصة still finds bourse');
check(!!findMenu('اعدادات', 'settings'), 'control: اعدادات still finds settings');
check(!!findMenu('سكان', 'population'), 'control: سكان still finds population');

const face = (p: string, text: string) => check(
  readFileSync(new URL(p, import.meta.url), 'utf8').includes(text),
  `«${text}» is on the face`);
face('../src/game/advisor.ts', 'المستشار — تشخيص وطريق وإصلاح');
face('../src/game/bankView.ts', 'البنك — طلب ومصدر وسداد');
face('../src/game/bourseView.ts', 'البورصة — سعر وصفقة ومصدر');
face('../src/game/settingsView.ts', 'الإعدادات — صوت ورسوم وحفظ');
face('../src/game/hudDetails.ts', 'السكان — مسجل وظاهر وانتقال');

// Mosque claim refutation, pinned: displayed == staffed capacity.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const base = fresh.citizens.find((c) => c.id === 7)!;
const eligible = (id: number) => ({
  ...base, id, homeCubeId: mosque.id, inCamp: false,
  jobCubeId: null, jobThemeId: null,
  birthMonth: fresh.totalMonths - 30,
}) as Citizen;
const citizens = Array.from({ length: 200 }, (_, i) => eligible(3000 + i));
const others = fresh.cubes.filter((c) => c.id !== mosque.id).slice(0, 4);
const asMosque = (x: Cube, patch: Partial<Cube>): Cube => ({
  ...x, owner: 'player', themeId: 'mosque', secondThemeId: null,
  degraded: false, ...patch,
});
const scenarios: Array<[string, (c: Cube[]) => Cube[]]> = [
  ['founding only', (c) => c],
  ['+1 standing', (c) => c.map((x) => x.id === others[0].id ? asMosque(x, {}) : x)],
  ['+1 degraded', (c) => c.map((x) => x.id === others[0].id ? asMosque(x, { degraded: true }) : x)],
  ['+1 non-player', (c) => c.map((x) => x.id === others[0].id
    ? asMosque(x, { owner: 'ai' as Cube['owner'] }) : x)],
  ['+1 slot-1 mosque', (c) => c.map((x) => x.id === others[0].id
    ? asMosque(x, { themeId: 'house', secondThemeId: 'mosque' }) : x)],
  ['+1 both-slots mosque', (c) => c.map((x) => x.id === others[0].id
    ? asMosque(x, { secondThemeId: 'mosque' }) : x)],
  ['+1 private-owned', (c) => c.map((x) => x.id === others[0].id
    ? asMosque(x, { privateOwnerId: 7 }) : x)],
  ['founding degraded', (c) => c.map((x) => x.id === mosque.id ? { ...x, degraded: true } : x)],
];
for (const [name, mutate] of scenarios) {
  const cubes = mutate(fresh.cubes.map((c) => ({ ...c })));
  const state = {
    ...fresh, cubes, citizens, population: citizens.length,
    clock: { ...fresh.clock, totalGameSeconds: 11 * 3600 },
  } as GameState;
  const view = mosquePrayerSatisfactionExistenceView(state, mosque.id, 0);
  const staffed = getStaffedMosqueCubes(cubes, citizens.length, citizens);
  const staffedCap = staffed.length * MOSQUE_CAPACITY_PER_BUILDING;
  const sel = selectPrayerAttendees(state, staffed);
  check(view.capacity === staffedCap,
    `mosque ${name}: displayed ${view.capacity} == staffed ${staffedCap}`);
  check(sel.length === Math.min(citizens.length, staffedCap),
    `mosque ${name}: selection fills exactly the displayed capacity`,
    `${sel.length}`);
}

// One-minute live simulation: fresh kingdom ticks without crash.
let sim: GameState = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
check(sim.citizens.length > 0 && Number.isFinite(sim.gold),
  'one-minute simulation healthy',
  JSON.stringify({ pop: sim.citizens.length, gold: sim.gold }));

check(GAME_VERSION === 'V3.896', 'version is V3.896', GAME_VERSION);
console.log(`\n==== V3.896 SEARCH FACE NAMES + MOSQUE CAPACITY: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
