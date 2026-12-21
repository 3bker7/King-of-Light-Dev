// V3.2044 — material-requirements open-requests line printed fixed
// plural header «طلبات مفتوحة 1 طلب» / «2 طلبان» while the counted
// noun itself agrees via requestsCountAr; header now counted via
// countedVerbAr, matching counted headers V3.2013–V3.2043.
// Display only; no request, escrow or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, requestsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2044, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32044-material-open-requests-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'طلب مفتوح', 'طلبان مفتوحان', 'طلبات مفتوحة')} ${requestsCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  header(0) === 'طلبات مفتوحة 0 طلب'
  && header(1) === 'طلب مفتوح 1 طلب'
  && header(2) === 'طلبان مفتوحان 2 طلبان'
  && header(3) === 'طلبات مفتوحة 3 طلبات'
  && header(11) === 'طلب مفتوح 11 طلبًا',
  [0, 1, 2, 3, 11].map(header).join(' // '));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const req = (id: string) => ({
  id, resource: 'wood', channel: 'market', quantity: 2,
  escrowSilver: 50, status: 'open',
} as never);
const linesFor = (n: number): string[] => materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold: 10, prices: fresh.prices, cubes: fresh.cubes,
  alliedCount: 3,
  materialRequests: Array.from({ length: n }, (_, i) => req(`r${i + 1}`)),
}).linesAr;

for (const n of [1, 2, 3]) {
  const lines = linesFor(n);
  ok(`open-requests header agrees at ${n}`,
    lines.some((l) => l.startsWith(`${header(n)} · ضمان `)),
    lines.join(' | '));
  ok(`material lines under 12 words at ${n}`,
    lines.every((l) => words(l) < 12),
    lines.filter((l) => words(l) >= 12).join(' | '));
}
ok('no open-requests line at zero',
  !linesFor(0).some((l) => l.includes('مفتوح')),
  linesFor(0).join(' | '));

const src = readFileSync('src/game/materialRequirements.ts', 'utf8');
ok('source counts open-requests header',
  src.includes(
    "countedVerbAr(openCount, 'طلب مفتوح', 'طلبان مفتوحان', 'طلبات مفتوحة')"));
ok('no fixed plural open-requests header left',
  !src.includes('`طلبات مفتوحة ${requestsCountAr(openCount)}'));

let sim: any = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11,
  createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32044 OK ${pass}/${pass}` : `v32044 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
