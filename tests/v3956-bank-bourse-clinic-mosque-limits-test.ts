// V3.956 — bank/bourse + clinic/mosque claims verified by
// execution. The qard hasan comes from People's Palace, never
// People's Bank, and early repayment is full-only: gold below
// the remaining debt is refused, no partial path exists — so
// no face may promise «اسدد مبكراً جزئياً». The world bourse
// face declares last saved price only, no live world trading.
// Clinic medicine is clinic stock with no named pharmacy, and
// prayer times declare approximate kingdom times, never
// precise sharia times. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { executeRepayLoanFull } from '../src/game/bank';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { SHARED_BOURSE_CLOSED_AR } from '../src/net/auditSecurity';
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

// Bank: early repayment is full-only by execution — gold below
// the remaining debt refuses, nothing is paid in part.
const withLoan: any = {
  ...fresh,
  gold: 40,
  bankLoans: [{
    id: 'loan-test', principal: 100, repayable: 100, paidSoFar: 0,
    termMonths: 6, startMonth: 0, missedCount: 0, deferredDue: 0,
    collateralCubeIds: [], status: 'active',
  }],
};
const partial = executeRepayLoanFull(withLoan);
check('partial early repayment refused by execution',
  !partial.success && partial.state.gold === 40 &&
  partial.state.bankLoans[0].paidSoFar === 0 &&
  (partial.errorAr ?? '').includes('عشان تدفع'),
  JSON.stringify({ success: partial.success, gold: partial.state.gold }));
const full = executeRepayLoanFull({ ...withLoan, gold: 100 });
check('full early repayment settles by execution',
  full.success && full.state.gold === 0 &&
  full.state.bankLoans[0].status === 'repaid');
const bankView = bankRequestSourceRepaymentView(fresh);
check('bank declares loan from palace, not bank',
  bankView.linesAr.includes('القرض من القصر، مش البنك') &&
  bankView.linesAr.includes('مش بنك الشعب ومش ذهب من العدم') &&
  bankView.linesAr.includes('كامل أو يفوت كله، مفيش دفع جزئي'),
  bankView.linesAr.join(' | '));
check('bank lines under 12 words',
  bankView.linesAr.every((l) => words(l) < 12),
  bankView.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Face defect: advisor must not promise partial early repayment.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor promises no partial early repayment',
  !advisor.includes('اسدد مبكراً جزئياً'),
  'اسدد مبكراً جزئياً still on the face');
check('advisor declares full-only early repayment',
  advisor.includes('السداد المبكر كامل بس'));

// Bourse: world face is last saved price only, declared.
const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('مش بتسجل حجمًا عالميًا.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));
check('shared bourse closed declaration present',
  SHARED_BOURSE_CLOSED_AR.includes('آخر سعر عالم محفوظ') &&
  SHARED_BOURSE_CLOSED_AR.includes('مش بتحرك سعر العالم'));
check('world bourse lines under 12 words',
  world.linesAr.every((l) => words(l) < 12),
  world.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Clinic: medicine is clinic stock, no named pharmacy, declared.
const clinicCube = fresh.cubes.find((c: any) => c.themeId === 'clinic');
const clinicState: any = clinicCube ? fresh : {
  ...fresh,
  cubes: fresh.cubes.map((c: any, i: number) =>
    i === 0 ? { ...c, themeId: 'clinic', owner: 'player' } : c),
};
const clinicId = clinicCube ? clinicCube.id : clinicState.cubes[0].id;
const clinic = clinicShopMedicineDoctorShelfView(clinicState, clinicId, 0, true);
const clinicText = clinic.linesAr.join('\n');
check('clinic declares no named pharmacy or medicine seller',
  clinicText.includes('مفيش صيدلية مسماة') &&
  clinicText.includes('الدواء مش سلعة على رف المحل'),
  clinicText);
check('clinic segments under 12 words',
  segmentsUnder12(clinic.linesAr),
  clinic.linesAr.join(' | '));

// Mosque: approximate kingdom times declared, never precise.
const mosqueCube = fresh.cubes.find((c: any) => c.themeId === 'mosque');
const mosqueState: any = mosqueCube ? fresh : {
  ...fresh,
  cubes: fresh.cubes.map((c: any, i: number) =>
    i === 0 ? { ...c, themeId: 'mosque', owner: 'player' } : c),
};
const mosqueId = mosqueCube ? mosqueCube.id : mosqueState.cubes[0].id;
const mosque = mosquePrayerSatisfactionExistenceView(mosqueState, mosqueId, 0);
check('mosque declares approximate, not precise sharia times',
  mosque.linesAr.includes('مواقيت مملكة تقريبية، مش شرعية دقيقة.'),
  mosque.linesAr.join(' | '));
check('mosque lines under 12 words',
  mosque.linesAr.every((l) => words(l) < 12),
  mosque.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.956', !!ver && Number(ver[1]) >= 956, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
