// V3.1926 — Population details printed the visible-figure ceiling
// bare («بسقف 36 شكل») in both branches, while the sibling line
// directly below names it via figuresCountAr («36 شكلًا»). Name the
// ceiling the same way. Display only; no ceiling or frozen-economy
// number changed.
import { readFileSync } from 'node:fs';
import { MAX_VISIBLE_CITIZEN_FIGURES } from '../src/game/constants';
import { figuresCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationRegisteredVisibleTransitionView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1926, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31926-visible-figure-ceiling-count-test.ts'"));

ok('ceiling constant pinned', MAX_VISIBLE_CITIZEN_FIGURES === 36,
  String(MAX_VISIBLE_CITIZEN_FIGURES));
ok('counted ceiling form', figuresCountAr(MAX_VISIBLE_CITIZEN_FIGURES) === '36 شكلًا',
  figuresCountAr(MAX_VISIBLE_CITIZEN_FIGURES));

const viewFor = (n: number) => populationRegisteredVisibleTransitionView({
  citizens: Array.from({ length: n }, (_, i) => ({ id: `c${i}` })) as never,
  population: n,
  totalMonths: 0,
  eternalRecord: [],
  populationLedger: [],
  camp: undefined,
} as never);

for (const [label, n] of [['under ceiling', 5], ['over ceiling', 40]] as const) {
  const line = viewFor(n).linesAr.find((l) => l.startsWith('الظاهر:')) ?? '';
  ok(`${label}: ceiling named counted`,
    line.includes(`بسقف ${figuresCountAr(MAX_VISIBLE_CITIZEN_FIGURES)}،`), line);
  ok(`${label}: no bare ceiling`,
    !line.includes(`بسقف ${MAX_VISIBLE_CITIZEN_FIGURES} شكل،`), line);
  ok(`${label}: each line under 12 words`,
    line.split('\n').every((l) => words(l) < 12), line);
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('both branches use figuresCountAr ceiling',
  (src.match(/بسقف \$\{figuresCountAr\(MAX_VISIBLE_CITIZEN_FIGURES\)\}/g) ?? []).length === 2);
ok('no bare ceiling left in source',
  !src.includes('بسقف ${MAX_VISIBLE_CITIZEN_FIGURES} شكل'));

let g = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) g = gameReducer(g, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(g.gold) && g.population >= 0,
  `${g.gold}/${g.population}`);

console.log(fail === 0 ? `v31926 OK ${pass}/${pass}` : `v31926 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
