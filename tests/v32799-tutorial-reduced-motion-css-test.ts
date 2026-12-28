// V3.2799 — TutorialOverlay reduced-motion block carried a
// dangling selector (`[data-tutorial-overlay] .tutorial-in,`
// then `}`) left when slim-bar removed card/dots transitions:
// invalid CSS on the player face. Fix completes the rule with
// transition:none; v32133 healed to current law (no slide/dots
// transitions exist; any future one must be stopped).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2799',
  Number(GAME_VERSION.replace('V3.', '')) >= 2799, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32799-tutorial-reduced-motion-css-test.ts'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const mediaAt = overlay.indexOf('@media (prefers-reduced-motion: reduce)');
const media = mediaAt >= 0 ? overlay.slice(mediaAt, mediaAt + 520) : '';
ok('reduced-motion block found', mediaAt >= 0);
ok('no dangling selector in block', !/,\s*\}/.test(media), media);
ok('transition stop rule complete',
  /\[data-tutorial-overlay\] \.tutorial-in \{ transition: none; \}/.test(media), media);
ok('animations still stopped',
  media.includes('.tutorial-pulse-strong') && /animation: none/.test(media));
const t = readFileSync('tests/v32133-tutorial-transitions-reduced-motion-test.ts', 'utf8');
ok('neighbour no exact old version pin', !/GAME_VERSION === 'V3\./.test(t));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
