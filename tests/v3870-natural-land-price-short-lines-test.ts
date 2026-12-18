// V3.870 — natural-land (forest/sea) use-price note in the
// inspector glued rule, equivalent price, use price and work start
// into one visual line: «سعر الاستخدام ربع سعر الأرض المكافئة
// (X ذهب) = Y ذهب، ويبدأ العمل بعد الشراء بعمالك.» = 16 words —
// past احمد's under-12 law (2026-12-17: details in full must not
// reach 12 words). Each fact is now its own block line. No price
// or economy logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const glued =
  'سعر الاستخدام ربع سعر الأرض المكافئة (100 ذهب) = 25 ذهب، ويبدأ العمل بعد الشراء بعمالك.';
check(words(glued) >= 12, 'old glued note really reached 12 words',
  `${words(glued)} words`);
check(words('سعر الاستخدام ربع سعر الأرض المكافئة') < 12,
  'rule line under 12 words');
check(words('(100 ذهب) = 25 ذهب') < 12, 'price line under 12 words');
check(words('ويبدأ العمل بعد الشراء بعمالك.') < 12,
  'work-start line under 12 words');

const panel = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check(!panel.includes('ذهب، ويبدأ العمل بعد الشراء بعمالك'),
  'glued note gone');
check(panel.includes(
  '<span className="block">سعر الاستخدام ربع سعر الأرض المكافئة</span>'),
  'rule fact on its own block line');
check(panel.includes('getLandEquivalentPrice(state.cubes, cube)'),
  'equivalent price still shown from engine');
check(panel.includes('{cubePrice} ذهب</span>'),
  'use price fact on its own block line');
check(panel.includes(
  '<span className="block">ويبدأ العمل بعد الشراء بعمالك.</span>'),
  'work-start fact on its own block line');

check(GAME_VERSION === 'V3.870', 'version is V3.870', GAME_VERSION);

console.log(`\n==== V3.870 NATURAL LAND PRICE SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
