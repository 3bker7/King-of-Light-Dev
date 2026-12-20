// V3.1740 — clinic/shop face printed fixed counted forms:
// «3 مريض ظهرت أعراضه», cap «12 مريض», shelf «7 وحدة أكل»,
// inbound «2 وحدة», clothing «3 حذاء», while 3-10 takes the
// plural, 2 the dual and 11-99 accusative singular. Now via
// countedNounAr helpers. Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1740, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31740-clinic-shop-counted-noun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const shoes = helpers.shoesCountAr as ((n: number) => string) | undefined;
ok('shoes forms', !!shoes
  && shoes(1) === '1 حذاء' && shoes(2) === '2 حذاءان'
  && shoes(3) === '3 أحذية' && shoes(11) === '11 حذاءً',
  shoes ? [1, 2, 3, 11].map(shoes).join(' / ') : 'helper missing');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;

// Clinic with 3 sick: plural patients + accusative cap.
const clinicState: GameState = {
  ...fresh,
  totalMonths: 10,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
  ),
  citizens: fresh.citizens.map((c, i) =>
    i < 3
      ? { ...c, illness: { diseaseId: 'flu' as const, contractedMonth: 8, monthsSick: 1, stage: 1 as const, treatedMonths: 0, origin: 'environment' as const } }
      : c
  ),
  health: {
    clinicStock: { [makeSlotKey(emptyCube.id, 0)]: 3 },
    clinicLastMonth: {},
  },
};
const clinicView = clinicShopMedicineDoctorShelfView(clinicState, emptyCube.id, 0, true);
const clinicText = clinicView.linesAr.join('\n');
ok('clinic sick plural', clinicText.includes('3 مرضى ظهرت أعراضهم')
  && !clinicText.includes('3 مريض ظهرت'), clinicText);
ok('clinic cap accusative', clinicText.includes('12 مريضًا للعيادة الشغالة')
  && !clinicText.includes('12 مريض للعيادة'), clinicText);

// Shop shelf: 7 bread on shelf, 2 inbound.
const shopState: GameState = {
  ...fresh,
  chains: {
    ...fresh.chains,
    stores: {
      ...fresh.chains.stores,
      [makeSlotKey(shopCube.id, 0)]: {
        ...(fresh.chains.stores[makeSlotKey(shopCube.id, 0)] ?? {}),
        bread: 7,
      } as GameState['chains']['stores'][string],
    },
    jobs: [{
      id: 99940, resource: 'bread', amount: 2,
      fromKey: 'elsewhere', toKey: makeSlotKey(shopCube.id, 0),
      phase: 'to_dest',
    }] as GameState['chains']['jobs'],
  },
};
const shopView = clinicShopMedicineDoctorShelfView(shopState, shopCube.id, 0, true);
const shopText = shopView.linesAr.join('\n');
ok('shelf units plural', shopText.includes('7 وحدات أكل')
  && !shopText.includes('7 وحدة أكل'), shopText);
ok('inbound units dual', shopText.includes('2 وحدتان في الطريق')
  && !shopText.includes('2 وحدة في الطريق'), shopText);

for (const line of [...clinicText.split('\n'), ...shopText.split('\n')]) {
  if (line.trim()) ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/game/clinicShopView.ts', 'utf8');
ok('source counted', src.includes('patientsCountAr(clinic.kingdomSick)')
  && src.includes('patientsCountAr(CLINIC_PATIENTS_PER_MONTH)')
  && src.includes('unitsCountAr(shelfTotal)')
  && src.includes('unitsCountAr(inboundTotal)')
  && src.includes('shoesCountAr(shoes)')
  && !src.includes('${clinic.kingdomSick} مريض')
  && !src.includes('${shelfTotal} وحدة')
  && !src.includes('${inboundTotal} وحدة')
  && !src.includes('${shoes} حذاء'));

let state = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
