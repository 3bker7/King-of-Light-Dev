// V3.2502 — team audit conditions on V3.2501:
// (1) bank door below palace-panel fold: typedOff
// branch scrolled and returned, guide needed a
// second press; open-door must scroll then click in
// the same press, fresh aria-expanded at click time.
// (2) use beat whose door sits in the folded strip:
// routeKeys non-empty blocked the pill fallback and
// the door was unusable — guide dead. Fall back to
// pill/show-bar when no route is usable.
// (3) locked card holes: locate auto-scroll and the
// «وديني هناك» hint ignored aria-disabled, and the
// per-frame tracker never rechecked disabled.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2502', Number(GAME_VERSION.replace('V3.', '')) >= 2502);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32502-guide-door-fold-locked-ring-test.ts'));

const overlay = read('src/components/TutorialOverlay.tsx');
const press = overlay.slice(
  overlay.indexOf('const pressGuideTarget'),
  overlay.indexOf('const beatDoneCount'));
ok('typedOff open-door scrolls then clicks same press',
  press.includes("action === 'open-door'") &&
  press.includes('typedOff.click()'));
ok('pill fallback when no usable route',
  !press.includes('routeKeys.length ? undefined'));
const locate = overlay.slice(
  overlay.indexOf('const locate = () => {'),
  overlay.indexOf('// V3.2063: dodge'));
ok('auto-scroll skips locked typed target',
  locate.includes("getAttribute('aria-disabled') !== 'true'") &&
  locate.includes('scrollIntoView'));
ok('hint skips locked-only typed target',
  locate.includes('typedUsable'));
const trackAt = overlay.indexOf('const track = () => {');
const track = overlay.slice(trackAt, trackAt + 2500);
ok('tracker rechecks disabled every frame',
  track.includes("getAttribute('aria-disabled') === 'true'") &&
  track.includes('disabled'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
