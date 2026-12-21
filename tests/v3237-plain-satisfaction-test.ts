// V3.238 plain satisfaction slice: satisfaction reasons and fix
// routes in short simple Arabic only. No satisfaction calculation,
// floor, score or fix target changed; every reason stays tied to
// its real condition (needs breakdown, employment share, arrears)
// and every fix button goes to its real place.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');

for (const s of [
  'رضا الناس: ليه؟ وإزاي تصلحه؟',
  'الأسباب مرتبة من الأضعف.',
  'اضغط السبب عشان تروح لمكانها.',
  'اضغط يوديك لمكانها ←',
]) ok(panel.includes(s), `plain satisfaction panel: ${s}`);

for (const s of [
  'مفيش أكل يوصل للناس.',
  'ابنِ محل أكل أو مخبز، وخلي القمح والطحين والخبز متوفرين.',
  'مفيش بئر ماء للناس.',
  'ابنِ بئر قريب من البيوت، وزوّد الآبار مع زيادة السكان.',
  'ابنِ بيوت جديدة قريبة من الشغل والماء.',
  'افتح مشاريع ومحلات، ووافق على استثمار المواطنين من المستشار.',
  'الحياة اليومية',
  'المسجد القائم والسوق والمقهى والمسرح وتنوع الأكل يرفعوا رضا الناس.',
  'راجعها في سجل ذهب الخزينة؛',
  'تتسوى مع الرواتب، مش من السجل.',
]) ok(hud.includes(s), `plain satisfaction reason: ${s}`);

for (const s of [
  'الأساسيات بتكمل بعض', 'أضعف أساس بيقفل الرضا',
  'مصدر أكل حقيقي', 'سلسلة القمح والطحين والخبز شغالة',
  'مصدر ماء حقيقي', 'سعة البيوت تغطي', 'مقاعد شغل',
  'الحياة والترفيه', 'بيكسر الرضا والثقة',
  'اضغط للإصلاح والذهاب للمكان المطلوب',
]) ok(!panel.includes(s) && !hud.includes(s), `old long text gone: ${s}`);

// Reasons stay real: AUD-21 founding farm/shop/well stand, so the
// fresh food reason is fed; a kingdom stripped of its food source
// still gets the plain no-food reason at 0. Weakest first, every
// reason has advice and a fix target.
const fresh = createFreshGameState();
const reasons = satisfactionReasons(fresh);
ok(reasons.length >= 4, 'satisfaction reasons present');
ok(reasons[0].score <= reasons[reasons.length - 1].score, 'weakest reason first');
ok(reasons.every((r) => r.adviceAr.length > 0 && r.fix.kind), 'every reason has advice + fix target');
ok(reasons.some((r) => r.id === 'food' && r.score > 0),
  'founding food source = real food reason above 0');
const stripped = {
  ...fresh,
  cubes: fresh.cubes.map((c) => ({
    ...c,
    themeId: c.themeId === 'farm' || c.themeId === 'shop' ? null : c.themeId,
  })),
  needs: { ...fresh.needs, food: 0 },
};
ok(satisfactionReasons(stripped).some(
  (r) => r.id === 'food' && r.score === 0 && r.reasonAr === 'مفيش أكل يوصل للناس.'),
  'no food source = plain food reason at 0');
ok(!reasons.some((r) => r.id === 'arrears'), 'no arrears reason without real arrears');

// Arrears reason appears only with real arrears, fix goes to gold.
const owed = satisfactionReasons({ ...fresh, arrears: 12 });
const arrears = owed.find((r) => r.id === 'arrears');
// V3.277: arrears score is 100 minus the real gradual penalty,
// never a permanent 0/100.
ok(!!arrears && arrears.score > 0 && arrears.score < 100 && arrears.fix.kind === 'gold',
  'arrears reason tied to real arrears, fix = gold ledger');
ok(!!arrears && arrears.reasonAr.includes('12'), 'arrears amount shown from real state');

// Employment reason counts real adults only.
const emp = reasons.find((r) => r.id === 'employment');
ok(!emp || /بالغ(ين|ان|ًا)? بيشتغل(ان|وا)?/.test(emp.reasonAr), 'employment reason in plain words');

console.log(`v3237-plain-satisfaction ${pass}/${pass + fail}`);
if (fail) process.exit(1);
