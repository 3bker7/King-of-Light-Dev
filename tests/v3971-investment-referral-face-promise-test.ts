// V3.971 — investment/referral face promises verified by
// execution. Citizen-investment financing covers the land+
// project deficit only; the founder reserve and working capital
// are never financed. The land-request alert listed land +
// project + reserve then «يطلب منحة» with no such declaration,
// implying the grant could cover the reserve. Referral gate is
// closed (rules unpublished): no link for guest or signed-in,
// yet referralView/openGoalLines promised in present tense that
// the friend opens the link and registration happens now.
// No economy change, no Firebase publishing.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { investmentFundingView } from '../src/game/investmentFinance';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { openGoalLines } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Investment: financing capped at land+project deficit by
// execution, even when the ask covers reserve + working capital.
const fund = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, selfContribution: 0, grantAsk: 450,
} as never);
check('financing is land+project deficit only',
  (fund as any).financingGold === 300, String((fund as any).financingGold));
check('funding view declares reserve/working unfunded',
  fund.linesAr.some((l) => l.includes('مش للبناء')) &&
  fund.linesAr.some((l) => l.includes('مش مموّل مقدمًا')),
  fund.linesAr.join(' | '));

// Face defect 1: land-request alert must declare the grant is
// deficit-only, reserve/working unfunded, beside its numbers.
const plot = { ...fresh.cubes[0], themeId: null, secondThemeId: null,
  privateOwnerId: null, degraded: false, shortage: null };
const req: any = {
  id: 9711, cubeId: plot.id, citizenId: fresh.citizens[0].id,
  businessThemeId: 'bakery', price: 100, projectCost: 200,
  reserveGold: 60, selfContribution: 240, grantAsk: 60,
  totalCost: 300, reasonAr: 'يحتاج مخبزًا', month: 0,
};
const alerts = deriveBuildingAlerts({
  cubes: [plot], citizens: fresh.citizens, landRequests: [req],
  gold: fresh.gold, prices: fresh.prices,
  population: fresh.population, totalMonths: fresh.totalMonths,
  warehouse: fresh.warehouse, staffedSlots: new Set<string>(),
} as never);
const landAlert = alerts.find((a) => a.kind === 'land_request');
check('land-request alert stands', !!landAlert, JSON.stringify(alerts));
check('alert declares grant deficit-only, reserve/working unfunded',
  !!landAlert &&
  landAlert.detailAr.includes('المنحة لعجز الأرض والمشروع بس') &&
  landAlert.detailAr.includes('الاحتياطي ومال التشغيل مش مموّلين'),
  landAlert?.detailAr ?? 'no alert');
check('alert detail segments under 12 words',
  !!landAlert && segmentsUnder12([landAlert.detailAr]),
  landAlert?.detailAr ?? 'no alert');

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

// Face defect 2: while closed, mechanism lines are conditional
// («عند الفتح»), never present-tense registration promises.
check('closed referral mechanism lines are conditional',
  guest.linesAr.includes('عند الفتح: صديقك يفتح الرابط ويسجل.') &&
  guest.linesAr.includes('عند الفتح تتسجل الدعوة وتكسبان معًا.') &&
  !guest.linesAr.includes('صديقك يفتح الرابط ويسجل دخوله.') &&
  !guest.linesAr.includes('الدعوة تتسجل تلقائيًا، وتكسبان معًا.'),
  guest.linesAr.slice(0, 3).join(' | '));
const open = referralView({
  rulesPublished: true, signedIn: true, ownUid: 'u1',
  origin: 'https://x', citizens: 36,
});
check('published referral keeps present-tense mechanism + link',
  open.link !== null &&
  open.linesAr.includes('صديقك يفتح الرابط ويسجل دخوله.') &&
  open.linesAr.includes('الدعوة تتسجل تلقائيًا، وتكسبان معًا.'),
  open.linesAr.slice(0, 3).join(' | '));
check('referral segments under 12 words',
  segmentsUnder12(guest.linesAr) && segmentsUnder12(open.linesAr));

// Face defect 3: open-goal lines must not promise a working
// settings link / automatic registration while the gate is shut.
const goalLines = openGoalLines(undefined, 0);
check('open-goal referral lines conditional on opening',
  goalLines.includes('الإحالة برابط دعوة من الإعدادات عند فتحه.') &&
  goalLines.includes('التسجيل تلقائي بعد دخول المدعو عند الفتح.') &&
  !goalLines.includes('الإحالة برابط دعوة من الإعدادات.') &&
  !goalLines.includes('التسجيل تلقائي بعد دخول المدعو.'),
  goalLines.filter((l) => l.includes('إحالة') || l.includes('التسجيل')).join(' | '));
check('open-goal segments under 12 words', segmentsUnder12(goalLines),
  goalLines.filter((l) => !segmentsUnder12([l])).join(' | '));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.971', !!ver && Number(ver[1]) >= 971, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
