// V3.766 — world-market explainer obeys the under-12-words law
// (owner 2026-12-17: details in full must not reach 12 words).
// Instinct live V3.759 read the market description at ~35 words in
// the «السوق العالمي» panel header. The short text must still say
// what it is (open, between kingdoms, not city market / bourse) and
// name the daily deposit cap and fee (v3290 law).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { STRINGS } from '../src/game/strings';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const text = STRINGS.worldMarketExplainer;

check('version is V3.766', GAME_VERSION === 'V3.766', GAME_VERSION);
check('explainer under 12 words', words(text) < 12,
  `${words(text)} words: ${text}`);
check('explainer still names kingdoms, city market and bourse',
  text.includes('الممالك') && text.includes('سوق المدينة') &&
  text.includes('البورصة'), text);
check('explainer still says open with cap and fee',
  text.includes('مفتوح') && text.includes('7500') &&
  text.includes('240') && text.includes('5%') &&
  !text.includes('موقوف'), text);

const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
check('overlay still renders the explainer (control)',
  overlay.includes('{STRINGS.worldMarketExplainer}'));

const src = readFileSync('src/game/strings.ts', 'utf8');
check('source scan: no long explainer literal remains',
  !src.includes('سوق مفتوح بين ممالك لاعبين حقيقيين'));

console.log(`\n==== V3.766 WORLD MARKET EXPLAINER UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
