// V3.788 — minimum-loan refusal obeys under-12-words law.
import { executeTakeLoan, MIN_LOAN } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const result = executeTakeLoan({ bankTrust: 50 } as any, {
  principal: MIN_LOAN - 25,
  termMonths: 3,
  collateralCubeIds: [],
});
check('loan refused', result.success === false);
check('exact short message', result.errorAr === `أقل قرض حسن بقصر الشعب ${MIN_LOAN} ذهب؛ زوّد 25 ذهب`, result.errorAr);
check('message under 12 words', !!result.errorAr && words(result.errorAr) < 12, `${result.errorAr && words(result.errorAr)}`);
check('minimum preserved', !!result.errorAr?.includes(String(MIN_LOAN)));
check('shortfall preserved', !!result.errorAr?.includes('25'));
check('version is V3.788', GAME_VERSION === 'V3.788', GAME_VERSION);
console.log(`\n==== V3.788 MIN LOAN REFUSAL UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
