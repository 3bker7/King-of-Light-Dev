// V3.968 — bank loan + world bourse claims verified by
// execution. The qard hasan is paid from People's Palace gold:
// palace falls by the principal, treasury rises by it, and
// People's Bank gold does not move — no bank loan, no minted
// gold. The world bourse is the last saved world price only:
// client writes are closed, deals settle locally, no world
// volume is recorded and the world price does not move — so
// no face may promise shared-world trading. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { executeTakeLoan, isEligibleCollateralCube } from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { SHARED_BOURSE_CLOSED_AR } from '../src/net/auditSecurity';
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

// Bank: loan execution moves palace gold only; bank gold still.
const elig = fresh.cubes.filter((c: any) =>
  isEligibleCollateralCube(fresh.cubes, c, null, fresh.camp?.cubeId ?? null));
const collSum = elig.reduce(
  (a: number, c: any) => a + getCubePurchasePrice(fresh.cubes, c), 0);
const principal = Math.min(500, collSum);
check('fresh kingdom has loan collateral', principal >= 100, `sum=${collSum}`);
const palaceBefore = fresh.palaceOfPeople.gold;
const bankBefore = fresh.peoplesBank.gold;
const goldBefore = fresh.gold;
const loanRes = executeTakeLoan(fresh, {
  principal, termMonths: 6, collateralCubeIds: elig.map((c: any) => c.id),
});
check('loan succeeds by execution', loanRes.success, loanRes.errorAr ?? '');
check('palace paid the principal by execution',
  loanRes.state.palaceOfPeople.gold === palaceBefore - principal,
  `palace ${palaceBefore} -> ${loanRes.state.palaceOfPeople.gold}`);
check('treasury received exactly the principal',
  loanRes.state.gold === goldBefore + principal);
check('people bank gold did not move by execution',
  loanRes.state.peoplesBank.gold === bankBefore,
  `bank ${bankBefore} -> ${loanRes.state.peoplesBank.gold}`);
const bankView = bankRequestSourceRepaymentView(fresh);
check('bank declares loan from palace, not bank, not minted',
  bankView.linesAr.includes('القرض من القصر، مش البنك') &&
  bankView.linesAr.includes('مش بنك الشعب ومش ذهب من العدم'),
  bankView.linesAr.join(' | '));
check('bank lines under 12 words',
  bankView.linesAr.every((l) => words(l) < 12));
const bankOverlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
check('bank overlay names palace as loan source',
  bankOverlay.includes('قرضك الحسن من قصر الشعب') &&
  bankOverlay.includes('اطلب القرض من قصر الشعب') &&
  !bankOverlay.includes('قرضك الحسن من بنك الشعب'));

// Bourse: world face is last saved price only, declared.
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

// Face defect: entry guest-lock reason must not promise
// shared-world trading while the world bourse is read-only.
const lockReason = (STRINGS.entry as any).locks.world_bourse.reason as string;
check('entry lock promises no shared-world trading',
  !lockReason.includes('تداول على مستوى العالم المشترك'), lockReason);
check('entry lock declares last saved world price',
  lockReason.includes('آخر سعر عالم محفوظ'), lockReason);
check('entry lock reason under 12 words', words(lockReason) < 12, lockReason);

const ver968 = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.968', !!ver968 && Number(ver968[1]) >= 968, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
