// V3.1572 — monthly tool-service ledger labels named raw silver
// counts (and bare numbers) although a real kingdom's repair fees
// and consumable purchases pass one gold, hiding the gold part.
import { readFileSync } from 'node:fs';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { wholesalePrice } from '../src/game/pricing';
import { makeSlotKey } from '../src/game/production';
import { formatSilverAr } from '../src/game/silver';
import { runMonthlyToolService } from '../src/game/toolService';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1572, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31572-tool-service-silver-name-test.ts'"));

const prices = createInitialPrices();

function fixture(privateMills: number, crownMills: number) {
  const state = createFreshGameState(99);
  const templateCube = state.cubes[0];
  const mkCube = (over: Partial<Cube>): Cube => ({
    ...templateCube, themeId: null, secondThemeId: null,
    privateOwnerId: null, privateIntendedTheme: null,
    collateralLoanId: null, residenceRight: null, owner: 'player',
    degraded: false, builtAt: 1, ...over,
  });
  const smith = mkCube({ id: 9200, themeId: 'blacksmith', privateOwnerId: 9202 });
  const mills: Cube[] = [];
  for (let i = 0; i < privateMills; i++) {
    mills.push(mkCube({ id: 9300 + i, themeId: 'mill', privateOwnerId: 9201 }));
  }
  for (let i = 0; i < crownMills; i++) {
    mills.push(mkCube({ id: 9400 + i, themeId: 'mill' }));
  }
  const template = state.citizens[0];
  const citizens: Citizen[] = [
    { ...template, id: 9201, wealth: 1000, jobCubeId: null, birthMonth: 70 } as Citizen,
    { ...template, id: 9202, wealth: 0, jobCubeId: null, birthMonth: 70 } as Citizen,
    { ...template, id: 9203, wealth: 0, jobCubeId: smith.id, jobSlot: 0,
      jobThemeId: 'blacksmith', employerId: 9202, birthMonth: 70 } as Citizen,
    { ...template, id: 9204, wealth: 0, jobCubeId: smith.id, jobSlot: 0,
      jobThemeId: 'blacksmith', employerId: 9202, birthMonth: 70 } as Citizen,
  ];
  const cubes = [...mills, smith];
  return runMonthlyToolService({
    cubes, citizens,
    staffedSlots: new Set(cubes.map((c) => makeSlotKey(c.id, 0))),
    prices, warehouse: { ...state.warehouse, tools: 500 },
    gold: 1000, citizenWealth: 1000,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30, totalMonths: 100,
  });
}

const wordsUnder12 = (label: string) => label.split('\n').every((seg) =>
  seg.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12);

// 30 private + 30 crown mills: every amount passes one gold.
{
  const res = fixture(30, 30);
  const fee = res.stats.repairFee;
  const privateCollected = 30 * 2 * fee;
  const crownCollected = 30 * 2 * fee;
  const collected = privateCollected + crownCollected;
  const consumablePaid = 30 * wholesalePrice('tools', prices);
  ok('fixture amounts pass one gold',
    collected > 100 && privateCollected > 100 && crownCollected > 100
      && consumablePaid > 100,
    JSON.stringify({ fee, collected, privateCollected, consumablePaid }));

  const repair = res.ledgerItems.find((i) => i.labelAr.includes('صيانة عدد'))?.labelAr ?? '';
  ok('repair label present', !!repair, JSON.stringify(res.ledgerItems));
  ok('repair collected names gold and silver',
    repair.includes(`جُمع ${formatSilverAr(collected)}`), repair);
  ok('repair private share names gold and silver',
    repair.includes(`خاص ${formatSilverAr(privateCollected)}`), repair);
  ok('repair crown share names gold and silver',
    repair.includes(`تاج ${formatSilverAr(crownCollected)}`), repair);
  ok('repair provider pay names gold and silver',
    repair.includes(`الخواص ${formatSilverAr(collected)}`), repair);
  ok('repair label not raw silver', !repair.includes(`${collected} فضة`), repair);
  ok('repair label lines under 12 words', wordsUnder12(repair), repair);

  const consumable = res.ledgerItems.find((i) => i.labelAr.includes('مواد مستهلكة'))?.labelAr ?? '';
  ok('consumable label present', !!consumable, JSON.stringify(res.ledgerItems));
  ok('consumable paid names gold and silver',
    consumable.includes(`(${formatSilverAr(consumablePaid)})`), consumable);
  ok('consumable label not raw silver',
    !consumable.includes(`${consumablePaid} فضة`), consumable);
  ok('consumable label lines under 12 words', wordsUnder12(consumable), consumable);
}

// Under one gold: silver naming unchanged.
{
  const res = fixture(1, 0);
  const fee = res.stats.repairFee;
  const collected = 2 * fee;
  const repair = res.ledgerItems.find((i) => i.labelAr.includes('صيانة عدد'))?.labelAr ?? '';
  ok('under-gold repair keeps silver naming',
    repair.includes(`جُمع ${formatSilverAr(collected)}`), repair);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31572 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
