// V3.944 — citizen investment + referral claims verified by
// execution: investment financing covers only the land+project
// deficit, never founder reserve or operating money, declared
// since V3.925, pinned. Referral gate is closed (candidate rules
// unpublished) and the face declares no link/reward now. Face
// defect: the settings guest button promised signing in would
// reveal the referral link while the gate is closed — sign-in
// alone reveals nothing until rules publish. No economy numbers
// changed.
import { readFileSync } from 'node:fs';
import { investmentFundingView } from '../src/game/investmentFinance';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Investment: execution — financing capped at land+project even
// when the ask would also cover reserve + operating money.
const fund = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, selfContribution: 0, grantAsk: 450,
});
check('financing is land+project only', fund.financingGold === 300, String(fund.financingGold));
check('reserve stays founder money', fund.linesAr.some((l) => l.includes('احتياطيه 60 ذهب من ماله')));
check('operating money not prefunded', fund.linesAr.some((l) => l.includes('مش مموّل مقدمًا')));
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const invFace = citizenInvestmentFinancingProjectContractView(fresh as never);
check('investment face declares deficit-only financing',
  invFace.linesAr.includes('التمويل يغطي عجز الأرض والمشروع بس'));
check('investment face declares reserve unfunded',
  invFace.linesAr.includes('الاحتياطي ما بيتموّلش، من مال المؤسس'));
check('investment segments under 12 words',
  invFace.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)));

// Referral: gate closed by execution; no link for guest or
// signed-in, and the face declares it.
check('referral gate closed', REFERRAL_RULES_PUBLISHED === false);
const guest = referralView({ signedIn: false, citizens: 10 });
const signed = referralView({ signedIn: true, ownUid: 'u1', origin: 'https://x', citizens: 10 });
check('guest gets no link', guest.link === null);
check('signed-in gets no link while closed', signed.link === null);
check('face declares link not open',
  guest.linesAr.includes('الرابط غير مفتوح: القواعد تنتظر النشر.'));
check('face declares no invite registered now',
  guest.linesAr.includes('لا رابط يُرسل ولا دعوة تُسجل الآن.'));
check('referral segments under 12 words',
  guest.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)),
  guest.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Face defect: button label must not promise sign-in reveals a
// link while the gate is closed.
check('guest button declares closed, not sign-in promise',
  (guest as any).linkButtonAr === 'رابط الدعوة لسه مش مفتوح',
  String((guest as any).linkButtonAr));
check('signed button declares closed',
  (signed as any).linkButtonAr === 'رابط الدعوة لسه مش مفتوح',
  String((signed as any).linkButtonAr));
const open = referralView({ rulesPublished: true, signedIn: false, citizens: 10 });
check('open gate guest button asks sign-in',
  (open as any).linkButtonAr === 'سجل دخولك عشان يظهر رابط دعوتك',
  String((open as any).linkButtonAr));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
check('settings renders view button label', modals.includes('view.linkButtonAr'));
check('settings has no hardcoded sign-in link promise',
  !modals.includes('سجل دخولك عشان يظهر رابط دعوتك'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 944, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3944 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
