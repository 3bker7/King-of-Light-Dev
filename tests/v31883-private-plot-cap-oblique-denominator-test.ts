// V3.1883 — private-plot cap denominator after «من»/«سقف» printed
// the nominative dual («من 2 قطعتان», «سقف 2 أرضان») while sibling
// counted faces use the oblique dual after a preposition
// («من 2 زوجين ممكنين» V3.1882). Cap is floor(owned/2), so 2 is
// reachable with 4-5 owned lands. Now via plotsObjectCountAr and
// the existing landsObjectCountAr. Display only.
import { readFileSync } from 'node:fs';
import * as countNounAr from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { GAME_VERSION } from '../src/game/updateGuard';

const h = countNounAr as Record<string, unknown>;
const plotsObjectCountAr = h.plotsObjectCountAr as
  ((n: number) => string) | undefined;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1883, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31883-private-plot-cap-oblique-denominator-test.ts'"));

for (const [n, want] of [
  [1, '1 قطعة'], [2, '2 قطعتين'],
  [3, '3 قطع'], [11, '11 قطعة'],
] as Array<[number, string]>) {
  ok(`plots oblique ${want}`,
    plotsObjectCountAr?.(n) === want,
    String(plotsObjectCountAr?.(n)));
  ok(`line under 12 words ${want}`,
    words(`سقف الأراضي الخاصة ممتلئ: 2 قطعتان من ${want}`) < 12, want);
}

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = citizenInvestmentFinancingProjectContractView(state as never);
ok('no nominative dual cap live',
  !view.linesAr.join('\n').includes('سقف 2 أرضان'),
  view.linesAr.join(' | '));
ok('every line under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join(' | '));

const inv = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
const priv = readFileSync('src/game/privateLand.ts', 'utf8');
ok('no nominative plots denominator source',
  !inv.includes('من ${plotsCountAr(getPrivatePlotCap(state.cubes))}')
  && !priv.includes('من ${plotsCountAr(privatePlotCap)}'));
ok('oblique plots denominator source',
  inv.includes('من ${plotsObjectCountAr(getPrivatePlotCap(state.cubes))}')
  && priv.includes('من ${plotsObjectCountAr(privatePlotCap)}'));
ok('no nominative lands cap source',
  !inv.includes('من سقف ${landsCountAr(privatePlotCap)}'));
ok('oblique lands cap source',
  inv.includes('من سقف ${landsObjectCountAr(privatePlotCap)}'));

for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
