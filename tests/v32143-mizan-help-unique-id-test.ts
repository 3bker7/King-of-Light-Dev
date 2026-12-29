// V3.2147 — Mizan help id:
// BoursePanel mounts twice
// (bourse modal + Inspector
// compact tab), both can
// show the local Scale, so
// the fixed id="mizan-help"
// from V3.2142 duplicates
// when both helps open —
// aria-controls then names
// an ambiguous container.
// Choice recorded: id and
// controls distinguished by
// the existing compact prop
// (modal mizan-help,
// compact mizan-help-
// compact), name and press
// path untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32143-mizan-help-unique-id-test.ts'"));
const bp = readFileSync(
  'src/components/BoursePanel.tsx', 'utf8');
const at = bp.indexOf('aria-label="ما حال الأسعار والأجور؟"');
const door = at >= 0
  ? bp.slice(Math.max(0, at - 80), at + 460) : '';
ok('help button found once in panel',
  at >= 0 &&
  bp.indexOf('aria-label="ما حال الأسعار والأجور؟"', at + 1) === -1 &&
  door.includes('aria-expanded={mizanHelpOpen}'),
  door);
ok('controls distinguished by compact',
  door.includes(
    "aria-controls={compact ? 'mizan-help-compact' : 'mizan-help'}"),
  door);
ok('container id distinguished by compact',
  bp.includes(
    "id={compact ? 'mizan-help-compact' : 'mizan-help'}") &&
  !bp.includes('id="mizan-help"') &&
  !bp.includes('aria-controls="mizan-help"'));
ok('compact prop is real and defaulted',
  bp.includes('compact?: boolean') &&
  bp.includes('compact = false,'));
const modals = readFileSync(
  'src/components/Modals.tsx', 'utf8');
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
ok('two mounts, one compact one not',
  modals.includes('<BoursePanel') &&
  !modals.slice(modals.indexOf('<BoursePanel'),
    modals.indexOf('<BoursePanel') + 400).includes('compact') &&
  inspector.slice(inspector.indexOf('<BoursePanel'),
    inspector.indexOf('<BoursePanel') + 200)
    .includes('compact'));
ok('no aria-pressed on help button',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('w-11 h-11'), door);
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('help name is no glow target',
  !tutSrc.includes('ما هذا'));
ok('no generic press finishes a used flag',
  tut.tutorialUsePressCounts('bourse-used', 'ما حال الأسعار والأجور؟') === false);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 334, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card help ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
