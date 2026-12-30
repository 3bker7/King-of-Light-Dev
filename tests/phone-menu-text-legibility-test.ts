// V3.3277 — acceptance test for src/ui/phoneMenuTextLegibilityGuard.ts.
//
// القانون (بريف 309056246): نص قائمة التليفون لازم يكون مقروء (تباين +
// حجم) والحارس يعلّم أو يصلّح. الاختبار بيغطي: مدخل عالي التباين بيمرّ،
// مدخل منخفض التباين بيتعلّم وبعدين بيتصلّح، نص صغير بيتعلّم وبيتصلّح،
// نص كبير بعتبة 3:1، لون مقفول بيتمنع من الإصلاح، والـadapter الافتراضي
// بيرجّع صفر صفوف بدل ما يخترع سطح.
import {
  DEFAULT_PHONE_MENU_ADAPTER,
  FIX_STEPS,
  LARGE_BOLD_TEXT_PX,
  LARGE_TEXT_PX,
  MIN_CONTRAST_LARGE,
  MIN_CONTRAST_TEXT,
  MIN_READABLE_PX,
  checkPhoneMenuText,
  contrastRatio,
  fixPhoneMenuText,
  relativeLuma,
  requiredContrast,
  runPhoneMenuLegibility,
  type PhoneMenuLegibilityAdapter,
  type PhoneMenuTextRow,
} from '../src/ui/phoneMenuTextLegibilityGuard';

let pass = 0,
  fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const throws = (fn: () => unknown, needle: string) => {
  try {
    fn();
    return false;
  } catch (e) {
    return String((e as Error).message).includes(needle);
  }
};
const near = (a: number, b: number, eps = 0.01) => Math.abs(a - b) < eps;

const row = (over: Partial<PhoneMenuTextRow> = {}): PhoneMenuTextRow => ({
  id: 'r1',
  text: 'اتصل بأحمد',
  color: '#000000',
  background: '#ffffff',
  fontSizePx: 16,
  ...over,
});

const adapterOf = (rows: PhoneMenuTextRow[]): PhoneMenuLegibilityAdapter => ({
  rows: () => rows,
});

// 1. العتبات مشتقة ومعلنة.
ok('text minimum is 4.5:1', MIN_CONTRAST_TEXT === 4.5);
ok('large minimum is 3:1', MIN_CONTRAST_LARGE === 3);
ok('large text is 24px (18pt at 96dpi)', LARGE_TEXT_PX === 24);
ok('large bold is 19px (14pt at 96dpi)', LARGE_BOLD_TEXT_PX === 19);
ok('smallest readable size is 12px', MIN_READABLE_PX === 12);
ok('fix walks 20 steps of five percent', FIX_STEPS === 20);
ok('24px takes the large threshold', requiredContrast(24) === 3);
ok('16px takes the text threshold', requiredContrast(16) === 4.5);
ok('19px bold takes the large threshold', requiredContrast(19, true) === 3);
ok('18px bold stays at the text threshold', requiredContrast(18, true) === 4.5);

// 2. حساب WCAG نفسه.
ok('white luma is one', near(relativeLuma('#ffffff'), 1, 1e-6));
ok('black luma is zero', near(relativeLuma('#000000'), 0, 1e-6));
ok('black on white is 21 to 1', near(contrastRatio('#000000', '#ffffff'), 21, 0.01));
ok('contrast is symmetric', near(contrastRatio('#999999', '#ffffff'), contrastRatio('#ffffff', '#999999'), 1e-9));
ok('mid grey on white is under the text minimum', contrastRatio('#999999', '#ffffff') < MIN_CONTRAST_TEXT, String(contrastRatio('#999999', '#ffffff')));

// 3. مدخل عالي التباين بيمرّ.
const good = checkPhoneMenuText(row());
ok('high contrast passes', good.ok === true);
ok('no issues on a good row', good.issues.length === 0);
ok('its ratio is 21', near(good.contrast, 21, 0.01));
const goodLarge = checkPhoneMenuText(row({ color: '#808080', fontSizePx: 24 }));
ok('large text at 3.6 to 1 passes', goodLarge.ok === true, JSON.stringify(goodLarge.issues));
const goodLargeButSmall = checkPhoneMenuText(row({ color: '#808080', fontSizePx: 16 }));
ok('the same colour fails at 16px', goodLargeButSmall.ok === false);
ok(
  'the size decides the threshold',
  goodLarge.required === 3 && goodLargeButSmall.required === 4.5
);

