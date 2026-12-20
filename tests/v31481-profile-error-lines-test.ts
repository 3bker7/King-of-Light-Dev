// V3.1481 — profile-save failure messages carry real line breaks,
// each line under 12 words, but both identity forms (settings and
// shared world) rendered the error in a plain element, collapsing
// the breaks into one 12-word block on the player's face, against
// احمد's law that full details never reach 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1481, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31481-profile-error-lines-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const messages = [
  'اتحفظ على جهازك؛ مكان مملكتك مش معروف.\\nادخل العالم المشترك وحاول تاني.',
  'اتحفظ على جهازك؛ العالم المشترك ما أكّدش.\\nتحقق من الاتصال وحاول تاني.',
  'اتحفظ على جهازك؛ نشر الاسم فشل.\\nتحقق من الاتصال وحاول تاني.',
];
for (const m of messages) {
  ok('profile error message exists with break', app.includes(m), m);
  const lines = m.split('\\n');
  ok('each message line under 12 words',
    lines.every((l) => words(l) < 12), lines.map(words).join(','));
  ok('collapsed message reaches 12 words or near',
    words(m.replace('\\n', ' ')) >= 11, String(words(m.replace('\\n', ' '))));
}

for (const file of ['src/components/Modals.tsx', 'src/components/SharedWorldOverlay.tsx']) {
  const src = readFileSync(file, 'utf8');
  const idx = src.indexOf('{profileError && (');
  const block = idx >= 0 ? src.slice(idx, idx + 300) : '';
  ok(`${file} renders profile error lines`,
    block.includes('whitespace-pre-line') && block.includes('{profileError}'),
    block.replace(/\s+/g, ' ').slice(0, 160));
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
