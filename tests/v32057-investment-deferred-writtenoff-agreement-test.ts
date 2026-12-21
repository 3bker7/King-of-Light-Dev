// V3.2057 — investment summary line printed fixed headers for
// every count: «تأجيلات 1 شهر», «تأجيلات 2 شهران», «مشطوبة 1 عقد»,
// «مشطوبة 2 عقدان», «مشطوبة 11 عقدًا» (عقد is masculine), while
// sibling headers agree via countedVerbAr since V3.2031.
// Display only, no investment number changed.
import { readFileSync } from 'node:fs';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2057, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32057-investment-deferred-writtenoff-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
const founder = fresh.citizens[0];
const empty = fresh.cubes.filter((c) => !c.themeId);
const contract = (id: string, status: string, deferredMonths = 0) => ({
  id, kind: 'qard', founderId: founder.id, partnerCitizenId: null,
  cubeId: empty[0].id, amountGold: 100, marginGold: 0, sharePct: 0,
  outstandingGold: 50, paidGold: 50, status,
  startMonth: fresh.totalMonths - 3, deferredMonths,
});
const lineFor = (active: number, deferredEach: number, writtenOff: number) => {
  const state = {
    ...fresh,
    landRequests: [],
    investmentContracts: [
      ...Array.from({ length: active }, (_, i) =>
        contract(`a${i}`, 'active', deferredEach)),
      ...Array.from({ length: writtenOff }, (_, i) =>
        contract(`w${i}`, 'written_off')),
    ],
  } as unknown as GameState;
  const lines = citizenInvestmentFinancingProjectContractView(state).linesAr;
  return lines.find((l) => l.includes('خلصت')) ?? '';
};

const zero = lineFor(0, 0, 0);
ok('zero plural headers stay',
  zero === 'تأجيلات 0 شهر، خلصت 0 عقد، مشطوبة 0 عقد', zero);
const one = lineFor(1, 1, 1);
ok('one singular headers',
  one === 'تأجيل 1 شهر، خلصت 0 عقد، مشطوب 1 عقد', one);
const two = lineFor(2, 1, 2);
ok('two dual headers',
  two === 'تأجيلان 2 شهران، خلصت 0 عقد، مشطوبان 2 عقدان', two);
const three = lineFor(3, 1, 3);
ok('three plural headers',
  three === 'تأجيلات 3 أشهر، خلصت 0 عقد، مشطوبة 3 عقود', three);
const eleven = lineFor(1, 11, 11);
ok('eleven singular headers',
  eleven === 'تأجيل 11 شهر، خلصت 0 عقد، مشطوب 11 عقدًا', eleven);
ok('every line under 12 words',
  [zero, one, two, three, eleven].every((l) => words(l) < 12),
  [zero, one, two, three, eleven].join(' | '));

const src = readFileSync('src/game/citizenInvestmentView.ts', 'utf8');
ok('source has no fixed deferred header',
  !src.includes('`تأجيلات ${monthsCountAr(activeDeferredMonths)}'));
ok('source has no fixed written-off header',
  !src.includes('مشطوبة ${contractsCountAr(writtenOffContracts)}'));
ok('source agrees both headers',
  src.includes("countedVerbAr(activeDeferredMonths, 'تأجيل', 'تأجيلان', 'تأجيلات')") &&
  src.includes("countedVerbAr(writtenOffContracts, 'مشطوب', 'مشطوبان', 'مشطوبة')"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32057 OK ${pass}/${pass}` : `v32057 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
