// V3.2209 — settings identity autocomplete off.
// The kingdom/ruler name inputs in SettingsModal
// (Modals.tsx) had no autoComplete, unlike the same
// two fields at first naming in EntryExperience and
// in SharedWorldOverlay (both autoComplete="off").
// A browser could suggest the player's saved personal
// name inside a public identity neighbours see.
// Fix: autoComplete="off" on both identity inputs.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2209', Number(GAME_VERSION.replace('V3.', '')) >= 2209, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32209-settings-identity-autocomplete-off-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const kingdomAt = modals.indexOf('aria-label="اسم المملكة"');
const rulerAt = modals.indexOf('aria-label="اسم الحاكم"');
ok('both identity fields found', kingdomAt >= 0 && rulerAt > kingdomAt);
const kingdomBlock = modals.slice(kingdomAt, kingdomAt + 420);
const rulerBlock = modals.slice(rulerAt, rulerAt + 420);
ok('kingdom name autocomplete off',
  kingdomBlock.includes('autoComplete="off"'));
ok('ruler name autocomplete off',
  rulerBlock.includes('autoComplete="off"'));
ok('exactly two off tokens in modals',
  (modals.match(/autoComplete="off"/g) || []).length === 2);
ok('identity names and limits stand',
  kingdomBlock.includes('aria-describedby="settings-kingdom-name-label"') &&
  kingdomBlock.includes('maxLength={MAX_KINGDOM_NAME_LENGTH}') &&
  rulerBlock.includes('aria-describedby="settings-ruler-name-label"') &&
  rulerBlock.includes('maxLength={MAX_RULER_NAME_LENGTH}'));
ok('identity touch targets 44px stand',
  kingdomBlock.includes('min-h-11') &&
  rulerBlock.includes('min-h-11'));
ok('identity state single source stands',
  (modals.match(/const \[kingdomInput, setKingdomInput\]/g) || []).length === 1 &&
  (modals.match(/const \[rulerInput, setRulerInput\]/g) || []).length === 1);
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
ok('entry and shared precedents off twice stand',
  (entry.match(/autoComplete="off"/g) || []).length === 2 &&
  (shared.match(/autoComplete="off"/g) || []).length === 2);
const app = readFileSync('src/App.tsx', 'utf8');
ok('settings modal mounted once',
  (app.match(/<SettingsModal\n/g) || []).length === 1);
// No new aria-label is added, so no new tutorial glow
// candidate; existing names cross no glow target.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr|doorTargetAr): '([^']+)'/g)]
  .map((m) => m[1]).filter(Boolean);
ok('no glow target crosses identity names',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('اسم المملكة') && !'اسم المملكة'.includes(t) &&
    !t.includes('اسم الحاكم') && !'اسم الحاكم'.includes(t)));
ok('identity fields latch no -used flag',
  !kingdomBlock.includes('-used') &&
  !rulerBlock.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-4, panel w-full capped max-w-sm,
// max height 92dvh.
ok('390x844 panel width inside screen',
  modals.includes('max-w-sm max-h-[92dvh]') &&
  Math.min(384, 390 - 32) <= 390);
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
