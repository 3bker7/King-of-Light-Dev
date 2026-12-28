// V3.2496 — typed-only law. Every beat target is
// published typed (V3.2490 coverage), yet when the
// typed element was absent from the DOM (closed
// panel) guide/glow fell back to Arabic aria-label
// substring scan — the exact match that rang the
// whole dock nav and clicked wrong twins (owner:
// guidance wrong / press does not take me). A typed
// beat now rings/guides its typed element or its
// folded route pill only; absent = no fake ring,
// guide opens route doors instead.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as T from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2496', Number(GAME_VERSION.replace('V3.', '')) >= 2496);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32496-typed-only-law-test.ts'));

const overlay = read('src/components/TutorialOverlay.tsx');
// Guide finder: no aria-label substring fallback.
ok('guide no text fallback', !overlay.includes(
  ".includes(beatTargetAr) && usable"));
// Glow: typed beat never scans all aria-labels.
ok('glow no full text scan', !overlay.includes(
  "document.querySelectorAll<HTMLElement>('[aria-label]')"));
ok('glow typed-only hit', !overlay.includes(
  'pickGlowTarget(candidates, beatTargetAr)'));
// Route pill/header still measured for folded doors.
ok('route pill still measured',
  overlay.includes('[data-ui="menu-pill"]'));

// Every beat of every step carries typed/none target.
let beats = 0, typed = 0;
for (const step of T.TUTORIAL_STEPS)
  for (const b of T.tutorialBeats(step, [], [], 3)) {
    beats++;
    if (b.target.kind !== 'none' &&
      T.tutorialTargetKey(b.target).includes(':')) typed++;
    else if (b.target.kind === 'none') typed++;
  }
ok('all beats typed or none', beats > 0 && typed === beats);

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: i * 1000 } as never);
ok('sim60 finite', Number.isFinite(s.gold));

console.log(`v32496 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
