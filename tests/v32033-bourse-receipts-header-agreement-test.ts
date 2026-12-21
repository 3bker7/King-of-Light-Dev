// V3.2033 — bourse receipts header printed a fixed plural
// «الإيصالات» before every deal count («الإيصالات: 1 صفقة»,
// «الإيصالات: 2 صفقتان»), while counted headers beside it agree
// through countedVerbAr (V3.2013–V3.2031). Now the header agrees
// («الإيصال: 1 صفقة», «الإيصالان: 2 صفقتان», plural kept at
// zero/three, singular at eleven), and the adjacent total
// pronoun agrees too («مجموعه» 1, «مجموعهما» 2, «مجموعها» 0/3).
// Display only; no bourse rule
// or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2033, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32033-bourse-receipts-header-agreement-test.ts'"));

const lineFor = (totalDeals: number) => {
  const state: any = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
    createSeededRng(7));
  state.bourseReceipts = {
    seq: totalDeals, headHash: 'test', day: 1, lastByResource: {},
    volumeToday: {}, totalDeals, totalQty: totalDeals * 10,
    totalSilver: totalDeals * 25,
  };
  const view = boursePriceDealSourceView(state);
  return { view, line: view.linesAr.find((l) => l.includes('إيصا') && l.includes(':')) };
};

const cases: Array<[number, string, string]> = [
  [0, 'الإيصالات: 0 صفقة.', 'مجموعها 0 وحدة.'],
  [1, 'الإيصال: 1 صفقة.', 'مجموعه 10 وحدات.'],
  [2, 'الإيصالان: 2 صفقتان.', 'مجموعهما 20 وحدة.'],
  [3, 'الإيصالات: 3 صفقات.', 'مجموعها 30 وحدة.'],
  [11, 'الإيصال: 11 صفقة.', 'مجموعه 110 وحدات.'],
];
for (const [n, expected, totalLine] of cases) {
  const { view, line } = lineFor(n);
  ok(`receipts total pronoun agrees at ${n}`,
    view.linesAr.includes(totalLine),
    view.linesAr.filter((l) => l.includes('مجموع')).join(' | '));
  ok(`deals really ${n}`, view.totalDeals === n, `totalDeals=${view.totalDeals}`);
  ok(`receipts header agrees at ${n}`, line === expected, String(line));
  ok(`line under 12 words at ${n}`, !!line && words(line) < 12, String(line));
}

const src = readFileSync('src/game/bourseView.ts', 'utf8');
ok('source uses agreeing receipts header',
  src.includes("countedVerbAr(book?.totalDeals ?? 0, 'الإيصال', 'الإيصالان', 'الإيصالات')"));
ok('no fixed receipts header left',
  !src.includes('`الإيصالات: ${dealsCountAr(book?.totalDeals ?? 0)}.`'));
ok('source uses agreeing receipts total pronoun',
  src.includes("countedVerbAr(book?.totalDeals ?? 0, 'مجموعه', 'مجموعهما', 'مجموعها')"));
ok('no fixed receipts total pronoun left',
  !src.includes('`مجموعها ${unitsCountAr(book?.totalQty ?? 0)}.`'));

let state = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32033 OK ${pass}/${pass}` : `v32033 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
