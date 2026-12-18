// V3.908 — citizen card spendable surplus overstated for a
// project owner: payroll view used wealth - ambitionReserve,
// while spending discretionaryWealth also deducts the employer
// wage reserve (filled ad wage + unpaid). Align the display.
import { citizenWageAmbitionView } from '../src/game/payroll';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, PrivateAd } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const owner = {
  id: 1, name: 'صاحب مشروع', householdId: 1, birthMonth: -360,
  jobThemeId: null, jobCubeId: null, employerId: null, spouseId: null,
  wealth: 1000, memories: [],
  traits: { ambition: 'ambitious' },
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
} as Citizen;
const ad = {
  id: 'a1', ownerId: 1, cubeId: 7, themeId: 'shop', wage: 20,
  filledBy: 2, unpaidWage: 5,
} as PrivateAd;
type ViewState = Pick<GameState, 'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const state: ViewState = {
  citizens: [owner], cubes: [], privateAds: [ad],
  salarySystem: { mode: 'daily' } as GameState['salarySystem'],
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} },
  totalMonths: 10,
};
const view = citizenWageAmbitionView(owner, state);
const expected = Math.max(0, 1000 - view.reserveGold - 25);
check('surplus deducts employer wage reserve',
  view.linesAr.some((l) => l.includes(`يقدر يصرف فوقها ${expected} ذهب`)),
  view.linesAr.join(' | '));
check('wage reserve named on card',
  view.linesAr.some((l) => l.includes('أجور عماله محجوزة 25')),
  view.linesAr.join(' | '));
check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 908, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3908 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
