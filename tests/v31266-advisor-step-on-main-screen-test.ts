// V3.1266 — advisor first step visible on the main screen (احمد
// 16:16; Instinct live V3.1262 390x844: advisor button 118x44 opens
// the panel, badge 6->5, but NO advice text on the main screen —
// DOM check twice = zero elements; crowding 7 blocks 13.68%).
// Root in code: the advice pill renders only for a first-month
// kingdom or when advisorHelp is enabled, so an older kingdom sees
// no step until it opens the panel. Fix: the SAME deriveFirstStep
// the panel shows first, shortened, merged into the existing
// advisor button (no new block); hidden while the pill itself or a
// long panel is open; tap still opens the panel (quick build is
// its first card). Display only — priority logic untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as adv from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const fn = (adv as any).mainScreenAdvisorStepAr as
  ((state: never, level: number, opts: { pillVisible: boolean; longPanelOpen: boolean }) => string | null) | undefined;
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

ok('helper exists', typeof fn === 'function');
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1266, GAME_VERSION);
ok('TopBar advisor button renders the step', /advisorStepAr/.test(topBar));
ok('App passes the step to TopBar', /advisorStepAr=/.test(app));
ok('no new advice block added', (app.match(/advice-pill/g) ?? []).length === 1);
ok('button touch target stays >=44px', /data-ui="advisor-touch"[\s\S]{0,600}min-h-11/.test(topBar));

const s: any = createFreshGameState(7);
// Older kingdom (Instinct day 243): pill gate closed, step must show.
s.totalMonths = 8;
const panelStep = adv.deriveFirstStep(s, 2);
if (fn) {
  const shown = fn(s, 2, { pillVisible: false, longPanelOpen: false });
  ok('older kingdom sees a step on main screen', typeof shown === 'string' && shown.length > 0, String(shown));
  ok('same priority as panel first card',
    shown === panelStep.titleAr.replace(/^ابدأ من هنا:\s*/, ''), `${shown} vs ${panelStep.titleAr}`);
  ok('under 12 words', (shown ?? '').split(/\s+/).filter(Boolean).length < 12, shown ?? '');
  ok('hidden while advice pill visible', fn(s, 2, { pillVisible: true, longPanelOpen: false }) === null);
  ok('hidden while long panel open', fn(s, 2, { pillVisible: false, longPanelOpen: true }) === null);
  // Priority change updates the text (derived, never stored):
  const s2: any = createFreshGameState(7);
  s2.totalMonths = 8;
  s2.gold = 0;
  s2.citizens = [];
  s2.population = 0;
  const step2 = adv.deriveFirstStep(s2, 2);
  ok('updates when priority changes',
    fn(s2, 2, { pillVisible: false, longPanelOpen: false }) ===
      step2.titleAr.replace(/^ابدأ من هنا:\s*/, ''),
    `${step2.id} ${step2.titleAr}`);
}

// 60-tick simulation: deriving the step never moves state.
let sim: any = createFreshGameState(7);
sim.totalMonths = 8;
const t0 = Date.now();
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
  if (fn) fn(sim, 2, { pillVisible: false, longPanelOpen: false });
}
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
ok('60 ticks: gold finite', Number.isFinite(sim.gold), `${sim.gold}`);
if (fn) {
  const after = fn(sim, 2, { pillVisible: false, longPanelOpen: false });
  ok('step still derived after 60 ticks',
    after === adv.deriveFirstStep(sim, 2).titleAr.replace(/^ابدأ من هنا:\s*/, ''), String(after));
}
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31266 ok ${pass}/${pass}`);
if (fail) process.exit(1);
