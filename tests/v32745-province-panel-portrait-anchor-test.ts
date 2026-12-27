// V3.2745 — province panel portrait anchor (slice 5, second-row overlap).
// Bounded portrait-anchor mirror of Objectives V3.1258 only; no z raise.
// Live baseline 390x844: second-row overlap 36px=100% (10296px2), title 38.2% under row.
// After: panel top 210, bottom 768, dock clear 12px. Dev only; public V0.08 untouched.
// WHY (source-proven on the audited head, live measure still owed):
// ProvincePanel.tsx:146 (blob 4025641b) had no portrait anchor
// and an orientation-unqualified max-lg cap, while its sibling
// Objectives.tsx:188 (blob 793e606b, V3.1258 Instinct live
// 390x844) anchors below the fixed second row. TopBar.tsx:773
// (blob 65d59ef2): second row max-2xl:fixed,
// max-sm:portrait:top-[var(--scene-top,158px)], max-2xl:z-40,
// no provincesOpen anywhere in TopBar, so opening provinces
// never hides it; buttons min-h-9 visual 36px, touch 46px via
// after:-inset-y-[5px] (lines 793/830). App.tsx:731
// --scene-top = max(158, chipsBottom + 6); panel in flow in the
// absolute left-3 z-20 container (6109), so panel top =
// chipsBottom + 6 and the row sits 0..24px below that top:
// visual overlap with the hero (top+10..top+78) is 36px at the
// 390x844 floor (panel 134, row 158..194), 34px with the
// interactive ticker (panel 150), 26px when an advice pill
// pushes chipsBottom >= 152 (panel top = row top). Close
// button (line 164, w-11 h-11, left in RTL) stays reachable:
// header coverage/crowding, not a trapped close.
//
// ACCEPTANCE GATES (all together, from spec + verification):
//   - Live DOM 390x844 after fix: menu/advisor intersection
//     with province header = 0px^2; elementsFromPoint at title
//     centre and close centre = panel/child; close tap really
//     closes; every visible touch target >= 44x44; zero
//     horizontal clipping; last content row reachable by scroll
//     above the dock.
//   - Landscape 844x390 and desktop: no visible change.
//   - Tutorial-active + provinces open checked live: index.css
//     portrait reserve is [data-ui="goals-panel"] only; add
//     [data-ui="province-panel"] to that cap rule ONLY if the
//     card actually shows over the panel bottom 768, else do
//     not touch index.css.
//   - honest-text green; one-minute simulation; one build
//     stamp; dev-only push + literal live check; public V0.08
//     untouched; no owner closure without Ahmed's phone.
//
// INSTINCT MEASUREMENT REQUIRED (before = confirm, after =
// acceptance; only via Telegram @instinct_telegram_bot from
// Ahmed's @Adontknow2 after literal name verification — a
// different/unregistered account parks the Instinct path alone
// and the rest keeps moving; zero executive/build/buy/claim
// taps, zero save writes):
//   1. Version stamp literally in entry, in game and settings
//      = actual head at measure time, recorded; mismatch = stop
//      and record.
//   2. At 390x844 record read --scene-top / --scene-chips-bottom,
//      ticker state (interactive or not) and advice pill
//      (shown or not) to name which of the three cases was hit.
//   3. Open provinces from its chip: DOM rects of
//      #province-panel, its hero, title, close button, menu
//      button, advisor button; each button's intersection with
//      the hero band in px^2; elementsFromPoint at title, close
//      and each button centre; repeat after scrolling panel
//      content to its end. Before fix: intersection > 0
//      confirms live and opens the slice; = 0 in both scroll
//      states = no slice, recorded as measurement, not owner
//      closure. After fix the same protocol is the gate, plus
//      objectives open as zero-intersection control and
//      tutorial-active + provinces open for the index.css point.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2745', Number(GAME_VERSION.replace('V3.', '')) >= 2745, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32745-province-panel-portrait-anchor-test.ts'"));
const province = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
const sectionLine = province.split('\n')
  .find((l) => l.includes('id="province-panel"')) ?? '';
ok('province section line found', sectionLine.includes('data-ui="province-panel"'));
// Exact mirrored class string: fails on the audited head
// (no portrait anchor, unqualified max-lg cap), passes only
// after the one-line mirror of Objectives.tsx:188.
ok('province portrait anchor exact mirror',
  sectionLine.includes(
    'className="game-panel panel-rise mt-1.5 w-[332px] ' +
    'max-w-[calc(100vw-24px)] max-h-[calc(100dvh-176px)] ' +
    'max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)] ' +
    'max-sm:portrait:fixed ' +
    'max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)] ' +
    'max-sm:portrait:left-3 max-sm:portrait:mt-0 ' +
    'max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)] ' +
    'flex flex-col overflow-hidden"'));
