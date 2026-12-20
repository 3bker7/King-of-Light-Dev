// V3.1472 — the possessions and diamond-box intro cards carry
// real line breaks (each line under 12 words), but the palace
// IntroCardBlock rendered benefit/help in plain p elements,
// collapsing the breaks into one long block on the player's
// face, against Ahmed's under-12-words law. The advisor's own
// IntroCardBlock already renders whitespace-pre-line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  POSSESSIONS_INTRO_CARD,
  SKINS_STORE_INTRO_CARD,
} from '../src/game/themePackages';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1472, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31472-palace-intro-card-lines-test.ts'"));

// Both cards the player opens really are multi-line, short lines.
for (const card of [POSSESSIONS_INTRO_CARD, SKINS_STORE_INTRO_CARD]) {
  for (const [label, text] of [
    ['benefit', card.benefitAr],
    ['help', card.helpAr],
  ] as const) {
    ok(`${card.id} ${label} is multi-line`, text.includes('\n'), text);
    for (const [j, line] of text.split('\n').entries()) {
      const words = line.trim().split(/\s+/).filter(Boolean).length;
      ok(`${card.id} ${label} line ${j + 1} under 12 words`, words < 12,
        `${words}: ${line}`);
    }
  }
}

// The palace block that shows both cards must render breaks.
const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('palace intro benefit renders line breaks',
  /className="[^"]*whitespace-pre-line[^"]*">\{card\.benefitAr\}/.test(src));
ok('palace intro help renders line breaks',
  /className="[^"]*whitespace-pre-line[^"]*">\{card\.helpAr\}/.test(src));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31472 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
