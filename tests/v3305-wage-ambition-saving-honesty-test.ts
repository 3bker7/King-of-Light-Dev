// V3.305 — wage/ambition/saving honesty: the citizen card reads the
// same wage sources settlement uses (crown floored wage + cadence
// premium, private ad wage without the premium), recorded private
// arrears, and the ambition reserve spending actually protects.
// No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState, PrivateAd } from '../src/game/types';
import { citizenWageAmbitionView, flooredWage } from '../src/game/payroll';
import { WAGE_BY_THEME } from '../src/game/constants';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.305 (${GAME_VERSION})`);

const traits = (ambition: Citizen['traits']['ambition']) =>
  ({ ambition } as Citizen['traits']);
const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 1, birthMonth: -360, jobThemeId: null,
  jobCubeId: null, employerId: null, spouseId: null, wealth: 500,
  memories: [], traits: traits('balanced'),
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
type ViewState = Pick<GameState, 'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const state = (citizens: Citizen[], patch: Partial<ViewState> = {}): ViewState => ({
  citizens, cubes: [], privateAds: [],
  salarySystem: { mode: 'daily' } as GameState['salarySystem'],
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} },
  totalMonths: 10,
  ...patch,
});

// Crown worker: wage is the floored table wage, daily cadence named.
// V3.610: seated in a real standing workplace — a recorded job with
// no standing workplace names no wage (guard v3610).
const crown = citizen({ jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0 });
const crownCube = { id: 7, owner: 'player', themeId: 'farm', secondThemeId: null, degraded: false } as Cube;
const crownView = citizenWageAmbitionView(crown, state([crown], { cubes: [crownCube] }));
ok(crownView.employerKind === 'crown', 'crown employer kind');
ok(crownView.wageGold === flooredWage(WAGE_BY_THEME.farm ?? 0, 12, 1), 'crown wage is floored table wage');
ok(crownView.linesAr.join(' ').includes('يوم بيوم'), 'daily cadence named');

// Crown monthly: 25% premium advance is shown from the same silver math.
const crownMonthly = citizenWageAmbitionView(crown, state([crown], {
  cubes: [crownCube],
  salarySystem: { mode: 'monthly' } as GameState['salarySystem'],
}));
ok(crownMonthly.linesAr.join(' ').includes('علاوة 25%'), 'crown monthly premium named');

// Private worker: ad wage, no monthly premium, arrears recorded to him.
// V3.642: seated in a real standing private workplace — a raw ad
// record with no standing seat names no wage (guard v3642).
const owner = citizen({ id: 2, name: 'صاحب المشروع' });
const worker = citizen({ jobThemeId: 'shop', jobCubeId: 7, jobSlot: 0, employerId: 2, birthMonth: -20 });
const privateCube = { id: 7, owner: 'player', themeId: 'shop', secondThemeId: null, privateOwnerId: 2, degraded: false } as Cube;
const ad = {
  id: 'a1', ownerId: 2, cubeId: 7, themeId: 'shop', wage: 20, filledBy: 1,
  unpaidWage: 5, unpaidWageSilver: 50, unpaidWorkerId: 1,
} as PrivateAd;
const priv = citizenWageAmbitionView(worker, state([worker, owner], {
  cubes: [privateCube],
  privateAds: [ad],
  salarySystem: { mode: 'monthly' } as GameState['salarySystem'],
}));
ok(priv.employerKind === 'private' && priv.wageGold === 20, 'private wage from the ad');
ok(priv.linesAr.join(' ').includes('بلا علاوة'), 'private monthly has no premium, declared');
ok(priv.arrearsGold === 5.5 && priv.linesAr.join(' ').includes('متأخرة'), 'recorded arrears shown');

// No job: no invented wage.
const idle = citizenWageAmbitionView(citizen(), state([citizen()]));
ok(idle.wageGold === null && idle.linesAr.join(' ').includes('مفيش راتب'), 'jobless has no wage');

// Ambitious citizen saves: reserve protected, surplus named, essentials free.
const ambitious = citizen({ traits: traits('ambitious'), wealth: 1000 });
const ambView = citizenWageAmbitionView(ambitious, state([ambitious]));
ok(ambView.saving && ambView.reserveGold > 0, 'ambitious protects a reserve');
ok(ambView.linesAr.join(' ').includes('مشروع ورا مشروع'), 'ambitious repeats projects');
ok(ambView.linesAr.join(' ').includes('لا يُمنعان'), 'essentials never gated, declared');

// Balanced citizen who reached his one project: no reserve, limit declared.
const projectCube = { id: 9, owner: 'player', privateOwnerId: 1 } as Cube;
const done = citizen({ traits: traits('balanced') });
const doneView = citizenWageAmbitionView(done, state([done], { cubes: [projectCube] }));
ok(!doneView.saving && doneView.reserveGold === 0, 'satisfied ambition keeps no reserve');
ok(doneView.linesAr.join(' ').includes('مش ترقية'), 'ambition is not a promotion ladder, declared');

// Card reads the one view.
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
ok(card.includes('citizenWageAmbitionView') && card.includes('راتبه وطموحه وادخاره'), 'citizen card shows wage/ambition view');

console.log(`v3305 wage-ambition-saving honesty: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
