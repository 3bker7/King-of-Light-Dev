// V3.798 — private-shop ledger obeys under-12-words law.
// ShopHousePanel rendered label + sales + purchases + wages + upkeep
// + tax + net profit as ONE visual line (17 words with a silver tax),
// violating احمد law (2026-12-17): details in full must not reach
// 12 words. The six real ledger values stay; only line breaks change.
import { readFileSync } from 'node:fs';
import { shopHouseView } from '../src/game/houses';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const cube = ({
  id: 5, owner: 'player', themeId: 'shop', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: 7,
  privateBooks: { sales: 12.5, purchases: 5, wages: 2, upkeep: 1, tax: 0.5 },
} as unknown) as Cube;
const view = shopHouseView({ cube, stock: { bread: 10 }, ownerNameAr: 'سارة' });
const l = view.ledger.running;
check('ledger values come from real private books',
  l.sales === 12.5 && l.purchases === 5 && l.wages === 2 &&
  l.upkeep === 1 && l.tax === 0.5 && l.net === 4,
  JSON.stringify(l));

const first = `الشهر الجاري: مبيعات ${l.sales} · مشتريات ${l.purchases} · أجور ${l.wages}`;
const second = `صيانة ${l.upkeep} · ضريبة ${formatGoldAmountAr(l.tax)} · صافي الربح ${l.net} ذهب`;
check('first ledger line under 12 words', words(first) < 12,
  `${words(first)}:${first}`);
check('second ledger line under 12 words', words(second) < 12,
  `${words(second)}:${second}`);
check('joined ledger would break the law (defect shape)',
  words(`${first} · ${second}`) >= 12,
  `${words(`${first} · ${second}`)}`);
check('ledger meaning kept',
  ['مبيعات', 'مشتريات', 'أجور', 'صيانة', 'ضريبة', 'صافي الربح']
    .every((label) => `${first} ${second}`.includes(label)));

const panel = readFileSync(
  new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8');
check('shop panel renders ledger as two visual lines',
  panel.includes('{label}: مبيعات {l.sales} · مشتريات {l.purchases} · أجور {l.wages}') &&
  panel.includes('صيانة {l.upkeep} · ضريبة {formatGoldAmountAr(l.tax)} ·') &&
  (panel.match(/<div>\s*\{label\}: مبيعات/g)?.length ?? 0) === 1 &&
  (panel.match(/<div>\s*صيانة \{l\.upkeep\}/g)?.length ?? 0) === 1);
check('old one-line ledger shape is gone',
  !panel.includes('أجور {l.wages} ·\n      صيانة'));

check('version is V3.798', GAME_VERSION === 'V3.798', GAME_VERSION);
console.log(`\n==== V3.798 SHOP LEDGER LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
