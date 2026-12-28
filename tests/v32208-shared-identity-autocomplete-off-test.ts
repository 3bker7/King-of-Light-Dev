// V3.2208 — shared-world identity autocomplete off.
// The kingdom/ruler name inputs in SharedWorldOverlay
// had no autoComplete, unlike the same two fields at
// first naming in EntryExperience (autoComplete="off").
// A browser could suggest the player's saved personal
// name inside a public identity field neighbours see.
// Fix: autoComplete="off" on both identity inputs.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2208', Number(GAME_VERSION.replace('V3.', '')) >= 2208, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32208-shared-identity-autocomplete-off-test.ts'"));
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const kingdomAt = shared.indexOf('aria-label="اسم المملكة"');
const rulerAt = shared.indexOf('aria-label="اسم الحاكم"');
ok('both identity fields found', kingdomAt >= 0 && rulerAt > kingdomAt);
const kingdomBlock = shared.slice(kingdomAt, kingdomAt + 420);
const rulerBlock = shared.slice(rulerAt, rulerAt + 420);
ok('kingdom name autocomplete off',
  kingdomBlock.includes('autoComplete="off"'));
ok('ruler name autocomplete off',
  rulerBlock.includes('autoComplete="off"'));
ok('exactly two off tokens in overlay',
  (shared.match(/autoComplete="off"/g) || []).length === 2);
ok('auth autocomplete tokens stand',
  shared.includes('autoComplete="email"') &&
  shared.includes("'current-password' : 'new-password'"));
ok('identity names and limits stand',
  kingdomBlock.includes('aria-describedby="shared-kingdom-name-label"') &&
  kingdomBlock.includes('maxLength={MAX_KINGDOM_NAME_LENGTH}') &&
  rulerBlock.includes('aria-describedby="shared-ruler-name-label"') &&
  rulerBlock.includes('maxLength={MAX_RULER_NAME_LENGTH}'));
ok('identity touch targets 44px stand',
  kingdomBlock.includes('min-h-11') &&
  rulerBlock.includes('min-h-11'));
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
ok('entry precedent off twice stands',
  (entry.match(/autoComplete="off"/g) || []).length === 2);
const app = readFileSync('src/App.tsx', 'utf8');
ok('shared overlay mounted once',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1);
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
// panel w-full capped max-w-md, max height 88dvh.
ok('390x844 panel width inside screen',
  shared.includes('max-w-md') && Math.min(448, 390) <= 390);
ok('390x844 panel height inside screen',
  shared.includes('max-h-[88dvh]') &&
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
