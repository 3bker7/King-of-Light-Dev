// V3.737: carrier preference read the raw job record — a citizen
// whose seat is in a degraded stopped building, or whose record
// points at a repurposed/demolished workplace, was preferred as
// "destination/source staff" of a place he does not work at, and
// never counted in the free-unemployed preference although he is
// free to carry. Preference now reads registered working seats
// only (workerCounts law): working staff key by their seat cube,
// everyone else eligible keys as free (null).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { buildCarrierPreferenceIndex } from '../src/game/chains';
import { adviseFax } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.737', parseFloat(GAME_VERSION.slice(1)) >= 3.737, GAME_VERSION);

const TM = 400;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];

const person = (id: number, over: Partial<Citizen> = {}): Citizen => ({
  ...template, id, birthMonth: TM - 30, spouseId: null,
  parentIds: null, homeCubeId: null, hotelCubeId: null,
  householdId: id, cvFiled: true, inCamp: false,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  ...over,
});
const mkCube = (id: number, theme: ThemeId | null, over: Partial<Cube> = {}): Cube => ({
  ...cubeTemplate, id, owner: 'player', degraded: false,
  themeId: theme, secondThemeId: null, privateOwnerId: null,
  residenceRight: null, ...over,
});
const seat = (cubeId: number, theme: ThemeId, slot: 0 | 1 = 0): Partial<Citizen> => ({
  jobCubeId: cubeId, jobSlot: slot, jobThemeId: theme,
});

const cubes = [
  mkCube(10, 'bakery'),
  mkCube(11, 'bakery', { degraded: true }),
  mkCube(12, 'wheat_farm'),
  mkCube(13, null, { secondThemeId: 'bakery' }),
  mkCube(14, 'bakery', { owner: 'neutral' as Cube['owner'] }),
];
const citizens = [
  person(1, seat(10, 'bakery')),                    // working staff of 10
  person(2, seat(11, 'bakery')),                    // degraded seat: free
  person(3, seat(12, 'bakery')),                    // repurposed record: free
  person(4, seat(99, 'bakery')),                    // demolished record: free
  person(5),                                        // unemployed: free
  person(6, seat(13, 'bakery', 1)),                 // second-slot staff of 13
  person(7, seat(14, 'bakery')),                    // foreign cube record: free
  person(8, { birthMonth: TM - 10, ...seat(10, 'bakery') }), // child: ineligible
  person(9, { inCamp: true }),                      // camp: ineligible
];
const index = buildCarrierPreferenceIndex(citizens, cubes, TM);
const idsAt = (key: number | null) => (index.get(key) ?? []).map((c) => c.id);

ok('working staff keyed by seat cube', JSON.stringify(idsAt(10)) === '[1]', JSON.stringify(idsAt(10)));
ok('second-slot staff keyed by seat cube', JSON.stringify(idsAt(13)) === '[6]', JSON.stringify(idsAt(13)));
ok('degraded/repurposed/demolished/foreign holders are free, with unemployed',
  JSON.stringify(idsAt(null)) === '[2,3,4,5,7]', JSON.stringify(idsAt(null)));
ok('no staff bucket for degraded cube', !index.has(11));
ok('no staff bucket for repurposed cube', !index.has(12));
ok('child and camp citizen ineligible',
  ![...index.values()].flat().some((c) => c.id === 8 || c.id === 9));

// Source wiring: claimCarrier builds preference from the helper,
// never from the raw job record.
const src = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
ok('claimCarrier uses preference index', src.includes('buildCarrierPreferenceIndex(citizens, cubes'));
ok('no raw jobCubeId preference bucket', !src.includes('eligibleByJob.get(c.jobCubeId)'));

// Instinct V3.732: bank warning fax claimed «تجاوزت 3 أضعاف»
// (5006) while treasury was 2173 — ratio 2.30. The fax fires
// above 3x but only resolved at 2x, so it stayed presented as a
// current 3x warning between 2x and 3x. Resolution reads 3x.
{
  const fax = {
    id: 'fax-bankwarn-6', month: 6, office: 'bank' as const,
    textAr: 'تحذير: ثروة بنك الشعب (5006) تجاوزت 3 أضعاف خزنتك',
    status: 'unread' as const,
  };
  const stateAt = (gold: number) => ({
    ...fresh, gold,
    peoplesBank: { ...fresh.peoplesBank, gold: 5006, silver: 0, portfolio: {} },
    cubes: fresh.cubes.map((c) => ({ ...c, owner: 'player' as const })),
  });
  ok('ratio 2.30 warning resolved', adviseFax(fax, stateAt(2173) as never).resolved === true,
    JSON.stringify(adviseFax(fax, stateAt(2173) as never)));
  ok('just under 3x resolved', adviseFax(fax, stateAt(1669) as never).resolved === true);
  ok('just over 3x unresolved', adviseFax(fax, stateAt(1668) as never).resolved === false);
  ok('5x unresolved', adviseFax(fax, stateAt(1000) as never).resolved === false);
}

console.log(fails === 0 ? 'v3737 carrier preference working seat: OK' : `v3737: ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
