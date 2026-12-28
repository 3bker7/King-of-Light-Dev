// V3.2495 — invisible-target law. Team audit HOLD on
// V3.2490/V3.2491: usable()/pickGlowBy checked rect +
// disabled + clip + cover only, so a display:none /
// visibility:hidden / opacity:0 / aria-hidden twin
// with a live rect could win the ring and the guide
// press — glow on nothing the player can see, guide
// clicking an invisible door (owner: press does not
// take me / guidance wrong). Hidden never rings,
// never guides; the shown twin wins; a hidden folded
// door still rings its route pill.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as T from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2495', Number(GAME_VERSION.replace('V3.', '')) >= 2495);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32495-invisible-target-law-test.ts'));

const cand = (extra: object) => ({
  label: 'افتح الغذاء والزراعة', w: 61, h: 66,
  x: 219, y: 777, vw: 390, vh: 844,
  insideTutorial: false, typed: true, ...extra,
}) as never;

// Hidden typed twin alone: no ring at all.
ok('hidden typed alone no ring',
  T.pickTypedGlowTarget([cand({ hidden: true })]) === null);
// Hidden first twin, shown second: shown wins.
const shown = cand({ x: 100 });
ok('shown twin beats hidden twin',
  T.pickTypedGlowTarget([cand({ hidden: true }), shown]) === shown);
// Text path obeys the same law.
ok('hidden text target no ring',
  T.pickGlowTarget([cand({ typed: false, hidden: true })],
    'الغذاء') === null);
// Landscape model: hidden rejected at 844x390 too.
ok('hidden rejected landscape',
  T.pickTypedGlowTarget([cand({ hidden: true,
    x: 700, y: 300, vw: 844, vh: 390 })]) === null);
// Visible target still rings (no over-rejection).
ok('visible typed still rings',
  T.pickTypedGlowTarget([cand({})]) !== null);

// Hidden folded door rings its route pill; hidden
// pill itself never rings.
const pill = { label: 'القائمة', w: 80, h: 44, x: 300, y: 100,
  vw: 390, vh: 844, insideTutorial: false, menuPill: true };
const foldedHidden = { label: 'السوق', w: 120, h: 44, x: 10, y: 200,
  vw: 390, vh: 844, insideTutorial: false,
  inSideMenu: true, hidden: true };
ok('hidden folded door rings pill',
  T.tutorialMenuDoorFallback([foldedHidden, pill] as never[],
    'السوق') === (pill as never));
ok('hidden pill never rings',
  T.tutorialMenuDoorFallback(
    [foldedHidden, { ...pill, hidden: true }] as never[],
    'السوق') === null);

// Overlay measures real computed visibility and the
// guide press refuses invisible elements.
const overlay = read('src/components/TutorialOverlay.tsx');
ok('overlay computed-visibility walk',
  overlay.includes('isShownEl') &&
  overlay.includes("cs.display === 'none'") &&
  overlay.includes("cs.visibility === 'hidden'") &&
  overlay.includes('parseFloat(cs.opacity) === 0') &&
  overlay.includes("getAttribute('aria-hidden') === 'true'"));
ok('guide usable requires shown',
  /const usable = \(el: HTMLElement\) => \{[^}]*isShownEl\(el\)/.test(overlay));
ok('locate candidate carries hidden',
  overlay.includes('hidden: match ? !isShownEl'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) && s.population >= 0);
console.log(`sim60 gold ${s.gold} pop ${s.population}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
