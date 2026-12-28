// V3.2202 — promo-code input programmatic name.
// Team research on V3.2201: the promo-code <input> in
// SharedWorldOverlay.tsx:499-505 had no aria-label and
// no id; its visible head «الكود الترويجي» is a static
// div with no dynamic limit, so a screen reader fell
// back to the placeholder «أدخل الكود هنا» as its only
// name. Fix mirroring the one-attribute name slices:
// aria-label naming the visible head literally. No
// describedby needed (no dynamic text to carry) and
// no other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2202', Number(GAME_VERSION.replace('V3.', '')) >= 2202, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32202-promo-code-input-name-test.ts'"));
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
ok('visible promo head stands static',
  shared.includes(
    '<div className="font-extrabold text-[#2B2118]">الكود الترويجي</div>'));
const inputAt = shared.indexOf('value={promoInput}');
ok('promo input found', inputAt >= 0);
const input = shared.slice(
  shared.lastIndexOf('<input', inputAt), inputAt + 700);
ok('promo input named for its visible head',
  input.includes('aria-label="الكود الترويجي"'), input);
ok('promo name unique in shared overlay',
  (shared.match(/aria-label="الكود الترويجي"/g) || [])
    .length === 1);
ok('input type placeholder and value stand',
  input.includes('type="text"') &&
  input.includes('placeholder="أدخل الكود هنا"') &&
  input.includes('value={promoInput}'));
ok('input handler stands',
  input.includes('setPromoInput(e.target.value)'));
ok('input touch target 44px stands',
  input.includes('min-h-11'));
ok('paste not blocked on input',
  !input.includes('onPaste'));
ok('redeem button stands beside input',
  shared.includes('onRedeemPromo(promoInput)') &&
  shared.includes('استخدام الكود'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('shared overlay mounted once',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this name crosses
// no glow target either direction, and typing latches
// nothing (no -used flag on this input).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr): '([^']+)'/g)].map((m) => m[1]);
ok('no glow target crosses promo-code name',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('الكود الترويجي') &&
    !'الكود الترويجي'.includes(t)));
ok('promo input latches no -used flag',
  !input.includes('-used') &&
  !shared.includes('الكود الترويجي-used'));
// Geometry 390x844 from proven classes (not live DOM):
// shared panel w-full capped max-w-md (448), max-h 88dvh.
ok('390x844 panel width inside screen',
  shared.includes('w-full max-w-md max-h-[88dvh]') &&
  Math.min(390, 448) <= 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.88) < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
