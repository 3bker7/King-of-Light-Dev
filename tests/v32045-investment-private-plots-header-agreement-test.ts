// V3.2045 — citizen-investment summary printed fixed plural
// header «أراضٍ خاصة 1 أرض» / «2 أرضان» / «11 أرضًا» while the
// counted noun itself agrees via landsCountAr; header now counted
// via countedVerbAr, matching counted headers V3.2013–V3.2044.
// Display only; no private-land rule or frozen-economy number.
import { readFileSync } from 'node:fs';
import {
  citizenInvestmentFinancingProjectContractView,
} from '../src/game/citizenInvestmentView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2045, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32045-investment-private-plots-header-agreement-test.ts'"));

const src = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('source header counted',
  src.includes(
    "countedVerbAr(privatePlots, 'أرض خاصة', 'أرضان خاصتان', 'أراضٍ خاصة')"));
ok('source fixed plural gone',
  !src.includes('`أراضٍ خاصة ${landsCountAr(privatePlots)}'));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const founder = fresh.citizens[0];
const plotsLine = (n: number) => {
  const state = {
    ...fresh,
    cubes: fresh.cubes.map((c, i) => i < n
      ? { ...c, owner: 'player', privateOwnerId: founder.id }
      : c),
  } as unknown as GameState;
  const lines = citizenInvestmentFinancingProjectContractView(state).linesAr;
  return lines.find((l) => l.includes('من سقف')) ?? lines.join(' | ');
};

ok('0 plural kept', plotsLine(0).startsWith('أراضٍ خاصة 0 أرض من سقف'),
  plotsLine(0));
ok('1 singular header', plotsLine(1).startsWith('أرض خاصة 1 أرض من سقف'),
  plotsLine(1));
ok('2 dual header', plotsLine(2).startsWith('أرضان خاصتان 2 أرضان من سقف'),
  plotsLine(2));
ok('3 plural header', plotsLine(3).startsWith('أراضٍ خاصة 3 أراضٍ من سقف'),
  plotsLine(3));
ok('11 singular header', plotsLine(11).startsWith('أرض خاصة 11 أرضًا من سقف'),
  plotsLine(11));
ok('lines under 12 words',
  [0, 1, 2, 3, 11].every((n) => words(plotsLine(n)) < 12));

// 60-tick simulation stays sound.
let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
