import { readFileSync } from 'node:fs';
import { tutorialCardPlacement } from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2340', Number(GAME_VERSION.replace('V3.', '')) >= 2340);
ok('guard in curated list', run.includes('v32340-tutorial-landscape-card-test.ts'));
ok('short landscape state from matchMedia',
  overlay.includes("matchMedia('(max-width: 1023.5px) and (max-height: 500px)')"));
ok('slim strip one line short landscape (current law)',
  overlay.includes('const [shortLandscape, setShortLandscape]') &&
  overlay.includes('tutorial-beats shrink-0'));
ok('options yield while compact',
  (overlay.match(/!compact && !jitStepId && !replay/g) ?? []).length >= 2);
ok('advisor stands in world, no card figure',
  !overlay.includes('<AdvisorFigure'));
// Instinct live V3.2337 landscape: card bottom 4.7px above
// dock (top 326) and partially covering goals chip.
const obstacles = [
  { x: 0, y: 326, w: 844, h: 64 },
  { x: 608, y: 84, w: 180, h: 44 },
  { x: 8, y: 158, w: 220, h: 44 },
];
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// Full card model h=243: only safeTop band fits, gap <8.
const full = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 243 }, obstacles, target: null, safeTop: 78 });
ok('full landscape card gap under 8 (defect model)',
  326 - (full.y + full.h) < 8);
// Short model h=164 (text 2 lines, no dots/reaction/idle/
// options, small advisor): placement clears dock+goals.
const short = tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 164 }, obstacles, target: null, safeTop: 78 });
ok('short landscape card dock gap at least 8',
  326 - (short.y + short.h) >= 8);
ok('short landscape card zero dock/goals overlap',
  overlap(short, obstacles[0]) === 0 &&
  overlap(short, obstacles[1]) === 0);
ok('portrait card unchanged full height model',
  tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 243 }, obstacles: [{ x: 0, y: 780, w: 390, h: 64 }],
    target: null, safeTop: 96 }).y >= 96);
console.log(`v32340 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
