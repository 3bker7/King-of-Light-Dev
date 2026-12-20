// V3.1624 — degraded/project alert faces still added raw input
// treasury/palace/owner silver: forged 9000 silver invented +90
// gold on the player's face, NaN hid real gold, negative
// subtracted gold, and forged owner silver could claim his funds
// cover upkeep they do not. All now use treasuryExactGold like
// sibling wallet faces (forged clamped 99.5, NaN/negative zero).
// Display/warning only; no frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1624, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31624-alert-treasury-exact-test.ts'"));

const src = readFileSync('src/game/buildingAlerts.ts', 'utf8');
ok('no raw input treasury silver face',
  !src.includes('input.gold + (input.treasurySilver ?? 0) / 100'));
ok('no raw input palace silver face',
  !src.includes('input.palaceGold + (input.palaceSilver ?? 0) / 100'));
ok('no raw owner wage silver face',
  !src.includes('(owner.wageSilver ?? 0) / 100'));

const fresh = createFreshGameState(5);
const cube = (over: any = {}) => ({
  ...fresh.cubes[0], id: 10, row: 5, col: 5, owner: 'player',
  themeId: 'bakery', secondThemeId: null, degraded: false,
  shortage: null, secondShortage: null,
  privateOwnerId: null, privateIntendedTheme: null, ...over,
});
const crown = (treasurySilver: number, palaceSilver: number) =>
  deriveBuildingAlerts({
    cubes: [cube({ degraded: true })] as any,
    citizens: [], landRequests: [],
    gold: 11, treasurySilver, palaceGold: 3, palaceSilver,
  }).find((x) => x.kind === 'degraded');

const forged = crown(9000, 9000);
ok('forged treasury silver invents no gold',
  !!forged && forged.detailAr.includes('خزينتك 11 ذهب و99.5 فضة'),
  forged?.detailAr);
ok('forged palace silver invents no gold',
  !!forged && forged.detailAr.includes('قصر الشعب 3 ذهب و99.5 فضة'),
  forged?.detailAr);
const nan = crown(NaN, NaN);
ok('nan silver keeps real treasury gold',
  !!nan && nan.detailAr.includes('خزينتك 11 ذهب.'), nan?.detailAr);
ok('nan silver keeps real palace gold',
  !!nan && nan.detailAr.includes('قصر الشعب 3 ذهب.'), nan?.detailAr);
const neg = crown(-5000, -5000);
ok('negative silver subtracts nothing',
  !!neg && neg.detailAr.includes('خزينتك 11 ذهب.') &&
    neg.detailAr.includes('قصر الشعب 3 ذهب.'), neg?.detailAr);
const real = crown(99.5, 25);
ok('real half silver kept',
  !!real && real.detailAr.includes('خزينتك 11 ذهب و99.5 فضة') &&
    real.detailAr.includes('قصر الشعب 3 ذهب و25 فضة'), real?.detailAr);
ok('crown alert lines under 12 words',
  !!real && real.detailAr.split('\n').every((l) => words(l) < 12),
  real?.detailAr);

// Private degraded: forged owner silver must not claim coverage.
{
  const owner: any = {
    ...fresh.citizens[0], id: 42, wealth: 0, wageSilver: 9000,
    jobCubeId: null, jobThemeId: null,
  };
  const a = deriveBuildingAlerts({
    cubes: [cube({
      degraded: true, privateOwnerId: 42, secondThemeId: 'clinic',
    })] as any,
    citizens: [owner], landRequests: [], gold: 0, totalMonths: 24,
  }).find((x) => x.kind === 'degraded');
  ok('forged owner silver invents no gold',
    !!a && a.detailAr.includes('معاه 99.5 فضة'), a?.detailAr);
  ok('forged owner silver claims no coverage',
    !!a && a.remedyAr.includes('ناقصه'), a?.remedyAr);
  ok('private alert lines under 12 words',
    !!a && (a.detailAr + '\n' + a.remedyAr)
      .split('\n').every((l) => words(l) < 12), a?.detailAr);
}

// Waiting project: NaN owner silver must not hide his real gold.
{
  const owner: any = {
    ...fresh.citizens[0], id: 42, wealth: 10, wageSilver: NaN,
    jobCubeId: null, jobThemeId: null,
  };
  const a = deriveBuildingAlerts({
    cubes: [cube({
      themeId: null, privateOwnerId: 42, privateIntendedTheme: 'shop',
    })] as any,
    citizens: [owner], landRequests: [], warehouse: {} as any,
  }).find((x) => x.kind === 'project_waiting');
  ok('nan owner silver keeps real gold',
    !!a && a.detailAr.includes('ومعاه 10 ذهب'), a?.detailAr);
  ok('project alert lines under 12 words',
    !!a && a.detailAr.split('\n').every((l) => words(l) < 12),
    a?.detailAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31624 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
