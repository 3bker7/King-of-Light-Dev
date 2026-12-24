// V3.2684 — mosqueSlot identity closes through
// assignment and the saved session. V3.2682 booked
// the visual spot by slot, but the prayer engine
// assigned only mosqueCubeId and the session carried
// no slot: dispatch fell back to any (the last)
// mosque slot of the cube, and a restored old
// session was accepted without a slot at all — a
// worshipper could be sent to the other slot's
// mosque, or pray at a slot that is not his booked
// mosque. Law: assignment names the exact staffed
// mosque slot, the session carries it through save
// and restore, restore rejects a missing/wrong
// slot, dispatch (visible and off-screen) matches
// the exact slot with no fallback, and one cube's
// capacity stays 24 total even with two mosque
// slots (no doubling). No economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer, hydrateGameState }
  from '../src/game/gameState';
import {
  getStaffedMosqueCubes, MOSQUE_CAPACITY_PER_BUILDING,
  sanitizeActivePrayerOnHydrate, selectPrayerAttendees,
} from '../src/game/prayer';
import { serializeGameState } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2684', num(GAME_VERSION) >= 2684, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32684-mosque-slot-session-test.ts'"));
ok('capacity number unchanged', MOSQUE_CAPACITY_PER_BUILDING === 24);

const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c: any) => c.themeId === 'mosque');
const base = fresh.citizens.find((c: any) => c.id === 7) ?? fresh.citizens[0];
const eligible = (id: number) => ({
  ...base, id, homeCubeId: mosque.id, inCamp: false,
  jobCubeId: null, jobThemeId: null,
  birthMonth: fresh.totalMonths - 30,
});
const citizens60 = Array.from({ length: 60 }, (_, i) => eligible(3000 + i));
const stateFor = (cubes: any[]) => ({
  clock: { ...fresh.clock, totalGameSeconds: 11 * 3600 },
  cubes, totalMonths: fresh.totalMonths, population: 60,
  citizens: citizens60,
});
const cubesWith = (themeId: any, secondThemeId: any) =>
  fresh.cubes.map((c: any) => c.id === mosque.id
    ? { ...c, owner: 'player', themeId, secondThemeId, degraded: false }
    : c);

// Assignment: exact slot, one cube one capacity.
for (const [label, cubes, slot] of [
  ['first slot only', cubesWith('mosque', null), 0],
  ['second slot only', cubesWith(null, 'mosque'), 1],
  ['both slots mosque', cubesWith('mosque', 'mosque'), 0],
] as const) {
  const staffed = getStaffedMosqueCubes(cubes, 60, citizens60 as any);
  const sel: any[] = selectPrayerAttendees(stateFor(cubes) as any, staffed);
  ok(`${label}: staffed cube once`, staffed.length === 1,
    `staffed=${staffed.length}`);
  ok(`${label}: capacity stays 24 for the cube`,
    sel.length === MOSQUE_CAPACITY_PER_BUILDING, `sel=${sel.length}`);
  ok(`${label}: every assignment carries mosqueSlot ${slot}`,
    sel.every((a) => a.mosqueCubeId === mosque.id && a.mosqueSlot === slot),
    JSON.stringify(sel[0]));
}

// Restore matrix: booked slot x standing layout.
// Accept only when that exact slot is a mosque.
const cit = [{ id: 11 }, { id: 12 }] as any[];
const session = (attendees: any[]) => ({
  id: 9, day: 3, key: 'dhuhr', nameAr: 'الظهر',
  triggerAbsMinute: 1000, deadlineAbsMinute: 1020,
  attendees, completedCitizenIds: [], logged: false,
});
const cube = (themeId: any, secondThemeId: any) => [{
  id: mosque.id, owner: 'player', themeId, secondThemeId, degraded: false,
}] as any[];
let matrix = 0, accepted = 0;
for (const booked of [0, 1]) {
  for (const [t0, t1] of [
    ['mosque', 'mosque'], ['mosque', null], [null, 'mosque'],
    ['house', 'mosque'], ['mosque', 'house'], [null, null],
  ] as const) {
    matrix++;
    const restored = sanitizeActivePrayerOnHydrate(
      session([{ citizenId: 11, mosqueCubeId: mosque.id, mosqueSlot: booked }]),
      cit, cube(t0, t1), '3:dhuhr');
    const exact = (booked === 0 ? t0 : t1) === 'mosque';
    if (restored) accepted++;
    ok(`restore booked ${booked} layout ${t0}/${t1} ${exact ? 'accepts' : 'rejects'}`,
      exact ? restored?.attendees[0]?.mosqueSlot === booked : restored === null);
  }
}
ok('restore matrix 12 cases, 6 exact accepts',
  matrix === 12 && accepted === 6, `${accepted}/${matrix}`);

