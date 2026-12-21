// V3.1962 — the missing-link signal printed the raw English
// resource key for stone/hide/leather («في المخزن 2 وحدتان
// stone») because RESOURCE_AR in businessSignals.ts missed
// those three LINK_INPUTS entries, while buildingAlerts.ts
// already names them («حجر»/«جلد خام»/«جلد مدبوغ»).
// Display only; no signal, building or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createZeroLastMonthStats } from '../src/game/spending';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1962, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31962-missing-link-resource-arabic-name-test.ts'"));

const run = (state: ReturnType<typeof createFreshGameState>) =>
  computeBusinessSignals({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens: [],
    totalMonths: 60,
    lastMonthStats: createZeroLastMonthStats(),
    staffedSlots: new Set<string>(),
  });
const state = createFreshGameState(99);
state.warehouse.stone = 2;
state.warehouse.hide = 3;
const signals = run(state);
// Leather needs its tannery standing, or the chain-balance
// gate redirects the shoe-workshop signal upstream first.
const state2 = createFreshGameState(99);
const empty = state2.cubes.find(
  (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null && !c.isRocky);
if (empty) { empty.themeId = 'tannery'; empty.builtAt = 1; }
state2.warehouse.leather = 11;
const signals2 = run(state2);
const reason = (theme: ThemeId): string =>
  [...signals, ...signals2]
    .find((s) => s.themeId === theme && s.source === 'missing_link')?.reasonAr ?? '';

const stone = reason('brick_kiln');
const hide = reason('tannery');
const leather = reason('shoe_workshop');
ok('stone named in Arabic', stone.includes('2 وحدتان حجر'), stone);
ok('hide named in Arabic', hide.includes('3 وحدات جلد خام'), hide);
ok('leather named in Arabic', leather.includes('11 وحدة جلد مدبوغ'), leather);
ok('no raw English key left',
  ![stone, hide, leather].some((r) => /\b(stone|hide|leather)\b/.test(r)),
  [stone, hide, leather].join(' | '));
for (const [name, text] of [['stone', stone], ['hide', hide], ['leather', leather]] as const) {
  ok(`${name} lines under 12 words`,
    text.length > 0
    && text.split('\n').every((l) => l.split(/\s+/).filter(Boolean).length < 12), text);
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('source names the three resources',
  src.includes("stone: 'حجر'")
  && src.includes("hide: 'جلد خام'")
  && src.includes("leather: 'جلد مدبوغ'"));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31962 OK ${pass}/${pass}` : `v31962 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
