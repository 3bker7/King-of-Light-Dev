import { readFileSync } from 'node:fs';
import { tutorialCardPlacement, tutorialSafeTop } from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2342', Number(GAME_VERSION.replace('V3.', '')) >= 2342);
ok('guard in curated list', run.includes('v32342-advice-pill-obstacle-test.ts'));
ok('advice pill tagged for obstacle registry',
  app.includes('data-ui="advice-pill"'));
ok('overlay counts advice pill as obstacle',
  overlay.includes('[data-ui="advice-pill"]'));
ok('advice pill joins safe-top stack',
  overlay.includes("rectOf('advice-pill')"));
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const pill = { x: 8, y: 84, w: 374, h: 56 };
const dock = { x: 0, y: 780, w: 390, h: 64 };
// Before: pill uncounted, card rests at safeTop over it.
const before = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 243 }, obstacles: [dock, { x: 8, y: 300, w: 374, h: 240 }], target: { x: 8, y: 560, w: 374, h: 140 }, safeTop: 96 });
ok('uncounted pill is covered (defect model)',
  overlap(before, pill) > 0);
const safeTop = tutorialSafeTop(
  { x: 0, y: 0, w: 390, h: 64 }, { x: 0, y: 64, w: 390, h: 24 }, pill);
ok('safe top sits below advice pill', safeTop === 148);
const after = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 243 }, obstacles: [dock, pill], target: null, safeTop });
ok('counted pill zero overlap, dock clear',
  overlap(after, pill) === 0 && overlap(after, dock) === 0);
const land = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 164 },
  obstacles: [{ x: 0, y: 326, w: 844, h: 64 },
    { x: 8, y: 84, w: 828, h: 52 }],
  target: null, safeTop: 78 });
ok('landscape short card clears pill and dock',
  overlap(land, { x: 8, y: 84, w: 828, h: 52 }) === 0 &&
  326 - (land.y + land.h) >= 0);
console.log(`v32342 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
