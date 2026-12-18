// V3.984 — bank loan / early repayment + world bourse
// claims re-verified by execution. The qard hasan is paid
// from People's Palace gold (bank gold does not move) and
// early repayment is full-only (gold below the remaining
// debt is refused, nothing partial is taken). The world
// bourse is the last saved world price only: client writes
// are closed, deals settle locally and never move the
// world price. Face defects fixed: the bank panel header
// subtitle named neither source («قرض برهن أرض» under the
// combined palace+bank title, readable as a bank loan),
// and the world-bourse panel announced «السوق المشترك
// مفتوح» beside the world price, readable as live shared
// world trading while only the player market is open.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  executeTakeLoan, executeRepayLoanFull, isEligibleCollateralCube,
} from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import {
  SHARED_BOURSE_CLOSED_AR, SHARED_BOURSE_CLIENT_WRITES_CLOSED,
} from '../src/net/auditSecurity';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Loan by execution: palace pays, bank gold still.
const elig = fresh.cubes.filter((c: any) =>
  isEligibleCollateralCube(fresh.cubes, c, null, fresh.camp?.cubeId ?? null));
const collSum = elig.reduce(
  (a: number, c: any) => a + getCubePurchasePrice(fresh.cubes, c), 0);
const principal = Math.min(500, collSum);
const loanRes = executeTakeLoan(fresh, {
  principal, termMonths: 6, collateralCubeIds: elig.map((c: any) => c.id),
});
check('loan succeeds by execution', loanRes.success, loanRes.errorAr ?? '');
check('palace paid the principal, bank gold did not move',
  loanRes.state.palaceOfPeople.gold === fresh.palaceOfPeople.gold - principal &&
  loanRes.state.peoplesBank.gold === fresh.peoplesBank.gold &&
  loanRes.state.gold === fresh.gold + principal);

// Early repayment is full-only by execution: gold below the
// remaining debt is refused and nothing partial is taken.
const poor: any = { ...loanRes.state, gold: principal - 1 };
const partial = executeRepayLoanFull(poor);
check('partial early repayment refused by execution',
  !partial.success &&
  partial.state.gold === principal - 1 &&
  partial.state.bankLoans.some((l: any) => l.status === 'active'),
  partial.errorAr ?? '');
const full = executeRepayLoanFull(loanRes.state);
check('full early repayment succeeds by execution',
  full.success &&
  full.state.bankLoans.every((l: any) => l.status !== 'active') &&
  full.state.palaceOfPeople.gold === fresh.palaceOfPeople.gold);
const bankView = bankRequestSourceRepaymentView(loanRes.state);
check('bank view declares palace source and full-only early repay',
  bankView.linesAr.includes('القرض من القصر، مش البنك') &&
  bankView.linesAr.includes('كامل أو يفوت كله، مفيش دفع جزئي'),
  bankView.linesAr.join(' | '));
check('bank lines under 12 words',
  bankView.linesAr.every((l) => words(l) < 12));

// Face defect 1: the panel header subtitle must name each
// source beside itself — palace loan, bank istisna.
const bankOverlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
check('bank header subtitle declares palace loan and bank istisna',
  bankOverlay.includes('قرض القصر برهن أرض، واستصناع البنك'));
check('no source-less bank header subtitle remains',
  !bankOverlay.includes('قرض برهن أرض، واستصناع بناء'));
check('early repay button declares paying all now',
  bankOverlay.includes('ادفع الكل دلوقتي'));

// World bourse by execution: writes closed, last saved
// price only, no world volume, price does not move.
check('world bourse client writes closed by execution',
  SHARED_BOURSE_CLIENT_WRITES_CLOSED === true);
const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('صفقتك تتسوى بمملكتك بس.') &&
  world.linesAr.includes('مش بتسجل حجمًا عالميًا.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));
check('shared bourse closed declaration present',
  SHARED_BOURSE_CLOSED_AR.includes('آخر سعر عالم محفوظ') &&
  SHARED_BOURSE_CLOSED_AR.includes('مش بتحرك سعر العالم'));
check('world subtitle declares last saved price',
  STRINGS.bourse.subtitleWorld.includes('آخر سعر عالم محفوظ'));

// Face defect 2: the open-market line inside the world
// bourse panel must name the player market, never read as
// live shared world trading beside the saved world price.
const boursePanel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
check('open line names the player market beside world price',
  boursePanel.includes('سوق اللاعبين مفتوح: 7500 فضة، 240 وحدة، عمولة 5%.'));
check('no shared-market-open promise beside world price remains',
  !boursePanel.includes('السوق المشترك مفتوح'));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.984', !!ver && Number(ver[1]) >= 984,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
