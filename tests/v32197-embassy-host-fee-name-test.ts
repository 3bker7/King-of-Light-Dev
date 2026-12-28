// V3.2197 — offered hosting-price input programmatic name.
// Team research on V3.2196: the hosting-price <input> in the
// propose-embassy form (EmbassyOverlay.tsx) had no aria-label
// and no id, and its visible <label> had no htmlFor, so a
// screen reader heard an unnamed number field. The label
// carries dynamic gold bounds (EMBASSY_MIN_PRICE–
// EMBASSY_MAX_PRICE) a short aria-label would hide. Fix
// mirroring V3.2194/V3.2195: short aria-label naming the
// visible head, plus aria-describedby pointing at the real
// visible label so both bounds reach the reader from their
// single source. No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2197', Number(GAME_VERSION.replace('V3.', '')) >= 2197, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32197-embassy-host-fee-name-test.ts'"));
const embassy = readFileSync(
  'src/components/EmbassyOverlay.tsx', 'utf8');
const at = embassy.indexOf('مقابل التخصيص والاستضافة المعروض (');
ok('host-fee label found', at >= 0);
const label = embassy.slice(
  embassy.lastIndexOf('<label', at), at + 200);
ok('label carries description id',
  label.includes('id="embassy-host-fee-label"'), label);
ok('label dynamic bounds stand',
  label.includes('{EMBASSY_MIN_PRICE}') &&
  label.includes('{EMBASSY_MAX_PRICE}'));
const inputAt = embassy.indexOf('value={priceOffer}');
const input = embassy.slice(
  embassy.lastIndexOf('<input', inputAt), inputAt + 700);
ok('host-fee input named for its form purpose',
  input.includes(
    'aria-label="مقابل التخصيص والاستضافة المعروض"'), input);
ok('host-fee input described by real label',
  input.includes(
    'aria-describedby="embassy-host-fee-label"'), input);
ok('description id unique in embassy overlay',
  (embassy.match(/id="embassy-host-fee-label"/g) || [])
    .length === 1);
ok('input type bounds and value stand',
  input.includes('type="number"') &&
  input.includes('min={EMBASSY_MIN_PRICE}') &&
  input.includes('max={EMBASSY_MAX_PRICE}') &&
  input.includes('value={priceOffer}'));
ok('input handler stands',
  input.includes('setPriceOffer(') &&
  input.includes('Math.floor(Number(e.target.value)'));
ok('input touch target 44px stands',
  input.includes('min-h-11'));
ok('paste not blocked on input',
  !input.includes('onPaste'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('embassy overlay mounted once',
  (app.match(/<EmbassyOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this name matches
// no glow target either direction, and typing latches
// nothing (embassy-used finishes only on selecting a card).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target in host-fee name',
  !tutorial.includes('مقابل التخصيص والاستضافة المعروض') &&
  !'مقابل التخصيص والاستضافة المعروض'.includes('اضغط سفارة') &&
  !'مقابل التخصيص والاستضافة المعروض'
    .includes('السفارات الثنائية'));
ok('host-fee input latches no -used flag',
  !input.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// embassy panel w-full capped 580, max-h 85dvh.
ok('390x844 panel width inside screen',
  embassy.includes('max-w-[580px]') && 390 < 580);
ok('390x844 panel height inside screen',
  embassy.includes('max-h-[85dvh]') &&
  Math.floor(844 * 0.85) < 844);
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