// 4. مدخل منخفض التباين بيتعلّم.
const lowContrast = checkPhoneMenuText(row({ color: '#999999' }));
ok('low contrast is flagged', lowContrast.ok === false && lowContrast.contrastOk === false);
ok(
  'the issue names the ratio and the minimum',
  lowContrast.issues[0].startsWith('contrast too low: 2.8') && lowContrast.issues[0].endsWith('under 4.5:1'),
  lowContrast.issues[0]
);
const flaggedRun = runPhoneMenuLegibility(adapterOf([row({ color: '#999999' })]), { mode: 'flag' });
ok('flag mode lists the row', flaggedRun.flagged.length === 1 && flaggedRun.flagged[0].id === 'r1');
ok('flag mode changes nothing', flaggedRun.fixed.length === 0);
ok('flag mode is not accepted', flaggedRun.accepted === false && flaggedRun.clean === false);
ok('flag mode counts the row', flaggedRun.checked === 1);

// 5. ونفس المدخل بيتصلّح في وضع fix.
const fixedRun = runPhoneMenuLegibility(adapterOf([row({ color: '#999999' })]), { mode: 'fix' });
ok('fix mode fixes the row', fixedRun.fixed.length === 1, JSON.stringify(fixedRun.stillFailing));
ok('the fixed colour is not the old one', fixedRun.fixed[0].row.color !== '#999999');
ok(
  'the fixed colour meets 4.5 to 1',
  contrastRatio(fixedRun.fixed[0].row.color, '#ffffff') >= MIN_CONTRAST_TEXT,
  String(contrastRatio(fixedRun.fixed[0].row.color, '#ffffff'))
);
ok('the change is named', fixedRun.fixed[0].changes[0].startsWith('text colour #999999 -> #'), fixedRun.fixed[0].changes[0]);
ok('fix mode is accepted when nothing is left', fixedRun.accepted === true && fixedRun.clean === true);

// 6. نص صغير/غير واضح بيتعلّم وبيتصلّح.
const small = checkPhoneMenuText(row({ fontSizePx: 10 }));
ok('small text is flagged', small.ok === false && small.sizeOk === false);
ok('the issue names the size', small.issues[0] === 'text too small: 10px under 12px', small.issues[0]);
const smallFix = fixPhoneMenuText(row({ fontSizePx: 10 }));
ok('small text is fixed to 12px', smallFix.row.fontSizePx === MIN_READABLE_PX);
ok('the size change is named', smallFix.changes[0] === 'font size 10px -> 12px', smallFix.changes[0]);
ok('the fixed row passes', checkPhoneMenuText(smallFix.row).ok === true);
const bothBad = runPhoneMenuLegibility(adapterOf([row({ color: '#999999', fontSizePx: 9 })]), { mode: 'fix' });
ok('a row failing both is fixed on both', bothBad.fixed[0].changes.length === 2, JSON.stringify(bothBad.fixed[0]?.changes));
ok('and passes afterwards', checkPhoneMenuText(bothBad.fixed[0].row).ok === true);

// 7. اللون المقفول بيتعلّم ومابيتغيّرش.
const locked = fixPhoneMenuText(row({ color: '#999999', lockedColor: true }));
ok('a locked colour is not fixed', locked.fixed === false);
ok(
  'the block reason is named',
  locked.blocked === 'text colour is locked and the contrast is below 4.5:1',
  String(locked.blocked)
);
ok('the locked colour is untouched', locked.row.color === '#999999');
const lockedRun = runPhoneMenuLegibility(adapterOf([row({ color: '#999999', lockedColor: true })]), { mode: 'fix' });
ok('fix mode reports it as still failing', lockedRun.stillFailing.length === 1);
ok('and is not accepted', lockedRun.accepted === false);

