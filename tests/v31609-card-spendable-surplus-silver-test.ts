// V3.1609 — the citizen card's spendable-surplus line named whole
// gold only («يقدر يصرف فوقها 40 ذهب»), hiding the saver's real
// wageSilver purse (up to 99.5 silver he can spend), and the wage
// reserve line hid unpaidWageSilver the same way. Both lines must
// name gold and silver exactly; reserve/gate logic is untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, PrivateAd } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1609, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31609-card-spendable-surplus-silver-test.ts'"));

type ViewState = Pick<GameState, 'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const saver = (wealth: number, wageSilver: number) => ({
  id: 1, name: 'مدخر', householdId: 1, birthMonth: -360,
  jobThemeId: null, jobCubeId: null, employerId: null, spouseId: null,
  wealth, wageSilver, memories: [],
  traits: { ambition: 'ambitious' },
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
} as Citizen);
const state = (citizens: Citizen[], privateAds: PrivateAd[] = []): ViewState => ({
  citizens, cubes: [], privateAds,
  salarySystem: { mode: 'daily' } as GameState['salarySystem'],
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} },
  totalMonths: 10,
});

const ad = {
  id: 'a1', ownerId: 1, cubeId: 7, themeId: 'shop', wage: 20,
  filledBy: 2, unpaidWage: 5, unpaidWageSilver: 50.5,
} as PrivateAd;
const rich = saver(1000, 99.5);
const view = citizenWageAmbitionView(rich, state([rich], [ad]));
const expectedSurplus = 1000.995 - view.reserveGold - 25.505;
ok('surplus names purse silver and unpaid silver',
  view.linesAr.includes(`يقدر يصرف فوقها ${formatGoldAmountAr(expectedSurplus)}.`),
  view.linesAr.join(' | '));
ok('wage reserve names unpaid silver',
  view.linesAr.includes('أجور عماله محجوزة 25 ذهب و50.5 فضة.'),
  view.linesAr.join(' | '));

const reserve = view.reserveGold;
const silverOnly = saver(reserve, 99.5);
const silverView = citizenWageAmbitionView(silverOnly, state([silverOnly]));
ok('silver-only surplus stays silver',
  silverView.linesAr.includes('يقدر يصرف فوقها 99.5 فضة.'),
  silverView.linesAr.join(' | '));

const forged = saver(reserve, 500);
const forgedView = citizenWageAmbitionView(forged, state([forged]));
ok('forged purse silver clamped at fraction cap',
  forgedView.linesAr.includes('يقدر يصرف فوقها 99.5 فضة.'),
  forgedView.linesAr.join(' | '));

const nan = saver(reserve, NaN);
const nanView = citizenWageAmbitionView(nan, state([nan]));
ok('NaN purse silver reads zero surplus',
  nanView.linesAr.includes('يقدر يصرف فوقها 0 ذهب.'),
  nanView.linesAr.join(' | '));

for (const line of view.linesAr.filter((l) =>
  l.startsWith('يقدر يصرف') || l.startsWith('أجور عماله'))) {
  ok('surplus/reserve line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
  ok('surplus/reserve line grammar gate passes', checkGrammar(line).pass, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31609 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
