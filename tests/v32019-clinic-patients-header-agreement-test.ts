// V3.2019 — clinic face header printed a fixed plural
// («المرضى: في المملكة 1 مريض ظهرت أعراضه» and «2 مريضان»),
// while the Inspector clinic header beside it agrees through
// countedVerbAr (V3.2015). The clinic header now uses the same
// helper, and the symptoms pronoun keeps the plural at zero
// («0 مريض ظهرت أعراضهم», not «أعراضه»). Display only; no
// clinic rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2019, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32019-clinic-patients-header-agreement-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;

function clinicLine(sick: number): string {
  const state: GameState = {
    ...fresh,
    totalMonths: 10,
    cubes: fresh.cubes.map((c) =>
      c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
    ),
    citizens: Array.from({ length: Math.max(fresh.citizens.length, sick) },
      (_, i) => {
        const c = fresh.citizens[i % fresh.citizens.length];
        return i < sick
          ? { ...c, id: 7000 + i, illness: { diseaseId: 'flu' as const, contractedMonth: 8, monthsSick: 1, stage: 1 as const, treatedMonths: 0, origin: 'environment' as const } }
          : { ...c, id: 7000 + i, illness: null };
      }),
    health: {
      clinicStock: { [makeSlotKey(emptyCube.id, 0)]: 3 },
      clinicLastMonth: {},
    },
  };
  const view = clinicShopMedicineDoctorShelfView(state, emptyCube.id, 0, true);
  return view.linesAr.join('\n').split('\n')
    .find((l) => l.includes('في المملكة') && l.includes('ظهرت')) ?? '';
}

const cases: Array<[number, string]> = [
  [0, 'المرضى: في المملكة 0 مريض ظهرت أعراضهم،'],
  [1, 'المريض: في المملكة 1 مريض ظهرت أعراضه،'],
  [2, 'المريضان: في المملكة 2 مريضان ظهرت أعراضهما،'],
  [3, 'المرضى: في المملكة 3 مرضى ظهرت أعراضهم،'],
  [11, 'المريض: في المملكة 11 مريضًا ظهرت أعراضهم،'],
];
for (const [sick, expected] of cases) {
  ok(`clinic header agrees at ${sick}`, clinicLine(sick) === expected,
    clinicLine(sick));
  ok(`clinic header under 12 words at ${sick}`,
    words(clinicLine(sick)) < 12, clinicLine(sick));
}

const src = readFileSync('src/game/clinicShopView.ts', 'utf8');
ok('source header counted via countedVerbAr',
  src.includes("countedVerbAr(clinic.kingdomSick, 'المريض', 'المريضان', 'المرضى')"));
ok('no fixed plural header left', !src.includes('`المرضى: في المملكة'));

let state = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32019 OK ${pass}/${pass}` : `v32019 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
