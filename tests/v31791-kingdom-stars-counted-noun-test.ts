// V3.1791 — the stars panel printed a fixed singular on the
// visible line («2 نجمة», «3 نجمة», «5 نجمة») and a fixed
// plural in its aria label («1 نجوم», «2 نجوم»), while kingdom
// stars run 0..5 in half steps: 2 takes the dual, 3-5 the
// plural, and a half step the singular. Now via a new
// starsOrFractionCountAr from the countedNounAr family
// (V3.1689) on both faces. Display only, no number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1791, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31791-kingdom-stars-counted-noun-test.ts'"));

const mod = await import('../src/game/countNounAr') as Record<string, unknown>;
const starsAr = mod.starsOrFractionCountAr as
  ((n: number) => string) | undefined;
ok('starsOrFractionCountAr exists', typeof starsAr === 'function');

const cases: Array<[number, string]> = [
  [0, '0 نجمة'],
  [0.5, '0.5 نجمة'],
  [1, '1 نجمة'],
  [1.5, '1.5 نجمة'],
  [2, '2 نجمتان'],
  [2.5, '2.5 نجمة'],
  [3, '3 نجوم'],
  [4, '4 نجوم'],
  [5, '5 نجوم'],
];
for (const [n, want] of cases) {
  const got = starsAr ? starsAr(n) : '(missing helper)';
  ok(`stars ${n}`, got === want, got);
  ok(`line under 12 words: ${want} — كل مملكة تبدأ من صفر.`,
    words(`${want} — كل مملكة تبدأ من صفر.`) < 12);
}

const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('no fixed plural aria face remains',
  !panel.includes('aria-label={`${stars} نجوم`}'),
  'fixed نجوم aria face still present');
ok('no fixed singular visible face remains',
  !panel.includes('</span> نجمة — كل مملكة تبدأ من صفر.'),
  'fixed نجمة visible face still present');
ok('both faces use starsOrFractionCountAr',
  (panel.match(/starsOrFractionCountAr\(stars\)/g) ?? []).length >= 2);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
