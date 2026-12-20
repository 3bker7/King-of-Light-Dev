// V3.1590 — the citizen-card daily-wage line named the daily
// due as a raw silver count («يوميًا نحو 3334 فضة» at the
// owner's own 1,000-gold/month anchor) although it passes one
// gold many times over, hiding the gold part. Both private and
// crown daily lines now name gold/silver through formatSilverAr;
// under-gold stays silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { dailyWageSilver, formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1590, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31590-daily-wage-silver-name-test.ts'"));

ok('anchor daily due passes gold', dailyWageSilver(1000, 15) === 3334,
  String(dailyWageSilver(1000, 15)));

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
const cube: any = {
  id: 7, owner: 'player', themeId: 'shop', secondThemeId: null,
  privateOwnerId: 99, degraded: false,
};
const view = (wage: number) => citizenWageAmbitionView(mk(), {
  citizens: [mk(), owner], cubes: [cube],
  privateAds: [{ id: 'a1', ownerId: 99, cubeId: 7, themeId: 'shop', wage, filledBy: 1 }] as any,
  salarySystem: { mode: 'daily' } as any,
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} } as any,
  totalMonths: TM,
});

const big = view(1000);
const bigLine = big.linesAr.find((l) => l.includes('يوميًا')) ?? '';
ok('big daily wage names gold part',
  bigLine.includes('33 ذهب و34 فضة'), big.linesAr.join(' | '));
ok('big daily wage not raw silver count',
  !/\d{3,}\s*فضة/.test(bigLine), bigLine);

const small = view(1);
const smallLine = small.linesAr.find((l) => l.includes('يوميًا')) ?? '';
ok('under-gold daily wage stays silver',
  /يوميًا نحو 4 فضة/.test(smallLine) && !smallLine.includes('ذهب'),
  small.linesAr.join(' | '));

for (const line of [...big.linesAr, ...small.linesAr]) {
  ok('grammar gate passes', checkGrammar(line).pass, line);
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

const payroll = readFileSync('src/game/payroll.ts', 'utf8');
ok('no raw daily-wage silver line left',
  !payroll.includes('${dailyWageSilver(wageGold, 15)} فضة'));
ok('formatSilverAr names anchor due',
  formatSilverAr(3334) === '33 ذهب و34 فضة', formatSilverAr(3334));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31590 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
