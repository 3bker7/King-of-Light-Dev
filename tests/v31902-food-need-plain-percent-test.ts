// V3.1902 — detailed food-need faces printed raw decimal
// factors («شغل تقيل ×1.3», «طفل 0.6 وبالغ 1», «من 60 سنة
// 0.8») while sibling percent faces name the ratio plainly.
// Name each factor as a percent of the adult need, derived
// from the same constants. Display only; no need or
// frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  citizenDailyFoodNeed,
  citizenFoodNeedVarietyEffectView,
  foodWaterStockView,
} from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1902, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31902-food-need-plain-percent-test.ts'"));

// Behavioural: aggregate + stock faces name plain percents.
const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const agg = citizenFoodNeedVarietyEffectView(s);
const aggText = agg.linesAr.join('\n');
ok('child percent named', aggText.includes('حاجة الطفل 60٪ من البالغ'), aggText);
ok('adult unit named', aggText.includes('حاجة البالغ وحدة كاملة'), aggText);
ok('elder percent named', aggText.includes('من 60 سنة 80٪ من البالغ'), aggText);
ok('heavy percent named', aggText.includes('الشغل التقيل يزوّدها 30٪'), aggText);
ok('no raw factor in aggregate', !/×1\.3|طفل 0\.6|سنة 0\.8/.test(aggText), aggText);
for (const line of agg.linesAr)
  ok(`agg line under 12 words: ${line.slice(0, 24)}`, words(line) < 12, line);

const stock = foodWaterStockView(s);
const stockText = stock.linesAr.join('\n');
ok('stock child percent named', stockText.includes('حاجته 60٪ من البالغ'), stockText);
ok('stock heavy percent named', stockText.includes('الشغل التقيل يزوّدها 30٪'), stockText);
ok('no raw factor in stock', !/×1\.3|سنة 0\.6|سنة 0\.8/.test(stockText), stockText);
for (const block of stock.linesAr)
  for (const line of block.split('\n'))
    ok(`stock line under 12 words: ${line.slice(0, 24)}`, words(line) < 12, line);

// Numbers unchanged: child 0.6, adult 1, elder 0.8, heavy adult 1.3.
const mk = (ageYears: number, jobThemeId: string | null) =>
  ({ birthMonth: s.totalMonths - ageYears, jobThemeId }) as never;
ok('child need unchanged', citizenDailyFoodNeed(mk(10, null), s.totalMonths) === 0.6);
ok('adult need unchanged', citizenDailyFoodNeed(mk(30, null), s.totalMonths) === 1);
ok('elder need unchanged', citizenDailyFoodNeed(mk(65, null), s.totalMonths) === 0.8);
ok('heavy need unchanged',
  citizenDailyFoodNeed(mk(30, 'quarry'), s.totalMonths) === 1.3);

// Source: citizen heavy line names the same plain percent.
const src = readFileSync('src/game/needs.ts', 'utf8');
ok('no raw multiplier face in source',
  !src.includes("'شغل تقيل ×1.3'") && !src.includes("'الشغل التقيل ×1.3'"));
ok('citizen heavy percent in source',
  src.includes('شغل تقيل يزوّد حاجته ${HEAVY_FOOD_NEED_EXTRA_PCT}٪'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31902 OK ${pass}/${pass}` : `v31902 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
