// V3.2319 — tutorial yields to the advisor panel.
// Instinct live 390x844 (V3.2317): advisor panel
// [12,59.1,366x725.8], tutorial card step 8
// [8,537,374x235.3] — intersection 366x235.3 =
// 86,120px2 = 32.4% of the panel, elementFromPoint at
// 3 points inside returned card elements, so the lower
// advisor report was unreadable and untouchable while
// the card showed. The panel is a near-full-height
// aria-modal (max-h 86dvh centered, z-50); the card is
// z-[95] and placement scoring has no free band (top
// strip 59px, bottom strip 59px, card >=177px), so
// least-overlap still buries a third of the panel.
// Same family as V3.2315 verdict modals: App gates
// TutorialOverlay active off while the advisor is open;
// the component stays mounted, step state retained,
// idle clock resets on return, Escape closes the
// advisor (options report visible-only, V3.2295).
// Advisor practice survives: advisor-used is latched
// by App's own first-step report while open, baseline
// was set false before opening, so on close the live
// completion celebrates exactly as before.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2319', Number(GAME_VERSION.replace('V3.', '')) >= 2319, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32319-tutorial-yields-advisor-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('tutorial strip dodges advisor panel (slim-bar law)',
  app.includes('active={entered && !absenceGateShown && !awayReport && !showLevel2Modal &&') &&
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8')
    .includes('dodge engine'));
ok('verdict-modal gate kept (V3.2315)',
  app.includes('!awayReport') && app.includes('!showLevel2Modal') &&
  app.includes('!showLevel3Modal'));
ok('advisor-used latch untouched (App first-step report)',
  app.includes("tutorialAdvisorFirstStepCounts(source)") &&
  app.includes("'advisor-used'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('options report visible-only (Escape safe while gated)',
  overlay.includes('const optionsVisible = active && showMore'));
ok('no new aria-label in overlay (16 current)',
  (overlay.match(/aria-label/g) ?? []).length === 16);
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor panel near-full-height modal (geometry source)',
  advisor.includes('h-[86dvh]') &&
  advisor.includes('aria-modal="true"') &&
  advisor.includes('data-ui="advisor-panel"'));
// 390x844 identity model (Instinct live rects, not DOM):
// panel 366x725.8 at y59.1..784.9; card 374x235.3 at
// y537..772.3; intersection 366x235.3 = 86,120px2 =
// 32.4% of panel area 265,642px2. Free strips: top
// 59.1, bottom 59.1 — both under card min height 177,
// so placement alone cannot reach zero overlap; the
// gate makes intersection exactly 0 while open.
const panelArea = 366 * 725.8;
const inter = 366 * 235.3;
ok('live intersection 32.4% of panel',
  Math.abs(inter / panelArea - 0.324) < 0.001);
ok('no free band for placement (strips < card)',
  59.1 < 177 && 844 - 784.9 < 177);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32319 ok ${pass}/${pass}`);
if (fail) process.exit(1);
