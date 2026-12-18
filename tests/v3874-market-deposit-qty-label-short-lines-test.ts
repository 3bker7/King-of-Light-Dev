// V3.874 — market deposit quantity label glued range, stock
// and daily deposit cap into one visual line of exactly 12
// words: «الكمية (من 1 حتى 240 — مخزونك 300 وحد إيداع
// البضاعة اليومي 240)», past احمد's under-12 law (2026-12-17:
// details in full must not reach 12 words). Each fact now
// sits on its own block line. No market logic or caps changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const glued =
  'الكمية (من 1 حتى 240 — مخزونك 300 وحد إيداع البضاعة اليومي 240)';
check(words(glued) === 12, 'glued quantity label was exactly 12 words',
  String(words(glued)));
check(words('الكمية (من 1 حتى 240)') < 12, 'range line under 12 words');
check(words('مخزونك 300') < 12, 'stock line under 12 words');
check(words('وحد إيداع البضاعة اليومي 240') < 12,
  'daily cap line under 12 words');

const panel = readFileSync(
  new URL('../src/components/MarketOverlay.tsx', import.meta.url), 'utf8');
check(!panel.includes('مخزونك {stockForForm} وحد إيداع'),
  'stock and daily cap no longer glued');
check(panel.includes(
  '<span className="block">الكمية (من {MARKET_DEPOSIT_MIN_GROSS} حتى {maxQtyForForm})</span>'),
  'range on own block line');
check(panel.includes(
  '<span className="block">مخزونك {stockForForm}</span>'),
  'stock on own block line');
check(panel.includes(
  '<span className="block">وحد إيداع البضاعة اليومي {MARKET_DEPOSIT_STOCK_PER_DAY}</span>'),
  'daily cap on own block line');

check(GAME_VERSION === 'V3.874', 'version is V3.874', GAME_VERSION);

console.log(`\n==== V3.874 MARKET DEPOSIT QTY LABEL SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
