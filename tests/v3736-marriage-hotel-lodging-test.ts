// V3.736: marriage merged the household and home but never the
// hotel lodging — a hotel tenant who married a roofless partner
// kept his room alone while spouse and dependent children were
// labelled «بلا سكن» and anchored at the palace, and a couple
// housed by the marriage kept stale hotel links. Lodging is a
// family shelter (housing office lodges spouse+children together):
// the merged party shares a standing hotel when it fits, and
// nobody keeps a hotel link once housed or when it cannot fit.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { marryCitizens } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.736', parseFloat(GAME_VERSION.slice(1)) >= 3.736, GAME_VERSION);

const TM = 400;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];

const person = (id: number, gender: 'm' | 'f', over: Partial<Citizen> = {}): Citizen => ({
  ...template, id, gender, birthMonth: TM - 360, spouseId: null,
  parentIds: null, homeCubeId: null, hotelCubeId: null,
  householdId: id, cvFiled: true, inCamp: false, ...over,
});
const mkCube = (id: number, theme: ThemeId | null, second = false, degraded = false): Cube => ({
  ...cubeTemplate, id, owner: 'player', degraded,
  themeId: second ? null : theme,
  secondThemeId: second ? theme : null,
  privateOwnerId: null, residenceRight: null,
});
const marry = (citizens: Citizen[], cubes: Cube[]) => {
  const r = marryCitizens(citizens, 1, 2, TM, [], cubes);
  ok('marriage ok', r.ok, r.reason);
  return new Map(r.citizens.map((c) => [c.id, c]));
};

// Tenant + roofless partner + dependent child: whole party lodged.
{
  const byId = marry([
    person(1, 'm', { hotelCubeId: 50 }),
    person(2, 'f'),
    person(3, 'f', { birthMonth: TM - 120, parentIds: [1, 99], cvFiled: false }),
  ], [mkCube(50, 'hotel')]);
  ok('spouse shares hotel', byId.get(2)?.hotelCubeId === 50, String(byId.get(2)?.hotelCubeId));
  ok('child shares hotel', byId.get(3)?.hotelCubeId === 50, String(byId.get(3)?.hotelCubeId));
  ok('tenant keeps hotel', byId.get(1)?.hotelCubeId === 50);
  ok('party still unhoused', [1, 2, 3].every((id) => byId.get(id)?.homeCubeId === null));
}
// Second-slot hotel lodges the party too.
{
  const byId = marry([
    person(1, 'm'), person(2, 'f', { hotelCubeId: 50 }),
  ], [mkCube(50, 'hotel', true)]);
  ok('second-slot hotel shared', byId.get(1)?.hotelCubeId === 50 && byId.get(2)?.hotelCubeId === 50);
}
// Full hotel cannot take the merged party: no split family.
{
  const others = [10, 11, 12, 13].map((id) => person(id, 'm', { hotelCubeId: 50, spouseId: 90 }));
  const byId = marry([
    person(1, 'm', { hotelCubeId: 50 }), person(2, 'f'), ...others,
  ], [mkCube(50, 'hotel')]);
  ok('overfull hotel: party not split',
    byId.get(1)?.hotelCubeId === null && byId.get(2)?.hotelCubeId === null,
    `${byId.get(1)?.hotelCubeId}/${byId.get(2)?.hotelCubeId}`);
  ok('other tenants untouched', [10, 11, 12, 13].every((id) => byId.get(id)?.hotelCubeId === 50));
}
// Degraded hotel is stopped: link does not carry to the spouse.
{
  const byId = marry([
    person(1, 'm', { hotelCubeId: 50 }), person(2, 'f'),
  ], [mkCube(50, 'hotel', false, true)]);
  ok('degraded hotel: no lodging carried',
    byId.get(1)?.hotelCubeId === null && byId.get(2)?.hotelCubeId === null);
}
// Housed by the marriage: stale hotel links cleared for the party.
{
  const byId = marry([
    person(1, 'm', { homeCubeId: 60, hotelCubeId: 50 }),
    person(2, 'f', { hotelCubeId: 50 }),
  ], [mkCube(50, 'hotel'), mkCube(60, 'house')]);
  ok('housed couple shares house',
    byId.get(1)?.homeCubeId === 60 && byId.get(2)?.homeCubeId === 60);
  ok('housed couple: hotel links cleared',
    byId.get(1)?.hotelCubeId === null && byId.get(2)?.hotelCubeId === null);
}

const src = readFileSync(new URL('../src/game/marriageOffice.ts', import.meta.url), 'utf8');
ok('marriage reads hotel lodging', src.includes('V3.736'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3736 marriage hotel lodging: all ok');
