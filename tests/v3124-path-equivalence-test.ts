// V3.124: R-071 worker-without-a-project path equivalence +
// inbound-stock cache exactness (welfare fingerprint unchanged in
// economy certification: seed11 welfare 6mo 1fbd6bd6 before/after).
import { judgePathEquivalence } from '../src/game/kingdomIdentity';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); } };
const cell = (path: 'sustenance'|'craft'|'trade', emp: number|null, poor: number|null, arr = 0) =>
  ({ path, adultEmploymentPct: emp, adultIncomePoorPct: poor, arrearsGold: arr });
// each path wins somewhere, loses elsewhere: no dominance
check('no dominant path', judgePathEquivalence([
  cell('sustenance', 95, 20), cell('craft', 85, 5), cell('trade', 90, 12),
]).dominantPath === null);
// one path best on employment AND poverty: dominance detected
check('dominant detected', judgePathEquivalence([
  cell('sustenance', 95, 5), cell('craft', 85, 20), cell('trade', 90, 12),
]).dominantPath === 'sustenance');
// arrears block a would-be dominator (justice lens)
check('arrears block dominance', judgePathEquivalence([
  cell('sustenance', 95, 5, 10), cell('craft', 85, 20), cell('trade', 90, 12),
]).dominantPath === null);
// identical outcomes: no strict win, no dominance declared
check('identical not dominant', judgePathEquivalence([
  cell('sustenance', 90, 10), cell('craft', 90, 10),
]).dominantPath === null);
// missing data is unpublished, never a win
const missing = judgePathEquivalence([cell('sustenance', 95, 5), cell('craft', null, null)]);
check('missing unpublished', missing.dominantPath === null && missing.verdictAr.includes('غير منشور'));
console.log(`v3124 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
