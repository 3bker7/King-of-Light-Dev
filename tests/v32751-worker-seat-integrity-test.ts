// V3.2751 — slice 10 Worker Seat Integrity (dev only).
// Corrected evidence: wrong seats 0/10 — id2 shop and id5
// bakery match their cube's secondThemeId (jobSlot 1), so
// neither moves and id5 never becomes unemployed. The 3
// named "double seats" (117 farm id6+14, 140 wheat_farm
// id8+12, 130 palace id11+13, all jobSlot 0) are full
// lawful crews: THEMES workers=2 for all three, the same
// crew law hydrate/laborOffice/workerCounts/payroll apply.
// Moving one to jobSlot 1 would seat him on the cube's
// second theme (wrong theme) and unemploying him would
// change the frozen economy — both forbidden. The real
// defect class is measurement: a naive (cube,slot)
// uniqueness count mislabels a full crew as a duplicate
// and a secondTheme seat as a mismatch, which is how the
// 2026-12-25 spec got both wrong. Fix: one pure audit
// (auditWorkerSeats) + debug path window.__noorWorkerSeats
// that report slot theme (incl. secondThemeId), crew
// capacity and only true violations: wrong theme, empty
// cube, over-crew (>workers), dangling record. No seat,
// wage, production or save number changes; production
// arrival gating is NOT proven in source (production reads
// staffing, not bodies) and is not claimed. Public V0.08
// untouched; Ahmed device proof owed; no owner closure.
// AUD 0/24.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2751',
  Number(GAME_VERSION.replace('V3.', '')) >= 2751, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32751-worker-seat-integrity-test.ts'"));

// Crew law anchors the correction stands on.
ok('farm crew capacity 2', THEMES.farm.workers === 2);
ok('wheat_farm crew capacity 2', THEMES.wheat_farm.workers === 2);
ok('palace crew capacity 2', THEMES.palace.workers === 2);
ok('bakery crew capacity 1', THEMES.bakery.workers === 1);
ok('shop crew capacity 1', THEMES.shop.workers === 1);

const cube = (id: number, themeId: any, secondThemeId: any = null) => ({
  id, row: Math.floor(id / 12), col: id % 12, owner: 'player',
  themeId, secondThemeId, builtAt: 0, secondBuiltAt: 0,
  progress: 100, secondProgress: 100, shortage: null,
  secondShortage: null, isRocky: false, isVillage: false,
  villageName: null, villageLoyaltyDays: 0,
});
const cit = (id: number, jobCubeId: any, jobSlot: any,
  jobThemeId: any) => ({
  id, name: `c${id}`, gender: 'm', birthMonth: 0, householdId: id,
  homeCubeId: null, spouseId: null, parentIds: null,
  jobCubeId, jobSlot, jobThemeId, employerId: null,
  wealth: 0, attrs: { physical: 50, professional: 50, social: 50,
    health: 50, intelligence: 50 },
  traits: {}, memories: [], opinionOfKing: 0, needHistory7: [],
  preferredVenueCubeId: null, cvFiled: false, housingRequestMonth: null,
});

// The named live state, literally.
const namedCubes = [
  cube(119, 'signal_tower', 'shop'),
  cube(142, 'well', 'bakery'),
  cube(117, 'farm'), cube(140, 'wheat_farm'), cube(130, 'palace'),
  cube(129, 'shop'),
];
const namedCitizens = [
  cit(2, 119, 1, 'shop'), cit(5, 142, 1, 'bakery'),
  cit(6, 117, 0, 'farm'), cit(14, 117, 0, 'farm'),
  cit(8, 140, 0, 'wheat_farm'), cit(12, 140, 0, 'wheat_farm'),
  cit(11, 130, 0, 'palace'), cit(13, 130, 0, 'palace'),
  cit(10, 129, 0, 'shop'),
  cit(3, null, null, null), cit(4, null, null, null),
  cit(7, null, null, null), cit(9, null, null, null),
];

