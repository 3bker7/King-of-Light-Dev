// V3.487 — detail-text slice 5 (Instinct V3.483: build-menu help,
// market request 64 words, 17 «؟» buttons): every build-menu and
// material-route explanation line under 12 words, facts kept.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { buildMenuLockReasonView } from '../src/game/buildMenu';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { CATEGORY_ORDER } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const checkLines = (name: string, lines: string[]) => {
  ok(lines.length > 0, `${name} lines present`, String(lines.length));
  for (const line of lines) {
    ok(words(line) < 12, `${name} line under 12`, `${words(line)}: ${line}`);
  }
};

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

for (const category of CATEGORY_ORDER) {
  for (const level of [1, 2] as const) {
    checkLines(`build ${category} L${level}`, buildMenuLockReasonView({
      category, level, gold: sim.gold,
      warehouse: sim.warehouse, prices: sim.prices,
    }).linesAr);
  }
}
const empty = { ...sim.warehouse, wood: 0, stone: 0 };
checkLines('materials missing', materialRequirementsView({
  themeId: 'bakery', level: 2, warehouse: empty,
  gold: 0.5, prices: sim.prices, cubes: sim.cubes,
}).linesAr);
checkLines('materials covered', materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...empty, wood: 5, stone: 2 },
  gold: 0, prices: sim.prices, cubes: sim.cubes,
}).linesAr);
checkLines('materials ally+open', materialRequirementsView({
  themeId: 'bakery', level: 2, warehouse: empty,
  gold: 50, prices: sim.prices, cubes: sim.cubes, alliedCount: 2,
  materialRequests: [{
    id: 'r1', resource: 'wood', quantity: 3, channel: 'market',
    status: 'open', escrowSilver: 30,
  } as never],
}).linesAr);
checkLines('materials level1', materialRequirementsView({
  themeId: 'bakery', level: 1, warehouse: empty,
  gold: sim.gold, prices: sim.prices, cubes: sim.cubes,
}).linesAr);

// Source guard: no Arabic literal >=12 words returns in these files.
for (const file of [
  'src/game/buildMenu.ts',
  'src/game/materialRequirements.ts',
  'src/components/MaterialRequirementsCard.tsx',
]) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/'([^'\n]*[\u0600-\u06FF][^'\n]*)'|`([^`\n]*[\u0600-\u06FF][^`\n]*)`/g)) {
    const s = (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, 'X');
    ok(words(s) < 12, `${file} literal under 12`, `${words(s)}: ${s}`);
  }
}

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
