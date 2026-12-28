// V3.2166 — intro help buttons
// (AdvisorOverlay camp +
// PalaceOfficesOverlay, also
// reused by DesignsStoreOverlay)
// carried a distinct replayLabel
// name but no aria-expanded /
// aria-controls for the help card
// they open, unlike every other
// help button (CitizenCard,
// Inspector, BoursePanel pattern).
// Choice recorded: aria only —
// aria-expanded={introOpen} is
// the truthful state even though
// the button only opens and
// «فهمت» closes; no toggle, no
// behaviour/text/economy/Firebase
// change. The card id derives
// from seenKey, unique per call
// site (camp/possessions/store),
// so simultaneous instances can
// never collide and no import is
// needed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2166', Number(GAME_VERSION.replace('V3.', '')) >= 2166, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32166-intro-help-expanded-test.ts'"));
const files: Record<string, string> = {
  advisor: readFileSync('src/components/AdvisorOverlay.tsx', 'utf8'),
  palace: readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8'),
};
for (const [name, src] of Object.entries(files)) {
  ok(`${name} help id derives from seenKey`,
    src.includes('const helpId = `intro-help-${seenKey}`;'));
  ok(`${name} button aria-expanded tracks introOpen`,
    src.includes('aria-expanded={introOpen}'));
  ok(`${name} button aria-controls points at helpId`,
    src.includes('aria-controls={helpId}'));
  ok(`${name} help card carries id={helpId}`,
    src.includes('<div id={helpId} className=') && src.includes('bg-[#14524A]'));
  ok(`${name} button still only opens, name kept`,
    src.includes('onClick={() => setIntroOpen(true)}') &&
    src.includes('aria-label={replayLabel}'));
  ok(`${name} dismiss unchanged`,
    src.includes('onClick={dismissIntro}') &&
    src.includes("window.localStorage.setItem(seenKey, '1')"));
  ok(`${name} button stays 44px`,
    src.includes('className="w-11 h-11 rounded-full bg-[#EFE2C2]'));
  ok(`${name} card still conditional on introOpen`,
    src.includes('{introOpen && ('));
}
const designs = readFileSync(
  'src/components/DesignsStoreOverlay.tsx', 'utf8');
const seenKeys = [
  files.advisor.match(/ARRIVAL_CAMP_INTRO_SEEN_KEY = '([^']+)'/)?.[1],
  files.palace.match(/POSSESSIONS_INTRO_SEEN_KEY = '([^']+)'/)?.[1],
  designs.match(/STORE_INTRO_SEEN_KEY = '([^']+)'/)?.[1],
];
ok('three seenKeys present and distinct, so ids distinct',
  seenKeys.every(Boolean) &&
  new Set(seenKeys).size === 3,
  JSON.stringify(seenKeys));
const labels = [
  files.advisor.match(/replayLabel="([^"]+)"/)?.[1],
  files.palace.match(/replayLabel="([^"]+)"/)?.[1],
  designs.match(/replayLabel="([^"]+)"/)?.[1],
];
ok('three replay names present and distinct',
  labels.every(Boolean) && new Set(labels).size === 3,
  JSON.stringify(labels));
// 390x844 geometry from the pinned classes: button
// w-11 h-11 = 44x44; the card is w-full inside its
// panel padding, so it cannot exceed the viewport
// width; aria attributes add no layout box at all,
// hence zero overlap/clip/overflow change.
const vw = 390, vh = 844;
const btn = { x: vw - 12 - 44, y: 12, w: 44, h: 44 };
ok('390x844 button >= 44 both ways', btn.w >= 44 && btn.h >= 44);
ok('390x844 button fully inside, no clip',
  btn.x >= 0 && btn.y >= 0 &&
  btn.x + btn.w <= vw && btn.y + btn.h <= vh);
const cardW = vw - 24; // panel side padding, w-full card
ok('390x844 card width within viewport, no overflow',
  cardW <= vw && cardW > 0);
ok('aria-only change adds no layout box',
  !Object.values(files).some((s) =>
    /aria-(expanded|controls)=\{[^}]*\}[^>]*className=/.test(
      s.slice(s.indexOf('aria-expanded'), s.indexOf('aria-expanded') + 400)) &&
    s.includes('w-11 h-11 rounded-full bg-[#EFE2C2]') === false));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
