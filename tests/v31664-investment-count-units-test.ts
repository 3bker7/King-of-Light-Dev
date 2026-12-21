// V3.1664 — citizen-investment counts printed bare with no unit:
// inspector crew «الطاقم 3», and the financing summary «طلبات
// معلقة 2، مستنية بناء 1» / «مشاريع مبنية 4، عقود قائمة 2» /
// «أراضٍ خاصة 3 من سقف 9» all ended in naked numbers, while the
// gold lines beside them name «ذهب» and the crew twin names
// «عامل». Name workers/requests/projects/contracts/plots.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestInspectorLinesAr,
} from '../src/game/citizenInvestmentView';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1664, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31664-investment-count-units-test.ts'"));

const inspector = investmentRequestInspectorLinesAr({
  purseGold: 100, landPriceGold: 40, projectCostGold: 60, crewNeeded: 3,
});
ok('crew names workers',
  inspector.includes('الطاقم 3 عمال'), inspector.join(' | '));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = citizenInvestmentFinancingProjectContractView(fresh as never);
const lines = view.linesAr ?? [];
ok('pending requests name unit',
  lines.some((l) => /^طلبات معلقة \d+ (طلب|طلبان|طلبات|طلبًا)، مستنية بناء \d+ (مشروع|مشروعان|مشاريع|مشروعًا)$/.test(l)),
  lines.join(' | '));
ok('built projects and contracts name unit',
  lines.some((l) => /^مشاريع مبنية \d+ (مشروع|مشروعان|مشاريع|مشروعًا)، عقود قائمة \d+ (عقد|عقدان|عقود|عقدًا)$/.test(l)),
  lines.join(' | '));
ok('private plots and cap name unit',
  lines.some((l) => /^أراضٍ خاصة \d+ (أرض|أرضان|أراضٍ|أرضًا) من سقف \d+ (أرض|أرضان|أراضٍ|أرضًا)$/.test(l)),
  lines.join(' | '));
ok('settled and written-off contracts name unit',
  lines.some((l) => /^(تأجيل|تأجيلان|تأجيلات) \d+ (شهر|شهران|أشهر)، خلصت \d+ (عقد|عقدان|عقود|عقدًا)، (مشطوب|مشطوبان|مشطوبة) \d+ (عقد|عقدان|عقود|عقدًا)$/.test(l)),
  lines.join(' | '));
ok('every summary line under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));
ok('inspector lines under 12 words',
  inspector.every((l) => words(l) < 12), inspector.join(' | '));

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
