// V3.296 — every player-facing tax amount reads gold+silver like the
// gold ledger, never a bare decimal gold. Display only; no math change.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_VERSION } from '../src/game/updateGuard';
import { formatGoldAmountAr } from '../src/game/silver';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const root = new URL('..', import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), 'utf8');

check('version stamp V3.296', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('decimal gold reads gold+silver', formatGoldAmountAr(12.34) === '12 ذهب و34 فضة', formatGoldAmountAr(12.34));
check('whole gold stays whole', formatGoldAmountAr(8) === '8 ذهب', formatGoldAmountAr(8));
check('silver-only reads silver', formatGoldAmountAr(0.4) === '40 فضة', formatGoldAmountAr(0.4));
check('zero reads silver zero', formatGoldAmountAr(0) === '0 فضة', formatGoldAmountAr(0));

const insp = read('src/components/Inspector.tsx');
check('inspector business tax gold+silver', insp.includes('fmtGoldSilver(state.lastMonthStats.businessTax)'));
check('inspector project statement gold+silver',
  insp.includes('fmtGoldSilver(row.dueGold)') && insp.includes('fmtGoldSilver(row.collectedGold)') &&
  insp.includes('fmtGoldSilver(row.uncollectedGold)'));
check('inspector wage tax gold+silver', insp.includes('fmtGoldSilver(state.lastMonthStats.taxWithheld)'));
check('no bare decimal tax in inspector',
  !insp.includes('{state.lastMonthStats.businessTax} ذهب') &&
  !insp.includes('`+${state.lastMonthStats.taxWithheld}`'));
check('shop panel tax gold+silver', read('src/components/HousePanels.tsx').includes('ضريبة {formatGoldAmountAr(l.tax)}'));
check('away report tax gold+silver', read('src/components/AwayReport.tsx').includes('formatGoldAmountAr(report.businessTaxTotal ?? 0)'));
check('decree actual gold+silver', read('src/game/decrees.ts').includes('formatGoldAmountAr(Math.abs(actualValue))'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
