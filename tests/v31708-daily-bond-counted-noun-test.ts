// V3.1708 — daily-bond face printed one fixed counted form
// for every seat/contract/offer/unit count («3 مقعدًا»,
// «3 عقدًا», «3 عقد مستحق», «7 وحدة»), while Arabic 3-10
// takes the plural, 2 the dual, 1 the singular and 11-99
// the accusative singular via the V3.1689 countedNounAr
// helper. Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1708, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31708-daily-bond-counted-noun-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const owner = fresh.citizens[0];
const worker = fresh.citizens[1];
const cube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
const contract = (id: string, status: string) => ({
  id, status, counterpartyCitizenId: owner.id, reasonAr: 'سبب مسجل',
});
const contracts = (settled: number, breached: number, due: number) => [
  ...Array.from({ length: settled }, (_, i) => contract(`s${i}`, 'settled')),
  ...Array.from({ length: breached }, (_, i) => contract(`b${i}`, 'breached')),
  ...Array.from({ length: due }, (_, i) => contract(`d${i}`, 'promised')),
];
const ads = (filled: number, vacant: number) => [
  ...Array.from({ length: filled }, (_, i) => ({
    id: `f${i}`, ownerId: owner.id, cubeId: cube.id, themeId: 'shop',
    wage: 12, filledBy: worker.id,
  })),
  ...Array.from({ length: vacant }, (_, i) => ({
    id: `v${i}`, ownerId: owner.id, cubeId: cube.id, themeId: 'shop',
    wage: 12, filledBy: null,
  })),
];
const makeState = (filled: number, vacant: number,
  settled: number, breached: number, due: number, stock: number,
  withRequest = true) => ({
  ...fresh,
  landRequests: withRequest ? [{
    citizenId: owner.id, businessThemeId: 'shop',
    planTotal: 320, totalCost: 320, grantAsk: 40,
  }] : [],
  supplyContracts: contracts(settled, breached, due),
  privateAds: ads(filled, vacant),
  cubes: fresh.cubes.map((c) => c.id === cube.id
    ? { ...c, themeId: 'shop', privateOwnerId: owner.id } : c),
  chains: {
    ...fresh.chains,
    stores: { ...fresh.chains.stores, [`${cube.id}:0`]: { bread: stock } },
  },
} as unknown as GameState);

const bond = deriveDailyBond(makeState(3, 2, 3, 2, 3, 7));
const shared = bond.sharedProjectAr.join('\n');
const relations = bond.relationsAr.join('\n');
const ret = bond.returnSummaryAr.join('\n');
const steward = bond.stewardshipAr.join('\n');
ok('shared seats 3 plural, 2 dual',
  shared.includes('مقاعد خاصة ممتلئة 3 مقاعد وشاغرة 2 مقعدان'), shared);
ok('relations contracts plural and dual',
  relations.includes('مسوّاة 3 عقود، مخلّة 2 عقدان، قائمة 3 عقود'),
  relations);
ok('return due contracts plural with adjective',
  ret.includes('قرار يهم الآن: 3 عقود مستحقة أوله مع'), ret);
ok('stewardship stock 7 plural',
  steward.includes('مخزون 7 وحدات'), steward);
ok('stewardship seats 3 of 5 plural',
  steward.includes('مقاعد 3 مقاعد من 5 مقاعد'), steward);

const dual = deriveDailyBond(makeState(0, 0, 0, 0, 2, 2, false));
ok('shared due 2 dual with adjective',
  dual.sharedProjectAr.join('\n').includes('2 عقدان مستحقان مع:'),
  dual.sharedProjectAr.join('\n'));
ok('stewardship stock 2 dual',
  dual.stewardshipAr.join('\n').includes('مخزون 2 وحدتان'),
  dual.stewardshipAr.join('\n'));

const many = deriveDailyBond(makeState(1, 11, 1, 11, 1, 11));
ok('shared seats 1 singular, 11 accusative',
  many.sharedProjectAr.join('\n')
    .includes('مقاعد خاصة ممتلئة 1 مقعد وشاغرة 11 مقعدًا'),
  many.sharedProjectAr.join('\n'));
ok('relations contracts 1 singular, 11 accusative',
  many.relationsAr.join('\n')
    .includes('مسوّاة 1 عقد، مخلّة 11 عقدًا، قائمة 1 عقد'),
  many.relationsAr.join('\n'));
ok('return due 1 singular with adjective',
  many.returnSummaryAr.join('\n')
    .includes('قرار يهم الآن: 1 عقد مستحق أوله مع'),
  many.returnSummaryAr.join('\n'));
ok('stewardship stock 11 accusative',
  many.stewardshipAr.join('\n').includes('مخزون 11 وحدة'),
  many.stewardshipAr.join('\n'));
ok('stewardship seats 1 of 12 forms',
  many.stewardshipAr.join('\n').includes('مقاعد 1 مقعد من 12 مقعدًا'),
  many.stewardshipAr.join('\n'));

const allLines = [bond, dual, many].flatMap((b) => [
  ...b.sharedProjectAr, ...b.relationsAr,
  ...b.returnSummaryAr, ...b.stewardshipAr,
]).flatMap((l) => l.split('\n'));
ok('every line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// Source scan: no raw fixed-form count remains in the face,
// including the return-summary offers branch.
const src = readFileSync('src/game/dailyBond.ts', 'utf8');
ok('no raw seat/contract/unit count in daily-bond face',
  !/\} (مقعدًا|عقدًا|وحدة)(?![\u0600-\u06FF])/.test(src), 'raw form remains');
ok('no raw due-contract/offer phrase in daily-bond face',
  !src.includes('} عقد مستحق') && !src.includes('} عرضًا اعتماد'),
  'raw phrase remains');

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
