// V3.2784 — return pill yields to the visit bar (dev only).
// Overlay inventory at احمد's phone size found the fixed
// «ارجع» pill (left-3, bottom 150px, min-h-11, z-[130])
// still eligible while visiting another kingdom. The visit
// bar is centred, pointer-events-auto, bottom-24 on portrait
// and sm:bottom-20 on landscape, max-h-[48vh]. Even its
// shortest real form (title + «عودة لمملكتي») reaches into
// the pill band in both orientations, so the pill covered
// visit text and stole touch. General law: an open visit is
// an open surface; the pill yields and returns after it.
import { readFileSync } from 'node:fs';
import { sideReturnVisible } from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

const closed = {
  objectivesOpen: false,
  provincesOpen: false,
  openBuildCategory: null,
} as const;
const panel = { kind: 'bank' } as const;
const visible = (extra: Record<string, unknown>) =>
  sideReturnVisible(panel, { ...closed, ...extra } as never);

ok('version at least V3.2784',
  Number(GAME_VERSION.replace('V3.', '')) >= 2784, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32784-return-pill-visit-yield-test.ts'"));

// The defect: destination exists, visit opens, pill must yield.
ok('pill visible on clear scene', visible({}));
ok('pill yields while visit open', !visible({ visitOpen: true }));
ok('pill returns after visit closes',
  visible({ visitOpen: false }));
ok('no destination means no pill even after visit',
  !sideReturnVisible(null, { ...closed, visitOpen: false } as never));

// Neighbouring yields stay intact.
for (const [name, extra] of [
  ['citizen card', { citizenOpen: true }],
  ['selection card', { selectionOpen: true }],
  ['build sheet', { openBuildCategory: 'food' }],
  ['objectives', { objectivesOpen: true }],
  ['provinces', { provincesOpen: true }],
  ['modal', { modalOpen: true }],
  ['notice', { noticeOpen: true }],
  ['top bar layer', { topBarOpen: true }],
  ['admin', { adminOpen: true }],
  ['armed tool', { armedOpen: true }],
  ['full panel', { bankOpen: true }],
] as const) {
  ok(`pill still yields to ${name}`, !visible(extra));
}

// Geometry at 390x844 and 844x390. Pill: bottom 150, height
// at least 44. Visit bar shortest form: title line 20 +
// gap 4 + button 44 + vertical padding 16 = 84, anchored
// bottom 96 portrait / bottom 80 landscape (sm breakpoint).
for (const [name, height, visitBottom] of [
  ['portrait 390x844', 844, 96],
  ['landscape 844x390', 390, 80],
] as const) {
  const pillTop = height - 150 - 44;
  const pillBottom = height - 150;
  const visitTop = height - visitBottom - 84;
  const visitBottomEdge = height - visitBottom;
  const overlap = Math.max(0,
    Math.min(pillBottom, visitBottomEdge) -
    Math.max(pillTop, visitTop));
  ok(`${name} shortest visit bar reaches pill band`,
    overlap > 0, `overlap=${overlap}`);
  ok(`${name} hidden pill steals zero visit touch`,
    !visible({ visitOpen: true }) && overlap > 0);
}

// Wiring: App must feed the real visit state into the law.
const app = readFileSync('src/App.tsx', 'utf8');
const law = readFileSync('src/game/lastPanel.ts', 'utf8');
ok('PanelOpenState carries visitOpen', /visitOpen\?: boolean/.test(law));
ok('sideReturnVisible yields on visitOpen',
  /if \(open\.visitOpen\) return false;/.test(law));
ok('App passes real visitingKingdom state',
  app.includes('visitOpen: Boolean(visitingKingdom)'));
ok('visit bar and return pill keep touch size',
  app.includes('data-ui="visit-bar"') &&
  app.includes('min-h-11 px-2.5 py-1 rounded-lg bg-white/15') &&
  app.includes('z-[130] min-h-11 rounded-full'));

// 60 ticks bounded; one-minute simulation runs separately.
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