let audit: any = null;
try {
  audit = (await import('../src/game/workerSeatIntegrity' as any))
    .auditWorkerSeats;
} catch { audit = null; }
ok('auditWorkerSeats exported', typeof audit === 'function');

if (typeof audit === 'function') {
  const r = audit(namedCubes, namedCitizens, 30);
  console.log('MEASURE named', JSON.stringify({
    seated: r.seated, wrongTheme: r.wrongTheme.length,
    emptyCube: r.emptyCube.length, overCrew: r.overCrew.length,
    dangling: r.dangling.length,
    seats: r.seats.map((s: any) =>
      `${s.cubeId}:${s.slot}:${s.themeId}:${s.crewIds.join('+')}/${s.crewCapacity}`),
  }));
  ok('named: 9 seated', r.seated === 9, String(r.seated));
  ok('named: wrong theme 0 (id2/id5 secondTheme match)',
    r.wrongTheme.length === 0, JSON.stringify(r.wrongTheme));
  ok('named: empty cube 0', r.emptyCube.length === 0);
  ok('named: over-crew 0 (117/140/130 full crews, not duplicates)',
    r.overCrew.length === 0, JSON.stringify(r.overCrew));
  ok('named: dangling 0', r.dangling.length === 0);
  const seat = (id: number, slot: number) =>
    r.seats.find((s: any) => s.cubeId === id && s.slot === slot);
  ok('117 farm crew 6+14 of 2 full',
    seat(117, 0)?.crewIds.join(',') === '6,14' &&
    seat(117, 0)?.crewCapacity === 2 && seat(117, 0)?.full === true);
  ok('140 wheat_farm crew 8+12 of 2 full',
    seat(140, 0)?.crewIds.join(',') === '8,12' &&
    seat(140, 0)?.full === true);
  ok('130 palace crew 11+13 of 2 full',
    seat(130, 0)?.crewIds.join(',') === '11,13' &&
    seat(130, 0)?.full === true);
  ok('119 slot1 shop id2 seated',
    seat(119, 1)?.themeId === 'shop' &&
    seat(119, 1)?.crewIds.join(',') === '2');
  ok('142 slot1 bakery id5 seated, not unemployed',
    seat(142, 1)?.themeId === 'bakery' &&
    seat(142, 1)?.crewIds.join(',') === '5');

  // True violations are still caught, each named.
  const bad = audit(
    [...namedCubes, cube(200, null), cube(201, 'well')],
    [...namedCitizens,
      cit(21, 117, 0, 'farm'),        // 3rd claimant: over crew
      cit(22, 201, 0, 'bakery'),      // wrong theme
      cit(23, 200, 0, 'farm'),        // empty cube
      cit(24, 117, null, 'farm'),     // dangling slot
      cit(25, null, 0, 'farm')],      // dangling cube
    30);
  ok('over-crew flags only the 3rd claimant',
    bad.overCrew.length === 1 && bad.overCrew[0].citizenId === 21,
    JSON.stringify(bad.overCrew));
  ok('wrong theme flagged', bad.wrongTheme.length === 1 &&
    bad.wrongTheme[0].citizenId === 22);
  ok('empty cube flagged', bad.emptyCube.length === 1 &&
    bad.emptyCube[0].citizenId === 23);
  ok('dangling flagged x2', bad.dangling.length === 2,
    JSON.stringify(bad.dangling));
  ok('bad state seated still 9', bad.seated === 9, String(bad.seated));

  // Determinism + no mutation.
  const before = JSON.stringify(namedCitizens);
  const r2 = audit(namedCubes, namedCitizens, 30);
  ok('deterministic', JSON.stringify(r2) === JSON.stringify(r));
  ok('inputs unmutated', JSON.stringify(namedCitizens) === before);
}

// Debug measurement path is wired, player-invisible.
const app = readFileSync('src/App.tsx', 'utf8');
const mod = readFileSync('src/game/workerSeatIntegrity.ts', 'utf8');
ok('debug path installed in App',
  app.includes('installWorkerSeatDiagnostic') &&
  mod.includes('__noorWorkerSeats'));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
