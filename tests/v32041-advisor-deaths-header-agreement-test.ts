// V3.2041 — advisor registry fax deaths header printed fixed
// plural «وفيات السجل الأبدي: 1 متوفى» / «2 متوفيان» /
// «11 متوفى» in both registry branches, while counted headers
// agree via countedVerbAr (V3.2013–V3.2040).
// Display only; no registry, burial or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { countedVerbAr, deceasedCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2041, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32041-advisor-deaths-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'وفاة السجل الأبدي', 'وفيتا السجل الأبدي', 'وفيات السجل الأبدي')}: ${deceasedCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  header(0) === 'وفيات السجل الأبدي: 0 متوفى'
  && header(1) === 'وفاة السجل الأبدي: 1 متوفى'
  && header(2) === 'وفيتا السجل الأبدي: 2 متوفيان'
  && header(3) === 'وفيات السجل الأبدي: 3 متوفون'
  && header(11) === 'وفاة السجل الأبدي: 11 متوفى',
  [0, 1, 2, 3, 11].map(header).join(' // '));

const fax = (id: string, office: string) =>
  ({ id, month: 1, office, textAr: 'برقية', status: 'unread' }) as never;

// n eternal-record entries, so the count is the game's true
// totalDeceased, never a forged display number.
const dataFor = (n: number) => {
  const s = createFreshGameState();
  const s2: GameState = {
    ...s,
    eternalRecord: Array.from({ length: n }, () => ({})) as never,
  };
  return adviseFax(fax('fax-death-1', 'registry'), s2).dataAr;
};

for (const n of [0, 1, 2, 3, 11]) {
  const dataAr = dataFor(n);
  ok(`registry fax deaths header agrees at ${n}`,
    dataAr.startsWith(`${header(n)} · تركات محفوظة:`), dataAr);
  ok(`registry fax lines under 12 words at ${n}`,
    dataAr.split('\n').every((l) => words(l) < 12), dataAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source counts deaths header in both branches',
  src.split(
    "countedVerbAr(totalDeceased, 'وفاة السجل الأبدي', 'وفيتا السجل الأبدي', 'وفيات السجل الأبدي')",
  ).length - 1 === 2);
ok('no fixed plural deaths header left',
  !src.includes('`وفيات السجل الأبدي: ${deceasedCountAr(totalDeceased)}'));

let sim: any = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32041 OK ${pass}/${pass}` : `v32041 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
