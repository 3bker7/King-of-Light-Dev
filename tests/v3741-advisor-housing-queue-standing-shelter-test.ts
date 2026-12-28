// V3.741: the advisor read the housing queue WITHOUT cubes, so
// getHousingQueue fell back to the raw home record — a waiting
// applicant whose stale home id sits on a farm/foreign plot read
// as a housed head, vanished from the advisor's queue, and the
// housing fax declared «انتهت الحاجة — تم حل مشكلة السكن»
// while the real queue (housing office, with cubes) still held
// his family. Every advisor queue read must pass cubes so the
// standing-shelter law (V3.704/V3.720) applies.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.741', Number(GAME_VERSION.replace('V3.','')) >= 2792, GAME_VERSION);

const fresh = createFreshGameState(99);
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const plotId = fresh.cubes[0].id;
const person = (over: Partial<Citizen> = {}): Citizen => ({
  ...template, id: 401, birthMonth: TM - 360, householdId: 401,
  spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, housingRequestMonth: TM - 3,
  inCamp: false, attrs: { ...template.attrs, health: 90 }, ...over,
});
const fax = { id: 'fx-h', month: 0, office: 'housing' as const, textAr: 'طابور إسكان', status: 'unread' as const };
const stateWith = (cube0: Partial<Cube>, citizen: Citizen) => ({
  ...fresh,
  citizens: [citizen],
  cubes: fresh.cubes.map((c, i) => i === 0
    ? { ...c, degraded: false, secondThemeId: null, ...cube0 }
    : { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null }),
});

// Stale home record on a farm: roofless, waiting — fax unresolved.
{
  const s = stateWith(
    { owner: 'player', themeId: 'wheat_farm' as Cube['themeId'] },
    person({ homeCubeId: plotId }),
  );
  const advice = adviseFax(fax, s as never);
  ok('farm stale home: fax unresolved', advice.resolved === false, JSON.stringify(advice));
  ok('farm stale home: queue counts 1', advice.dataAr.includes('1 أسرة'), advice.dataAr);
}
// Stale home record on a foreign house: same.
{
  const s = stateWith(
    { owner: 'neighbor' as Cube['owner'], themeId: 'house' },
    person({ homeCubeId: plotId }),
  );
  const advice = adviseFax(fax, s as never);
  ok('foreign house: fax unresolved', advice.resolved === false, JSON.stringify(advice));
}
// Control: standing house (either slot, degraded keeps residents)
// is a housed head — no queue, fax resolved.
for (const [label, cube0] of [
  ['standing house', { owner: 'player', themeId: 'house' }],
  ['second-slot house', { owner: 'player', themeId: null, secondThemeId: 'house' }],
  ['degraded house', { owner: 'player', themeId: 'house', degraded: true }],
] as Array<[string, Partial<Cube>]>) {
  const s = stateWith(cube0, person({ homeCubeId: plotId }));
  const advice = adviseFax(fax, s as never);
  ok(`${label}: fax resolved`, advice.resolved === true, JSON.stringify(advice));
}
// Control: no home record at all still queues.
{
  const s = stateWith({ owner: 'player', themeId: null }, person());
  const advice = adviseFax(fax, s as never);
  ok('roofless: fax unresolved', advice.resolved === false, JSON.stringify(advice));
}
// Source scan: no advisor queue read without cubes remains.
{
  const src = readFileSync(new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
  const calls = src.match(/getHousingQueue\([^)]*\)/g) ?? [];
  ok('advisor queue reads exist', calls.length >= 4, String(calls.length));
  ok('every advisor queue read passes cubes',
    calls.every((c) => /cubes/.test(c)), calls.join(' | '));
}

console.log(fails === 0 ? 'v3741 PASS' : `v3741 FAIL ${fails}`);
process.exit(fails === 0 ? 0 : 1);
