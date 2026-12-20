// V3.1793 — clinic/shop stock faces printed bare/fixed counts:
// medicine «مخزون العيادة دي 3 من 24 وحدة», shelf bread
// «منها 2 خبز» with no unit, clothing «2 لبس» fixed singular,
// while 2 takes the dual, 3-10 the plural and 11-99 the
// accusative singular. Now via countedNounAr helpers.
// Display only.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1793, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31793-clinic-shop-stock-counted-noun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const clothes = helpers.clothesCountAr as ((n: number) => string) | undefined;
ok('clothes forms', !!clothes
  && clothes(1) === '1 لبس' && clothes(2) === '2 لبسان'
  && clothes(3) === '3 ملابس' && clothes(11) === '11 لبسًا'
  && clothes(103) === '103 ملابس',
  clothes ? [1, 2, 3, 11, 103].map(clothes).join(' / ') : 'helper missing');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;

const clinicWithStock = (stock: number): string => {
  const state: GameState = {
    ...fresh,
    totalMonths: 10,
    cubes: fresh.cubes.map((c) =>
      c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
    ),
    health: {
      clinicStock: { [makeSlotKey(emptyCube.id, 0)]: stock },
      clinicLastMonth: {},
    },
  };
  return clinicShopMedicineDoctorShelfView(state, emptyCube.id, 0, true)
    .linesAr.join('\n');
};
ok('medicine stock dual', clinicWithStock(2).includes('2 وحدتان من 24 وحدة')
  && !clinicWithStock(2).includes('دي 2 من 24 وحدة'), clinicWithStock(2));
ok('medicine stock plural', clinicWithStock(3).includes('3 وحدات من 24 وحدة')
  && !clinicWithStock(3).includes('دي 3 من 24 وحدة'), clinicWithStock(3));
ok('medicine stock many', clinicWithStock(11).includes('11 وحدة من 24 وحدة'),
  clinicWithStock(11));

// Shop shelf: 2 bread on shelf names its unit dual.
const shopState: GameState = {
  ...fresh,
  chains: {
    ...fresh.chains,
    stores: {
      ...fresh.chains.stores,
      [makeSlotKey(shopCube.id, 0)]: {
        ...(fresh.chains.stores[makeSlotKey(shopCube.id, 0)] ?? {}),
        bread: 2,
      } as GameState['chains']['stores'][string],
    },
    jobs: [],
  },
};
const shopText = clinicShopMedicineDoctorShelfView(shopState, shopCube.id, 0, true)
  .linesAr.join('\n');
ok('shelf bread unit dual', shopText.includes('منها 2 وحدتان خبز')
  && !shopText.includes('منها 2 خبز'), shopText);

// Clothing shop: 2 clothes dual, 11 accusative.
const clothingWith = (n: number): string => {
  const state: GameState = {
    ...fresh,
    cubes: fresh.cubes.map((c) =>
      c.id === emptyCube.id ? { ...c, themeId: 'clothing_shop' as const } : c
    ),
    chains: {
      ...fresh.chains,
      stores: {
        ...fresh.chains.stores,
        [makeSlotKey(emptyCube.id, 0)]: {
          ...(fresh.chains.stores[makeSlotKey(emptyCube.id, 0)] ?? {}),
          clothes: n,
          shoes: 3,
        } as GameState['chains']['stores'][string],
      },
      jobs: [],
    },
  };
  return clinicShopMedicineDoctorShelfView(state, emptyCube.id, 0, true)
    .linesAr.join('\n');
};
ok('clothes dual', clothingWith(2).includes('2 لبسان و3 أحذية')
  && !clothingWith(2).includes('2 لبس و'), clothingWith(2));
ok('clothes many', clothingWith(11).includes('11 لبسًا و3 أحذية')
  && !clothingWith(11).includes('11 لبس و'), clothingWith(11));

for (const line of [...clinicWithStock(3).split('\n'), ...shopText.split('\n'),
  ...clothingWith(2).split('\n')]) {
  if (line.trim()) ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/game/clinicShopView.ts', 'utf8');
ok('source counted', src.includes('unitsCountAr(clinic.stock)')
  && src.includes('unitsCountAr(CLINIC_MEDICINE_CAPACITY)')
  && src.includes('unitsCountAr(shelfBread)')
  && src.includes('clothesCountAr(clothes)')
  && !src.includes('${clinic.stock} من')
  && !src.includes('${shelfBread} ${RETAIL_FOOD_AR.bread}')
  && !src.includes('${clothes} لبس'));

let state = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