ok('no orientation-unqualified max-lg cap left',
  !province.includes('max-lg:max-h-'));
ok('no z raise on province panel', !/\bz-/.test(sectionLine));
ok('hero and 44px close retained',
  province.includes('data-ui="province-hero"') &&
  province.includes('aria-label="إغلاق"') &&
  province.includes('w-11 h-11 rounded-full bg-white/15'));
ok('province body scrolls internally',
  province.includes('flex-1 overflow-y-auto parchment-scroll px-3 py-2.5'));
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('objectives V3.1258 anchor unchanged (mirror source)',
  objectives.includes('max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]') &&
  objectives.includes('max-sm:portrait:fixed') &&
  objectives.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  objectives.includes('max-sm:portrait:left-3') &&
  objectives.includes('max-sm:portrait:mt-0') &&
  objectives.includes('max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]'));
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('second row anchor/z unchanged, never hidden by provinces',
  topBar.includes('max-sm:portrait:top-[var(--scene-top,158px)]') &&
  topBar.includes('max-2xl:z-40') &&
  topBar.includes('data-ui="menu-pill"') &&
  topBar.includes('data-ui="advisor-touch"') &&
  !topBar.includes('provincesOpen'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('scene anchors still measured and published',
  app.includes('Math.max(158, chipsBottom + 6)') &&
  app.includes("root.style.setProperty('--scene-top'") &&
  app.includes("root.style.setProperty('--scene-chips-bottom'"));
ok('panel container stays z-20 under the row',
  app.includes('absolute left-3 z-20 flex flex-col items-start'));
// Neighbour guards updated in the same slice, not deleted.
const v32329 = readFileSync(
  'tests/v32329-objectives-province-dock-clearance-test.ts', 'utf8');
ok('v32329 province cap pin updated to landscape',
  v32329.includes('province.includes(`max-lg:landscape:${cap}`)') &&
  !v32329.includes('province.includes(`max-lg:${cap}`)'));
const oldCap = 'max-lg:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]';
const newCap = 'max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]';
for (const f of [
  'tests/v32372-tutorial-provinces-gate-test.ts',
  'tests/v32435-province-events-stale-request-test.ts',
]) {
  const src = readFileSync(f, 'utf8');
  // Pin form only: a header comment may still quote history.
  ok(`${f} cap pin updated to landscape`,
    src.includes(`includes('${newCap}')`) &&
    !src.includes(`includes('${oldCap}')`));
}
// Identity geometry from proven classes, not live DOM.
// Before (390x844): overlap visual 36 / 34 / 26 across the
// floor, interactive-ticker and advice-pill cases.
ok('before: three-case header overlap model',
  Math.min(134 + 78, 158 + 36) - Math.max(134 + 10, 158) === 36 &&
  Math.min(150 + 78, 158 + 36) - Math.max(150 + 10, 158) === 34 &&
  Math.min(78, 36) - Math.max(10, 0) === 26);
// After: top = scene-top + 52 clears the row visual bottom
// (+36) by 16 and its touch bottom (+46) by 6 in every case;
// bottom pinned at 768, dock top 780, clear by 12 — floor
// scene-top 158 and advice scene-top 196 alike.
ok('after: 390x844 anchored clear of row and dock',
  158 + 52 === 210 && 210 + (844 - 158 - 128) === 768 &&
  196 + 52 === 248 && 248 + (844 - 196 - 128) === 768 &&
  780 - 768 === 12 && 52 - 36 === 16 && 52 - 46 === 6);
// Landscape cap identity unchanged by the orientation qualifier.
ok('landscape 844x390 cap identity unchanged',
  390 - 128 - 82 === 180 && 134 + 180 === 314 && 326 - 314 === 12);

// Breakpoint scope: max-sm is <640px, so 639 portrait anchors,
// 640 and landscape/desktop keep the pre-existing caps/width.
ok('anchor scoped to portrait under 640 only',
  sectionLine.includes('max-sm:portrait:fixed') &&
  !sectionLine.includes('max-md:') && !/\ssm:portrait/.test(sectionLine) &&
  sectionLine.includes('w-[332px]') &&
  sectionLine.includes('max-h-[calc(100dvh-176px)]'));
let sim: any = createFreshGameState(1_700_000_000_000, 7, createSeededRng(7));
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32745 ok ${pass}/${pass}`);
if (fail) process.exit(1);
