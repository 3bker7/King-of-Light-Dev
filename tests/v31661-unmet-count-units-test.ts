// V3.1661 — unmet/tool/stock counts printed bare with no unit:
// «غذاء غير ملبّى الشهر الماضي 5» (unmetFood counts citizens —
// advisor names it «مواطن» and businessSignals «فردًا», and the
// clothes/leather chain lines beside it name «مواطنًا»), tool
// repairs served/unmet bare, wood/stone and chain stock/in-transit
// bare while the fish line beside them names «وحدة». Name the
// unit everywhere. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { deriveDailyBond } from '../src/game/dailyBond';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1661, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31661-unmet-count-units-test.ts'"));

const base = createFreshGameState(21);
const state = {
  ...base,
  warehouse: { ...base.warehouse, wood: 33, stone: 44 },
  lastMonthStats: {
    ...base.lastMonthStats,
    unmetFood: 5,
    toolRepairsServed: 7,
    toolRepairsUnmet: 3,
    toolConsumablesUnmet: 4,
  },
} as never;

const pulse = deriveMaterialChainPulse(state);
const byId = Object.fromEntries(pulse.chains.map((c) => [c.id, c]));
ok('fish unmet names citizens',
  byId.fish.unmetAr.includes('الشهر الماضي 5 مواطنين'), byId.fish.unmetAr);
ok('tools served names times',
  byId.tools.salesAr.includes('خُدم 7 مرات'), byId.tools.salesAr);
ok('tools unmet names times',
  byId.tools.unmetAr.includes('الشهر الماضي 7 مرات'), byId.tools.unmetAr);
ok('wood stock names units',
  byId.wood.unmetAr.includes('مخزون الخشب 33 وحدة'), byId.wood.unmetAr);
ok('stone stock names units',
  byId.stone.unmetAr.includes('مخزون الحجر 44 وحدة'), byId.stone.unmetAr);
ok('chain lines name stock units',
  pulse.chains.every((c) => !/مخزون \d+\./.test(c.lineAr)
    && !/في الطريق \d+\./.test(c.lineAr)),
  pulse.chains.map((c) => c.lineAr).join(' | '));
ok('pulse lines under 12 words',
  pulse.chains.every((c) => c.lineAr.split('\n')
    .every((s) => words(s) < 12)),
  pulse.chains.map((c) => c.lineAr).join(' | '));

// Daily-bond emergent hunger line names citizens.
const emergent = deriveDailyBond(state).emergentAr.join('\n');
ok('daily bond unmet names citizens',
  emergent.includes('الشهر الماضي 5 مواطنين'), emergent);
ok('daily bond lines under 12 words',
  emergent.split('\n').every((s) => words(s) < 12), emergent);

// Supply rescue (live + rebuilt old reason) and advisor tool lines.
const supply = readFileSync('src/game/supplyContracts.ts', 'utf8');
ok('supply rescue names citizens',
  supply.includes('الشهر الماضي ${state.lastMonthStats.unmetFood ?? 0} مواطنًا')
  && supply.includes('الشهر الماضي ${m[1]} مواطنًا'));
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor tool lines name times',
  advisor.includes('الشهر الماضي ${input.lastMonthStats.toolRepairsUnmet} مرة')
  && advisor.includes('الشهر الماضي ${input.lastMonthStats.toolConsumablesUnmet} مرة'));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
