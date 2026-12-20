// V3.1490 — building-alert faces showed bare decimal gold: the
// treasury/palace values and a private owner's funds include their
// silver purse (gold + silver/100), and the waiting-project bill
// adds material silver/100, so the alert card printed «خزينتك
// 11.25 ذهب» while every other face names «11 ذهب و25 فضة». Alert
// amounts now use the silver denomination; no logic change.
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
const decimalGold = /\d+\.\d+\s*ذهب/;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1490, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31490-alert-gold-silver-test.ts'"));

const fresh = createFreshGameState(5);
const cube = (over: any = {}) => ({
  ...fresh.cubes[0], id: 10, row: 5, col: 5, owner: 'player',
  themeId: 'bakery', secondThemeId: null, degraded: false,
  shortage: null, secondShortage: null,
  privateOwnerId: null, privateIntendedTheme: null, ...over,
});

// Crown degraded: treasury and palace silver purses named, not decimal.
{
  const alerts = deriveBuildingAlerts({
    cubes: [cube({ degraded: true })] as any,
    citizens: [], landRequests: [],
    gold: 11, treasurySilver: 25, palaceGold: 3, palaceSilver: 50,
  });
  const a = alerts.find((x) => x.kind === 'degraded');
  ok('crown alert treasury names gold and silver',
    !!a && a.detailAr.includes('خزينتك 11 ذهب و25 فضة'), a?.detailAr);
  ok('crown alert palace names gold and silver',
    !!a && a.detailAr.includes('قصر الشعب 3 ذهب و50 فضة'), a?.detailAr);
  ok('crown alert no decimal gold',
    !!a && !decimalGold.test(a.detailAr), a?.detailAr);
  ok('crown alert lines under 12 words',
    !!a && a.detailAr.split('\n').every((l) => words(l) < 12), a?.detailAr);
}

// Private degraded: owner's wage silver named, not decimal.
{
  const owner: any = {
    ...fresh.citizens[0], id: 42, wealth: 10, wageSilver: 25,
    jobCubeId: null, jobThemeId: null,
  };
  const alerts = deriveBuildingAlerts({
    cubes: [cube({ degraded: true, privateOwnerId: 42 })] as any,
    citizens: [owner], landRequests: [], gold: 0,
  });
  const a = alerts.find((x) => x.kind === 'degraded');
  ok('private alert owner funds name gold and silver',
    !!a && a.detailAr.includes('معاه 10 ذهب و25 فضة'), a?.detailAr);
  ok('private alert no decimal gold',
    !!a && !decimalGold.test(a.detailAr + (a.remedyAr ?? '')),
    a?.detailAr);
  ok('private alert lines under 12 words',
    !!a && (a.detailAr + '\n' + (a.remedyAr ?? ''))
      .split('\n').every((l) => words(l) < 12), a?.detailAr);
}

// Waiting project: bill parts carry material silver, no decimal gold.
{
  const owner: any = {
    ...fresh.citizens[0], id: 42, wealth: 1, wageSilver: 25,
    jobCubeId: null, jobThemeId: null,
  };
  const alerts = deriveBuildingAlerts({
    cubes: [cube({
      themeId: null, privateOwnerId: 42, privateIntendedTheme: 'shop',
    })] as any,
    citizens: [owner], landRequests: [], warehouse: {} as any,
  });
  const a = alerts.find((x) => x.kind === 'project_waiting');
  ok('project alert owner funds name gold and silver',
    !!a && a.detailAr.includes('ومعاه 1 ذهب و25 فضة'), a?.detailAr);
  ok('project alert no decimal gold',
    !!a && !decimalGold.test(a.detailAr), a?.detailAr);
  ok('project alert lines under 12 words',
    !!a && a.detailAr.split('\n').every((l) => words(l) < 12), a?.detailAr);
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
