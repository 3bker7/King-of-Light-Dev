// V3.861 — developer-account market note second visual segment
// was 14 words, past احمد's under-12 law (2026-12-17). Each fact
// is now its own short visual line.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/MarketOverlay.tsx', import.meta.url), 'utf8');

const joined =
  'المطوّر في أي وضع — يمكنك المشاهدة فقط، حتى لا يحرّك الحساب الإداري السوق المشترك.';
check(words(joined) >= 12, 'joined developer note reached 12 words',
  `${words(joined)} words`);
check(!src.includes('المشاهدة فقط، حتى لا يحرّك الحساب الإداري السوق المشترك'),
  'long joined note gone');

for (const line of [
  'لا بيع ولا شراء ولا تحصيل',
  'من حساب المطوّر في أي وضع',
  'يمكنك المشاهدة فقط',
  'حتى لا يحرّك السوق المشترك.',
]) {
  check(words(line) < 12, `short: ${line}`, `${words(line)} words`);
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}
check(GAME_VERSION === 'V3.861', 'version is V3.861', GAME_VERSION);

console.log(`\n==== V3.861 DEVELOPER MARKET SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
