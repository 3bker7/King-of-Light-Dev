// V3.755 — people panel / civil registry: a self spouseId is no
// marriage. Family card (V3.753) and marriage office (V3.754) read
// it as nobody, but the dashboard counted the holder married to
// himself (his own id is living) and never single.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { civilRegistryView, populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version is V3.755', GAME_VERSION === 'V3.755', GAME_VERSION);
const fresh = createFreshGameState(99);
const TM = fresh.totalMonths;
const t = fresh.citizens[0];
const person = (over: Partial<Citizen> = {}): Citizen => ({
  ...t, id: 401, birthMonth: TM - 30, householdId: 401, spouseId: null,
  parentIds: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  employerId: null, homeCubeId: null, hotelCubeId: null,
  housingRequestMonth: null, inCamp: false, ...over,
});
const state = (citizens: Citizen[]) => ({ ...fresh, citizens, population: citizens.length }) as never;
const stat = (citizens: Citizen[], id: string) =>
  populationDashboard(state(citizens)).stats.find((x) => x.id === id)?.value;

// Self-spouse adult: single, not married, in both views.
const self = [person({ spouseId: 401 })];
ok('self spouse is single', stat(self, 'singles') === 1, String(stat(self, 'singles')));
ok('self spouse not married', stat(self, 'married') === 0, String(stat(self, 'married')));
ok('civil registry counts 0 married',
  civilRegistryView(state(self)).linesAr.some((l) => l.includes('0 متزوج من شريك حي')));

// Control: living couple still married, not single.
const couple = [
  person({ id: 401, spouseId: 402 }),
  person({ id: 402, householdId: 401, spouseId: 401, gender: t.gender === 'm' ? 'f' : 'm' }),
];
ok('control couple married', stat(couple, 'married') === 2, String(stat(couple, 'married')));
ok('control couple not single', stat(couple, 'singles') === 0, String(stat(couple, 'singles')));
ok('control civil registry counts 2 married',
  civilRegistryView(state(couple)).linesAr.some((l) => l.includes('2 متزوجان من شريك حي')));

// Control: plain single and stale spouse unchanged.
ok('control plain single', stat([person()], 'singles') === 1 && stat([person()], 'married') === 0);
ok('control stale single', stat([person({ spouseId: 9999 })], 'singles') === 1);

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source excludes self spouse', /spouseId !== c\.id/.test(src));
console.log(fails ? `v3755 ${fails} FAIL` : 'v3755 OK');
if (fails) process.exit(1);
