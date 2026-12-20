import assert from 'node:assert/strict';
import { settledEstatesFaxLinesAr } from '../src/game/inheritance';
import { sanitizeOfficeFaxesOnHydrate } from '../src/game/advisor';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}
const words = (line: string) => line.trim().split(/\s+/).filter(Boolean).length;

check('five two-word names and extras are separate short lines', () => {
  const lines = settledEstatesFaxLinesAr(
    ['سامي المغربي', 'نور الخباز', 'ليلى السيناوي', 'عمر النوبي', 'مريم اليمني'],
    7,
    120,
    30
  );
  assert.deepEqual(lines, [
    'سُوّيت 7 تركات هذا الشهر:',
    'المتوفون:',
    'سامي المغربي',
    'نور الخباز',
    'ليلى السيناوي',
    'عمر النوبي',
    'مريم اليمني',
    'و2 آخران',
    'للورثة والأمانات: 120 ذهب',
    'لقصر الشعب: 30 ذهب',
  ]);
  assert.ok(lines.every((line) => words(line) < 12));
});

check('one estate has no invented extra line', () => {
  const lines = settledEstatesFaxLinesAr(['سامي المغربي'], 1, 5, 0);
  assert.ok(!lines.some((line) => line.includes('آخرون')));
  assert.ok(lines.includes('سامي المغربي'));
  assert.ok(lines.every((line) => words(line) < 12));
});

check('missing names are declared without inventing a name', () => {
  const lines = settledEstatesFaxLinesAr(['', '  '], 2, 0, 4);
  assert.ok(lines.includes('الأسماء غير مسجلة'));
  assert.ok(!lines.some((line) => line.includes('آخرون')));
  assert.ok(lines.every((line) => words(line) < 12));
});

check('old joined saved fax is rebuilt into short lines on hydrate', () => {
  const [fax] = sanitizeOfficeFaxesOnHydrate([
    {
      id: 'fax-inheritance-7',
      month: 7,
      office: 'registry',
      textAr:
        'سُوّيت 7 تركة هذا الشهر (سامي المغربي، نور الخباز، ليلى السيناوي، عمر النوبي، مريم اليمني +2 آخرون):\n120 ذهب للورثة والأمانات، 30 ذهب لقصر الشعب.',
      status: 'unread',
    },
  ]);
  assert.deepEqual(fax.textAr.split('\n'), [
    'سُوّيت 7 تركات هذا الشهر:',
    'المتوفون:',
    'سامي المغربي',
    'نور الخباز',
    'ليلى السيناوي',
    'عمر النوبي',
    'مريم اليمني',
    'و2 آخران',
    'للورثة والأمانات: 120 ذهب',
    'لقصر الشعب: 30 ذهب',
  ]);
});

console.log(`v3823 settled-estates fax lines: ${passed}/4 passed`);
