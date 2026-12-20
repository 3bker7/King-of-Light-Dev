// V3.1471 — the wardrobe intro card's benefit carries a real
// line break (each line under 12 words), but CitizenCard and
// Inspector rendered it in a plain div, collapsing the break
// into one long block on the player's face, against Ahmed's
// under-12-words law. Advisor/family cards already render.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1471, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31471-wardrobe-card-lines-test.ts'"));

// The wardrobe card the player opens really is multi-line.
const wardrobe = CHAIN_INTRO_CARDS.find((c) => c.id === 'wardrobe');
ok('wardrobe card exists', Boolean(wardrobe));
ok('wardrobe benefit is multi-line',
  Boolean(wardrobe?.benefitAr.includes('\n')), wardrobe?.benefitAr);
for (const [label, text] of [
  ['benefit', wardrobe?.benefitAr ?? ''],
  ['help', wardrobe?.helpAr ?? ''],
] as const) {
  for (const [j, line] of text.split('\n').entries()) {
    const words = line.trim().split(/\s+/).filter(Boolean).length;
    ok(`wardrobe ${label} line ${j + 1} under 12 words`, words < 12,
      `${words}: ${line}`);
  }
}

// Both faces that show the wardrobe card must render breaks.
for (const file of ['src/components/CitizenCard.tsx',
                    'src/components/Inspector.tsx']) {
  const src = readFileSync(file, 'utf8');
  ok(`${file} wardrobe benefit renders line breaks`,
    /className="[^"]*whitespace-pre-line[^"]*">\{wardrobeCard\.benefitAr\}/.test(src));
  ok(`${file} wardrobe help renders line breaks`,
    /className="[^"]*whitespace-pre-line[^"]*">\{wardrobeCard\.helpAr\}/.test(src));
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31471 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
