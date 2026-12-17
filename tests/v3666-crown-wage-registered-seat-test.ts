// V3.666 — citizen-card crown wage read a standing workplace
// only (V3.610 degraded), not a registered seat: a fake-employer
// record on a crown cube, a child holder, or a slotless record
// was shown a crown wage that never reaches him, and a phantom
// record on a degraded cube named a stoppage for a seat he never
// held. Private branch already reads the registered seat
// (V3.642); crown now reads the same law (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { citizenWageAmbitionView } from '../src/game/payroll';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.666', parseFloat(GAME_VERSION.slice(1)) >= 3.666, GAME_VERSION);

const TM = 200;
const traits = { ambition: 'balanced' } as any;
const mk = (over: any = {}): any => ({
  id: 1, name: 'عامل', householdId: 901, birthMonth: TM - 30,
  jobThemeId: 'bakery', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 100, memories: [], traits,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...over,
});
const cube = (patch: any = {}): any => ({
  id: 7, owner: 'player', themeId: 'bakery', secondThemeId: null,
  privateOwnerId: undefined, degraded: false, ...patch,
});
const view = (worker: any, cubes: any[]) =>
  citizenWageAmbitionView(worker, {
    citizens: [worker], cubes, privateAds: [],
    salarySystem: { mode: 'monthly' } as any,
    minimumWageGold: 12,
    wagePressure: { factors: {}, ratioRing: {} } as any,
    totalMonths: TM,
  });

// Phantom records on a standing crown cube: no invented wage.
const fakeEmployer = view(mk({ employerId: 999 }), [cube()]);
ok('fake-employer crown wage not shown',
  fakeEmployer.wageGold === null && fakeEmployer.employerKind === 'none',
  JSON.stringify(fakeEmployer.linesAr));
const child = view(mk({ birthMonth: TM - 10 }), [cube()]);
ok('child crown wage not shown', child.wageGold === null,
  JSON.stringify(child.linesAr));
const slotless = view(mk({ jobSlot: null }), [cube()]);
ok('slotless crown wage not shown', slotless.wageGold === null,
  JSON.stringify(slotless.linesAr));

// Phantom record on a degraded cube: no seat, so no stoppage claim.
const phantomDegraded = view(mk({ employerId: 999 }), [cube({ degraded: true })]);
ok('phantom degraded names no stoppage',
  phantomDegraded.wageGold === null &&
    !phantomDegraded.linesAr.join(' ').includes('واقف صيانة'),
  phantomDegraded.linesAr.join(' | '));

// Controls: registered crown first/second seat still shows wage;
// registered degraded seat still names the stoppage (V3.610).
const standing = view(mk(), [cube()]);
ok('standing crown wage shown',
  standing.employerKind === 'crown' && (standing.wageGold ?? 0) > 0,
  JSON.stringify(standing.linesAr));
const second = view(mk({ jobSlot: 1 }), [cube({ themeId: 'house', secondThemeId: 'bakery' })]);
ok('standing crown second-seat wage shown',
  second.employerKind === 'crown' && (second.wageGold ?? 0) > 0,
  JSON.stringify(second.linesAr));
const degraded = view(mk(), [cube({ degraded: true })]);
ok('registered degraded crown stoppage named',
  degraded.wageGold === null &&
    degraded.linesAr.join(' ').includes('واقف صيانة'),
  degraded.linesAr.join(' | '));

console.log(fails ? `${fails} FAIL` : 'v3666 ok');
process.exit(fails ? 1 : 0);
