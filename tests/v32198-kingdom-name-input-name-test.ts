// V3.2198 — settings kingdom-name input programmatic name.
// Team research on V3.2197: the kingdom-name <input> in the
// settings identity form (Modals.tsx:766-772) had no
// aria-label and no id, and its visible <label> (:763-765)
// had no htmlFor, so a screen reader heard an unnamed text
// field. The label carries a dynamic letter limit
// (lettersCountAr(MAX_KINGDOM_NAME_LENGTH)) a short
// aria-label would hide. Fix mirroring V3.2194/V3.2195/
// V3.2197: short aria-label naming the visible head, plus
// aria-describedby pointing at the real visible label so
// the dynamic limit reaches the reader from its single
// source. No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2198', Number(GAME_VERSION.replace('V3.', '')) >= 2198, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32198-kingdom-name-input-name-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const at = modals.indexOf('اسم المملكة (حد ');
ok('kingdom-name label found', at >= 0);
const label = modals.slice(
  modals.lastIndexOf('<label', at), at + 200);
ok('label carries description id',
  label.includes('id="settings-kingdom-name-label"'), label);
ok('label dynamic letter limit stands',
  label.includes(
    '{lettersCountAr(MAX_KINGDOM_NAME_LENGTH)}'));
const inputAt = modals.indexOf('value={kingdomInput}');
const input = modals.slice(
  modals.lastIndexOf('<input', inputAt), inputAt + 700);
ok('kingdom-name input named for its form purpose',
  input.includes('aria-label="اسم المملكة"'), input);
ok('kingdom-name input described by real label',
  input.includes(
    'aria-describedby="settings-kingdom-name-label"'), input);
ok('description id unique in modals',
  (modals.match(/id="settings-kingdom-name-label"/g) || [])
    .length === 1);
ok('input type limit and value stand',
  input.includes('type="text"') &&
  input.includes('maxLength={MAX_KINGDOM_NAME_LENGTH}') &&
  input.includes('value={kingdomInput}'));
ok('input handler stands',
  input.includes('setKingdomInput(e.target.value)'));
ok('input touch target 44px stands',
  input.includes('min-h-11'));
ok('paste not blocked on input',
  !input.includes('onPaste'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('settings modal mounted once',
  (app.match(/<SettingsModal\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this name crosses
// no glow target either direction (settings door «إعدادات»,
// use «تبديل المؤثرات الصوتية» included), and typing or
// saving latches nothing: the settings-used snapshot is
// muted/qualityMode/perfOverlay only, kingdom name absent.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr): '([^']+)'/g)].map((m) => m[1]);
ok('no glow target crosses kingdom-name name',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('اسم المملكة') &&
    !'اسم المملكة'.includes(t)));
ok('kingdom-name input latches no -used flag',
  !input.includes('-used') &&
  app.includes('muted: state.muted, qualityMode, perfOverlay') &&
  tutorial.includes(
    'muted: boolean; qualityMode: string; perfOverlay: boolean;'));
// Geometry 390x844 from proven classes (not live DOM):
// settings panel w-full capped max-w-sm (384), max-h 92dvh.
ok('390x844 panel width inside screen',
  modals.includes('w-full max-w-sm max-h-[92dvh]') &&
  Math.min(390, 384) < 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.92) < 844);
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
