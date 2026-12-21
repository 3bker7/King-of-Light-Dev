// V3.2034 — bank-seize fax header printed a fixed plural
// «أراضي لدى بنك الشعب» before every held-plot count
// («أراضي لدى بنك الشعب: 1 قطعة», «…: 2 قطعتان»), and the
// resolved zero branch the same («أراضي بنك الشعب: 0 قطعة»),
// while counted headers beside it agree through countedVerbAr
// (V3.2013–V3.2033). Now the header agrees («الأرض لدى بنك
// الشعب: 1 قطعة», «الأرضان لدى بنك الشعب: 2 قطعتان», plural
// kept at zero/three, singular at eleven). Display only; no
// bank/seize rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { adviseFax } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2034, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32034-bank-seized-lands-header-agreement-test.ts'"));

const fax = (id: string) =>
  ({ id, month: 1, office: 'bank', textAr: 'برقية', status: 'unread' }) as never;

const dataFor = (held: number) => {
  const s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
    createSeededRng(7));
  let taken = 0;
  const cubes = s.cubes.map((c) => {
    if (c.owner === 'neutral' && taken < held) {
      taken++;
      return { ...c, owner: 'bank' as const };
    }
    return c;
  });
  const state = { ...s, cubes } as GameState;
  const realHeld = state.cubes.filter((c) => c.owner === 'bank').length;
  return { realHeld, dataAr: adviseFax(fax(`fax-seize-${held}`), state).dataAr };
};

const cases: Array<[number, string]> = [
  [0, 'الأراضي لدى بنك الشعب: 0 قطعة'],
  [1, 'الأرض لدى بنك الشعب: 1 قطعة'],
  [2, 'الأرضان لدى بنك الشعب: 2 قطعتان'],
  [3, 'الأراضي لدى بنك الشعب: 3 قطع'],
  [11, 'الأرض لدى بنك الشعب: 11 قطعة'],
];
for (const [n, expected] of cases) {
  const { realHeld, dataAr } = dataFor(n);
  ok(`held really ${n}`, realHeld === n, `held=${realHeld}`);
  ok(`seized lands header agrees at ${n}`,
    dataAr.includes(expected), dataAr);
  ok(`line under 12 words at ${n}`,
    dataAr.split('\n').every((l) => words(l) < 12), dataAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses agreeing seized lands header',
  src.includes("countedVerbAr(bankCubes.length, 'الأرض', 'الأرضان', 'الأراضي')"));
ok('no fixed seized lands header left',
  !src.includes('`أراضي لدى بنك الشعب: ${plotsCountAr(bankCubes.length)}'));
ok('no fixed zero seized lands header left',
  !src.includes('`أراضي بنك الشعب: 0 قطعة'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32034 OK ${pass}/${pass}` : `v32034 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
