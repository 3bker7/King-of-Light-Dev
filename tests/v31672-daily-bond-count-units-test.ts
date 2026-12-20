// V3.1672 — daily-bond counts printed bare with no unit:
// shared-project filled/vacant seats, relationship-ledger
// settled/breached/due contracts, return-summary offers and
// stewardship stock/seats all ended in naked numbers, while the
// lines beside them name «ذهب» / «عقد مستحق» / «مواطنًا».
// Name seats, contracts, offers and stock units.
// Display only, no numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveDailyBond } from '../src/game/dailyBond';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1672, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31672-daily-bond-count-units-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const owner = fresh.citizens[0];
const worker = fresh.citizens[1];
const cube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
const contract = (id: string, status: string) => ({
  id, status, counterpartyCitizenId: owner.id, reasonAr: 'سبب مسجل',
});
const state = {
  ...fresh,
  landRequests: [{
    citizenId: owner.id, businessThemeId: 'shop',
    planTotal: 320, totalCost: 320, grantAsk: 40,
  }],
  supplyContracts: [
    contract('c1', 'settled'), contract('c2', 'breached'),
    contract('c3', 'promised'),
  ],
  privateAds: [
    { id: 'ad1', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 12, filledBy: worker.id },
    { id: 'ad2', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 12, filledBy: null },
  ],
  cubes: fresh.cubes.map((c) => c.id === cube.id
    ? { ...c, themeId: 'shop', privateOwnerId: owner.id } : c),
  chains: {
    ...fresh.chains,
    stores: { ...fresh.chains.stores, [`${cube.id}:0`]: { bread: 30 } },
  },
} as unknown as GameState;
const bond = deriveDailyBond(state);
const shared = bond.sharedProjectAr.join('\n');
const relations = bond.relationsAr.join('\n');
const steward = bond.stewardshipAr.join('\n');

ok('shared seats name seats',
  shared.includes('مقاعد خاصة ممتلئة 1 مقعدًا وشاغرة 1 مقعدًا'), shared);
ok('relations name contracts',
  relations.includes('مسوّاة 1 عقدًا، مخلّة 1 عقدًا، قائمة 1 عقدًا'),
  relations);
ok('stewardship stock names units',
  steward.includes('مخزون 30 وحدة'), steward);
ok('stewardship seats name seats',
  steward.includes('مقاعد 1 مقعدًا من 2 مقعدًا'), steward);
const bondSrc = readFileSync('src/game/dailyBond.ts', 'utf8');
ok('return offers name offers',
  bondSrc.includes('${offers.length} عرضًا اعتماد حقيقي'),
  'bare offers count');
const allLines = [
  ...bond.sharedProjectAr, ...bond.relationsAr,
  ...bond.returnSummaryAr, ...bond.stewardshipAr,
].flatMap((l) => l.split('\n'));
ok('every line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31672-daily-bond-count-units: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
