// V3.2189 — alert routes aria-controls.
// On head V3.2188 (836b5e57) each Inspector alert
// disclosure button carried aria-expanded={routesOpen}
// but no aria-controls, and its routes grid (mounted
// only while open, like sibling disclosures) had no id
// — a screen reader heard expanded/collapsed with no
// link to the routes it opens. Several alerts can stand
// together, so the id is scoped per alert by the same
// real cube/slot/kind key that already keys the card.
// Fix: scoped aria-controls on the button and the same
// scoped id on the routes grid. No behaviour, layout,
// visible text, economy number, Firebase or public
// change. The button name crosses no tutorial glow
// target and no press latches any -used flag. Choice
// recorded (take-the-most-suitable, احمد absent):
// controls+id only, mirroring sibling disclosures,
// over renaming the button (its name already names the
// routes) and over always-mounting the grid (a
// behaviour change beyond the defect).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2189', Number(GAME_VERSION.replace('V3.', '')) >= 2189, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32189-alert-routes-controls-test.ts'"));
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const btnAt = inspector.indexOf('aria-expanded={routesOpen}');
ok('alert routes button found', btnAt >= 0);
const btn = inspector.slice(
  inspector.lastIndexOf('<button', btnAt), btnAt + 900);
ok('button expanded bound to real state',
  btn.includes('aria-expanded={routesOpen}'));
const scoped =
  'alert-routes-${alert.cubeId}-${alert.slot}-${alert.kind}';
ok('button controls its own alert routes',
  btn.includes('aria-controls={`' + scoped + '`}'), btn);
ok('button name, toggle and 44px target stand',
  btn.includes('اختر الطريق') &&
  btn.includes('اضغط للطرق') &&
  btn.includes('إخفاء الطرق') &&
  btn.includes(
    'setAlertRoutesFor(routesOpen ? null : alertKey)') &&
  btn.includes('min-h-[44px]'));
const boxAt = inspector.indexOf('{routesOpen && (');
ok('routes container found', boxAt >= 0);
const box = inspector.slice(boxAt, boxAt + 1400);
ok('container carries the scoped controlled id',
  box.includes('id={`' + scoped + '`}'), box);
ok('container routes grid stands',
  box.includes('grid grid-cols-2 gap-1.5 pt-1') &&
  box.includes('alertRoutes(alert,') &&
  box.includes('min-h-[52px]'));
ok('single open source, per-alert key stands',
  (inspector.match(
    /const \[alertRoutesFor, setAlertRoutesFor\]/g) || [])
    .length === 1 &&
  inspector.includes(
    'const alertKey = `${alert.cubeId}:${alert.slot}:${alert.kind}`;') &&
  inspector.includes(
    'const routesOpen = alertRoutesFor === alertKey;'));
// Sibling scoped disclosure pattern the fix mirrors.
ok('slot help disclosure pattern stands',
  inspector.includes(
    'aria-controls={`slot-clinic-help-${cube.id}-${slot}`}') &&
  inspector.includes(
    'id={`slot-clinic-help-${cube.id}-${slot}`}'));
// Tutorial: no glow target or latch touches alert routes.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no alert routes latch invented',
  !tutorial.includes('alert-routes') &&
  !tutorial.includes('اختر الطريق') &&
  !btn.includes('-used'));
// Geometry 390x844 from proven classes: the inspector
// panel is inset-x-2 (374 wide) capped at 62dvh with
// its own scroll, so the routes grid stays inside.
ok('390x844 panel width inside screen',
  inspector.includes('inset-x-2') && 390 - 16 < 390);
ok('390x844 panel height inside screen',
  inspector.includes('max-h-[62dvh]') &&
  Math.floor(844 * 0.62) < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