// Missing or invalid slot: old/forged session rejected whole.
for (const [label, att] of [
  ['missing slot', { citizenId: 11, mosqueCubeId: mosque.id }],
  ['slot 2', { citizenId: 11, mosqueCubeId: mosque.id, mosqueSlot: 2 }],
  ['slot string', { citizenId: 11, mosqueCubeId: mosque.id, mosqueSlot: '1' }],
  ['slot null', { citizenId: 11, mosqueCubeId: mosque.id, mosqueSlot: null }],
] as const) {
  ok(`restore rejects ${label}`,
    sanitizeActivePrayerOnHydrate(session([att]), cit,
      cube('mosque', 'mosque'), '3:dhuhr') === null);
}

// Capacity on restore is per cube across both slots.
const manyCit = Array.from({ length: 30 }, (_, i) => ({ id: 100 + i })) as any[];
const split = (n0: number, n1: number) => [
  ...Array.from({ length: n0 }, (_, i) =>
    ({ citizenId: 100 + i, mosqueCubeId: mosque.id, mosqueSlot: 0 })),
  ...Array.from({ length: n1 }, (_, i) =>
    ({ citizenId: 100 + n0 + i, mosqueCubeId: mosque.id, mosqueSlot: 1 })),
];
ok('restore accepts 12+12 across slots (24 cube cap)',
  sanitizeActivePrayerOnHydrate(session(split(12, 12)), manyCit,
    cube('mosque', 'mosque'), '3:dhuhr')?.attendees.length === 24);
ok('restore rejects 13+12 across slots (no doubled capacity)',
  sanitizeActivePrayerOnHydrate(session(split(13, 12)), manyCit,
    cube('mosque', 'mosque'), '3:dhuhr') === null);

// Save/restore roundtrip keeps the slot; stripping
// it (old save shape) drops the session, not the slot.
const pending: any = {
  ...fresh,
  cubes: cubesWith(null, 'mosque'),
  day: 3, lastPrayerTriggerKey: '3:dhuhr',
  activePrayer: session([
    { citizenId: fresh.citizens[0].id, mosqueCubeId: mosque.id, mosqueSlot: 1 },
  ]),
};
const restored = hydrateGameState(serializeGameState(pending, T0));
ok('session slot survives save/restore',
  restored.activePrayer?.attendees[0]?.mosqueSlot === 1,
  JSON.stringify(restored.activePrayer));
const { integrity: _stamp, ...unstamped }: any = serializeGameState(pending, T0);
const oldShape = hydrateGameState({
  ...unstamped,
  activePrayer: session([
    { citizenId: fresh.citizens[0].id, mosqueCubeId: mosque.id },
  ]),
} as never);
ok('old session without slot is dropped on restore',
  oldShape.activePrayer === null);

// Source law: types require the slot; dispatch
// matches it exactly with no any-slot fallback;
// the mosque panel counts only its own slot.
const types = readFileSync('src/game/types.ts', 'utf8');
ok('session attendee type requires mosqueSlot',
  types.includes(
    'attendees: Array<{ citizenId: number; mosqueCubeId: number; mosqueSlot: SlotIndex }>;'));
const prayer = readFileSync('src/game/prayer.ts', 'utf8');
ok('assignment type carries mosqueSlot',
  prayer.includes('mosqueSlot: SlotIndex;'));
const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('no any-slot fallback dispatch remains',
  !agents.includes('mosqueSlots?.[mosqueSlots.length - 1]'));
ok('visible dispatch matches the booked slot',
  agents.includes('s.slot === booked.mosqueSlot'));
ok('off-screen dispatch matches the booked slot',
  agents.includes('s.slot === att.mosqueSlot'));
ok('off-screen timer carries and revalidates the slot',
  agents.includes('mosqueSlot: SlotIndex') &&
  agents.includes('s.slot === entry.mosqueSlot'));
const view = readFileSync('src/game/mosqueView.ts', 'utf8');
ok('mosque panel counts only its own slot',
  view.includes('a.mosqueCubeId === cubeId && a.mosqueSlot === slot'));

let sim: any = restored;
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T0 + i * 1000 } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32684: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
