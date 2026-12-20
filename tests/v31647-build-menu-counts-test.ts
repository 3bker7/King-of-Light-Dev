// V3.1647 — build-menu shortage line showed building COUNTS
// bare: «ذهب وحده ناقص 3 · خامات 2» reads as 3 gold missing,
// but goldShort/materialShort count buildings in the category
// whose cost/materials are short. Name the unit (مبنى) for both
// counts like the neighbouring ready line does. Display only.
import { readFileSync } from 'node:fs';
import { buildMenuLockReasonView } from '../src/game/buildMenu';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1647, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31647-build-menu-counts-test.ts'"));

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = buildMenuLockReasonView({
  category: 'food', level: 2, gold: 0,
  warehouse: s.warehouse, prices: s.prices,
});
ok('counts are real buildings', view.goldShort > 0 && view.materialShort > 0,
  `${view.goldShort}/${view.materialShort}`);
const line = view.linesAr.find((l) => l.includes('مبنى · خامات') || l.startsWith('ذهب وحده ناقص')) ?? '';
ok('gold count names buildings',
  line.includes(`ناقص ذهب لـ${view.goldShort} مبنى`), line);
ok('material count names buildings',
  line.includes(`خامات لـ${view.materialShort} مبنى`), line);
ok('no bare ambiguous count line',
  !view.linesAr.some((l) => /^ذهب وحده ناقص \d+ · خامات \d+\.$/.test(l)),
  view.linesAr.join(' | '));
ok('line under 12 words', words(line) < 12, line);

for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
