// V3.987 — investment/referral face promises re-verified by
// execution. Citizen-investment financing covers the land+
// project deficit only; reserve and working capital are never
// financed. The advisor nearest-candidate lines listed working
// capital + reserve, plan total and «يحتاج تمويل» with no such
// declaration beside the numbers. Referral gate is closed: no
// link for guest or signed-in, yet the old-code lines named the
// referral link as the present alternative with no «عند فتحه».
// No economy change, no Firebase publishing.
import { investmentFundingView } from '../src/game/investmentFinance';
import { investmentOutlookNearestLinesAr } from '../src/game/privateLand';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));

// Investment: financing capped at land+project deficit by
// execution, even when the ask covers reserve + working capital.
const fund = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, selfContribution: 0, grantAsk: 450,
} as never);
check('financing is land+project deficit only',
  (fund as any).financingGold === 300, String((fund as any).financingGold));

// Face defect 1: advisor nearest lines must declare the funding
// is deficit-only, reserve/working unfunded, beside the numbers.
const nearestLines = investmentOutlookNearestLinesAr({
  progressPct: 50, wealth: 225, gateGold: 450, remainingGold: 225,
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, grantAsk: 150,
} as never);
check('nearest lines declare funding deficit-only',
  nearestLines.some((l) => l.includes('التمويل لعجز الأرض والمشروع بس')),
  nearestLines.join(' | '));
check('nearest lines declare reserve/working unfunded',
  nearestLines.some((l) => l.includes('الاحتياطي ومال التشغيل مش مموّلين')),
  nearestLines.join(' | '));
check('nearest segments under 12 words', segmentsUnder12(nearestLines),
  nearestLines.join(' | '));

// Referral: gate closed by execution, no link either way.
check('referral gate closed', REFERRAL_RULES_PUBLISHED === false);
const guest = referralView({ signedIn: false, citizens: 36 });
const signed = referralView({
  signedIn: true, ownUid: 'u1', origin: 'https://x', citizens: 36,
});
check('no link for guest or signed-in while closed',
  guest.link === null && signed.link === null);
check('referral face declares closed, nothing registered now',
  guest.linesAr.includes('الرابط غير مفتوح: القواعد تنتظر النشر.') &&
  guest.linesAr.includes('لا رابط يُرسل ولا دعوة تُسجل الآن.') &&
  guest.linkButtonAr === 'رابط الدعوة لسه مش مفتوح',
  guest.linesAr.join(' | '));

// Face defect 2: old-code alternative lines must be conditional
// on opening while the gate is shut, in referralView and in the
// open-goals old invite card.
check('old-code alternative conditional in referralView',
  guest.linesAr.includes('نظام الكود القديم انتهى — البديل رابط الإحالة عند فتحه.') &&
  !guest.linesAr.includes('نظام الكود القديم انتهى — البديل رابط الإحالة.'),
  guest.linesAr.filter((l) => l.includes('الكود القديم')).join(' | '));
const openGoalsSrc = readFileSync(
  new URL('../src/game/openGoals.ts', import.meta.url), 'utf8');
check('old invite card alternative conditional on opening',
  openGoalsSrc.includes('انتهى وحلّ محله رابط الإحالة عند فتحه') &&
  !openGoalsSrc.includes('انتهى وحلّ محله رابط الإحالة من الإعدادات') &&
  openGoalsSrc.includes('البديل رابط الإحالة عند فتحه'),
  'openGoals old invite card');
check('referral segments under 12 words', segmentsUnder12(guest.linesAr),
  guest.linesAr.filter((l) => !segmentsUnder12([l])).join(' | '));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.987', !!ver && Number(ver[1]) >= 987, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
