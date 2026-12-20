// V3.1470 — promo-code failure reasons carry real line breaks
// (each line under 12 words), but the shared-world overlay
// rendered the promo message in a plain p, collapsing the
// breaks into one long block on the player's face, against
// Ahmed's under-12-words law. Market/embassy already render.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1470, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31470-promo-message-lines-test.ts'"));

// Multi-line promo reasons exist in the producer the player hits.
const admin = readFileSync('src/net/adminConsole.ts', 'utf8');
const reasonLiterals = [...admin.matchAll(/reasonAr:\s*(?:`([^`]*)`|'([^']*)')/g)]
  .map((m) => (m[1] ?? m[2] ?? '').replace(/\$\{[^}]*\}/g, '0'));
const multiLine = reasonLiterals.filter((t) => t.includes('\\n'));
ok('multi-line promo reasons exist', multiLine.length >= 3,
  String(multiLine.length));
for (const [i, text] of multiLine.entries()) {
  for (const [j, line] of text.split('\\n').entries()) {
    const words = line.trim().split(/\s+/).filter(Boolean).length;
    ok(`reason ${i + 1} line ${j + 1} under 12 words`, words < 12,
      `${words}: ${line}`);
  }
}
// The redeem path really feeds those reasons to the promo message.
const app = readFileSync('src/App.tsx', 'utf8');
ok('redeem failure feeds promo message',
  app.includes('setPromoMessage(res.reasonAr)'));

// The overlay promo message must render those breaks.
const overlay = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
ok('promo message renders line breaks',
  /promoMessage && \(\s*<p className="[^"]*whitespace-pre-line[^"]*">\{promoMessage\}/.test(overlay));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31470 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
