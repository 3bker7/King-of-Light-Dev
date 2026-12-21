import assert from 'node:assert/strict';
import {
  formatAwayDeathsLinesAr,
  formatAwayEmigrationsLinesAr,
} from '../src/game/mortality';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}
const words = (line: string) => line.trim().split(/\s+/).filter(Boolean).length;
const names = [
  'سامي المغربي',
  'نور الخباز',
  'ليلى السيناوي',
  'عمر النوبي',
  'مريم اليمني',
  'فارس الخطيب',
  'سلمى الراعي',
];

check('away deaths: title, each name and extras are separate short lines', () => {
  const lines = formatAwayDeathsLinesAr(
    names.map((name) => ({ name })) as never[]
  );
  assert.deepEqual(lines, [
    'تُوفي أثناء غيابك 7 مواطنين:',
    ...names.slice(0, 5),
    'و2 آخران في السجل',
  ]);
  assert.ok(lines.every((line) => words(line) < 12));
});

check('away deaths: one death, no invented extras', () => {
  const lines = formatAwayDeathsLinesAr([{ name: names[0] }] as never[]);
  assert.deepEqual(lines, ['تُوفي أثناء غيابك:', names[0]]);
  assert.ok(lines.every((line) => words(line) < 12));
});

check('away emigrations: each name with its reason is its own short line', () => {
  const lines = formatAwayEmigrationsLinesAr(
    names.map((name) => ({ name, reason: 'conditions' })) as never[]
  );
  assert.deepEqual(lines, [
    'غادر المملكة أثناء غيابك 7 مواطنين:',
    ...names.slice(0, 5).map((name) => `${name} (غادر لسوء الأحوال)`),
    'و2 آخران في السجل',
  ]);
  assert.ok(lines.every((line) => words(line) < 12));
});

check('empty away lists stay empty, nothing invented', () => {
  assert.deepEqual(formatAwayDeathsLinesAr([]), []);
  assert.deepEqual(formatAwayEmigrationsLinesAr([]), []);
});

console.log(`v3824 away names lines: ${passed}/4 passed`);
