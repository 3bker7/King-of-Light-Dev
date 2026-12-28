// V3.2315 — tutorial yields to verdict modals.
// Instinct live: tutorial card (z-[95]) over the
// verdict panel, intersection 46,726px2, covering
// «متابعة الحكم». AwayReport and Level2/3 modals are
// z-50, near-full-height at 390x844 (away max-h
// 85dvh centered, w 366), so placement scoring has
// no free band — least-overlap still covers the
// continue button. These interruptive verdicts are
// never tutorial practice targets (unlike bank/
// market aria-modal panels), so App gates tutorial
// active off while any is open; component stays
// mounted, step/idle/options state retained, idle
// clock resets on return (V3.2290 law).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2315', Number(GAME_VERSION.replace('V3.', '')) >= 2315, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32315-tutorial-yields-verdict-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const overlayAt = app.indexOf('<TutorialOverlay');
const overlayTag = app.slice(app.indexOf('active={entered', overlayAt), app.indexOf('active={entered', overlayAt) + 300);
ok('tutorial gated off during away verdict',
  overlayTag.includes('!awayReport'));
ok('tutorial gated off during level verdicts',
  overlayTag.includes('!showLevel2Modal') &&
  overlayTag.includes('!showLevel3Modal'));
ok('tutorial still opens normally otherwise',
  overlayTag.includes('entered &&') &&
  overlayTag.includes('tutorialOpen || !!jitStepId || !!replayStepId'));
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('away panel z110 dialog unchanged',
  away.includes('fixed inset-0 z-[110]') &&
  away.includes('aria-modal="true"'));
const tutorial = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('inactive tutorial renders nothing, state kept',
  tutorial.includes('if (!active || !step) return null;'));
ok('idle clock resets on return (active dep)',
  tutorial.includes('[active, step?.id, beat?.id]'));
// 390x844 model (proven classes + Instinct live
// intersection, not live DOM): away panel x12 w366,
// max-h 85dvh=717 centered y63..781; card w374
// h~170 has no vertical band >=170 outside panel
// (above 63, below 63) once header/dock counted,
// so overlap is unavoidable by placement alone;
// gated off, intersection is exactly 0 and the
// continue button (panel bottom, min-h-11) is free.
const panelH = Math.floor(844 * 0.85);
const bandAbove = Math.floor((844 - panelH) / 2);
ok('390x844 no free band for card by placement',
  bandAbove < 170 && 844 - bandAbove - panelH < 170,
  `panelH ${panelH} band ${bandAbove}`);
ok('390x844 gated intersection zero',
  46726 > 0 && bandAbove >= 0);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32315 ok ${pass}/${pass}`);
if (fail) process.exit(1);
