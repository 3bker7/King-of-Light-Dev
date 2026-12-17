// V3.642 — citizen-card private wage read the raw filled ad +
// employerId: a private worker in a degraded stopped building
// (released, unpaid — V3.580), a demolished/repurposed workplace,
// or a child holding a record was shown a wage that never reaches
// him. Crown branch already names stoppage (V3.610); private now
// reads the registered standing seat (V3.611 law).
import { GAME_VERSION } from '../src/game/updateGuard';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.642', parseFloat(GAME_VERSION.slice(1)) >= 3.642, GAME_VERSION);

const TM = 200;
const traits = { ambition: 'balanced' } as any;
const mk = (over: any = {}): any => ({
  id: 1, name: 'عامل', householdId: 901, birthMonth: TM - 30,
  jobThemeId: 'shop', jobCubeId: 7, jobSlot: 0, employerId: 99,
  spouseId: null, wealth: 100, memories: [], traits,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...over,
});
const owner = mk({ id: 99, name: 'صاحب المشروع', householdId: 999, jobThemeId: null, jobCubeId: null, jobSlot: null, employerId: null });
const cube = (patch: any = {}): any => ({
  id: 7, owner: 'player', themeId: 'shop', secondThemeId: null,
  privateOwnerId: 99, degraded: false, ...patch,
});
const ad: any = {
  id: 'a1', ownerId: 99, cubeId: 7, themeId: 'shop', wage: 20, filledBy: 1,
  unpaidWage: 5, unpaidWageSilver: 50, unpaidWorkerId: 1,
};
const view = (worker: any, cubes: any[], ads: any[] = [ad]) =>
  citizenWageAmbitionView(worker, {
    citizens: [worker, owner], cubes, privateAds: ads,
    salarySystem: { mode: 'monthly' } as any,
    minimumWageGold: 12,
    wagePressure: { factors: {}, ratioRing: {} } as any,
    totalMonths: TM,
  });

// Control: standing private seat still shows the ad wage.
const standing = view(mk(), [cube()]);
ok('standing private wage shown', standing.employerKind === 'private' && standing.wageGold === 20,
  JSON.stringify(standing.linesAr));
ok('standing arrears still shown', standing.arrearsGold === 5.5);

// Degraded stopped private workplace: no wage, stoppage named,
// recorded arrears still owed and shown.
const degraded = view(mk(), [cube({ degraded: true })]);
ok('degraded private wage not shown', degraded.wageGold === null && degraded.employerKind === 'none',
  JSON.stringify(degraded.linesAr));
ok('degraded private stoppage named', degraded.linesAr.join(' ').includes('واقف صيانة'),
  degraded.linesAr.join(' | '));
ok('degraded arrears still shown', degraded.arrearsGold === 5.5 &&
  degraded.linesAr.join(' ').includes('متأخرة'));

// Demolished / repurposed / child record: no invented wage.
const demolished = view(mk({ jobCubeId: 99999 }), [cube()]);
ok('demolished private wage not shown', demolished.wageGold === null,
  JSON.stringify(demolished.linesAr));
const repurposed = view(mk(), [cube({ themeId: 'farm' })]);
ok('repurposed private wage not shown', repurposed.wageGold === null,
  JSON.stringify(repurposed.linesAr));
const child = view(mk({ birthMonth: TM - 10 }), [cube()]);
ok('child private wage not shown', child.wageGold === null,
  JSON.stringify(child.linesAr));

const payroll = readFileSync(new URL('../src/game/payroll.ts', import.meta.url), 'utf8');
ok('payroll raw ad+employerId branch gone',
  !payroll.includes('if (ad && citizen.employerId !== null'));

console.log(fails ? `${fails} FAIL` : 'v3642 ok');
process.exit(fails ? 1 : 0);