// 8. الحجم الكبير بياخد 3:1 في الإصلاح كمان.
const largeLow = fixPhoneMenuText(row({ color: '#8c8c8c', fontSizePx: 24 }));
ok('large text only needs 3 to 1', largeLow.fixed === true || contrastRatio('#8c8c8c', '#ffffff') >= 3);
ok(
  'large text keeps the large threshold in the fix',
  contrastRatio(largeLow.row.color, '#ffffff') >= MIN_CONTRAST_LARGE
);

// 9. الـadapter: الافتراضي مابيخترعش سطح، والمجهول معزول وراه.
const defaultRun = runPhoneMenuLegibility(DEFAULT_PHONE_MENU_ADAPTER);
ok('the default adapter returns no rows', DEFAULT_PHONE_MENU_ADAPTER.rows().length === 0);
ok('nothing is checked by default', defaultRun.checked === 0);
ok('nothing is flagged by default', defaultRun.flagged.length === 0);
ok('and it is not accepted', defaultRun.accepted === false);
ok('the reason says no rows', defaultRun.reasons[0] === 'no rows from the adapter');

// 10. وضع flag على قائمة مختلطة.
const mixed = runPhoneMenuLegibility(
  adapterOf([
    row({ id: 'ok', color: '#000000' }),
    row({ id: 'dim', color: '#aaaaaa' }),
    row({ id: 'tiny', fontSizePx: 11 }),
  ]),
  { mode: 'flag' }
);
ok('only the bad rows are flagged', mixed.flagged.map((f) => f.id).join(',') === 'dim,tiny', mixed.flagged.map((f) => f.id).join(','));
ok('three rows checked', mixed.checked === 3);
ok('the reasons count the flags', mixed.reasons.includes('2 row(s) flagged'));

// 11. الحتمية: نفس المدخل = نفس الإصلاح.
const a = fixPhoneMenuText(row({ color: '#777777' }));
const b = fixPhoneMenuText(row({ color: '#777777' }));
ok('fixing is deterministic', a.row.color === b.row.color && a.changes.join('|') === b.changes.join('|'));

// 12. المدخلات مبتتغيّرش.
const frozenRow = Object.freeze(row({ color: '#999999' })) as PhoneMenuTextRow;
const snapshot = JSON.stringify(frozenRow);
const frozenFix = fixPhoneMenuText(frozenRow);
ok('frozen row is fixed', frozenFix.fixed === true);
ok('frozen row unchanged', JSON.stringify(frozenRow) === snapshot);

// 13. الأخطاء المسمّاة.
ok('missing row throws', throws(() => checkPhoneMenuText(undefined as never), 'phone menu row is required'));
ok('missing id throws', throws(() => checkPhoneMenuText(row({ id: ' ' })), 'phone menu row id is required'));
ok('non-string text throws', throws(() => checkPhoneMenuText(row({ text: 5 as never })), 'phone menu row r1: text must be a string'));
ok('bad text colour throws', throws(() => checkPhoneMenuText(row({ color: 'red' })), 'phone menu row r1: text colour must be a #rrggbb colour'));
ok('bad background throws', throws(() => checkPhoneMenuText(row({ background: '#fff' })), 'phone menu row r1: background colour must be a #rrggbb colour'));
ok('zero font size throws', throws(() => checkPhoneMenuText(row({ fontSizePx: 0 })), 'phone menu row r1: font size must be a positive number'));
ok('bad colour in luma throws', throws(() => relativeLuma('#12345'), 'colour must be a #rrggbb colour'));
ok('missing adapter throws', throws(() => runPhoneMenuLegibility(undefined as never), 'phone menu adapter is required'));
ok('adapter without rows throws', throws(() => runPhoneMenuLegibility({} as never), 'phone menu adapter is required'));
ok('unknown mode throws', throws(() => runPhoneMenuLegibility(DEFAULT_PHONE_MENU_ADAPTER, { mode: 'ignore' as never }), 'unknown legibility mode: ignore'));
ok('non-list rows throws', throws(() => runPhoneMenuLegibility({ rows: () => 'x' } as never), 'adapter rows must be a list'));
ok('duplicate row ids throws', throws(() => runPhoneMenuLegibility(adapterOf([row(), row()])), 'duplicate phone menu row id: r1'));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
