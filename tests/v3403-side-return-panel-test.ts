import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  lastPanelLabelAr,
  panelJustClosed,
  sideReturnVisible,
} from '../src/game/lastPanel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else {
    fail++;
    console.log('FAIL', name);
  }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp V3.403');

const closed = { objectivesOpen: false, provincesOpen: false, openBuildCategory: null } as const;

// Nothing open -> nothing remembered, button hidden (no fake target).
ok(panelJustClosed(closed, closed) === null, 'no close, no memory');
ok(!sideReturnVisible(null, closed), 'no previous panel: button hidden');

// Objectives closed -> remembered by name, button shows, reopening hides it.
const objClosed = panelJustClosed({ ...closed, objectivesOpen: true }, closed);
ok(objClosed?.kind === 'objectives', 'objectives close remembered');
ok(objClosed !== null && lastPanelLabelAr(objClosed) === 'الأهداف', 'named الأهداف');
ok(sideReturnVisible(objClosed, closed), 'button shows after close');
ok(
  !sideReturnVisible(objClosed, { ...closed, objectivesOpen: true }),
  'button hides while that panel is open again',
);

// Replaced by another panel still counts as closed (way back).
const replaced = panelJustClosed(
  { ...closed, objectivesOpen: true },
  { ...closed, openBuildCategory: 'trade' as const },
);
ok(replaced?.kind === 'objectives', 'replaced panel remembered for return');

// Build category close/switch remembered with its real category name.
const buildClosed = panelJustClosed(
  { ...closed, openBuildCategory: 'trade' as const },
  closed,
);
ok(
  buildClosed?.kind === 'build' &&
    lastPanelLabelAr(buildClosed) === 'الاستثمار والتجارة',
  'build category remembered by name',
);
const switched = panelJustClosed(
  { ...closed, openBuildCategory: 'food' as const },
  { ...closed, openBuildCategory: 'trade' as const },
);
ok(
  switched?.kind === 'build' && switched.category === 'food',
  'switching category remembers the one left',
);

// Provinces named as on its face.
const prov = panelJustClosed({ ...closed, provincesOpen: true }, closed);
ok(prov !== null && lastPanelLabelAr(prov) === 'الولايات والقرى', 'provinces named');

// Wiring: fixed side button, short Egyptian label, Escape untouched.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('↩ ارجع: {lastPanelLabelAr(lastPanel)}'), 'return pill named ارجع');
ok(app.includes('fixed left-3 bottom-') && !app.includes('fixed left-0 top-1/2'), 'floating pill, not side edge (owner 21:06)');
ok(app.includes('handleSideReturn'), 'button reopens the remembered panel');
// V3.1061: one unified tracker resolves every complete transition.
ok(app.includes('resolveReturnTarget(prev, next, escapeClose, current)'), 'close transitions tracked');

// One-minute simulation stays clean.
const T = Date.UTC(2026, 11, 16, 12);
let s: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK', now: T + i * 1000 } as any);
ok(Number.isFinite(s.gold), 'one-minute sim clean');

console.log(`v3403 side return panel: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
