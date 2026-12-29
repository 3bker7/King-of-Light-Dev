// V3.2147 — Mizan help «؟»:
// The «ما هذا؟» button in
// BoursePanel toggles
// mizanHelpOpen, revealing a
// real container div with
// the Scale card, with no
// aria-expanded and no
// aria-controls/id — a
// screen reader heard the
// name but never whether the
// help is open.
// mizanHelpOpen is the
// single source that renders
// the container, so
// aria-expanded=
// {mizanHelpOpen} cannot
// lie. Choice recorded:
// expanded + id on the real
// container + controls,
// mirroring shares help
// V3.2141 and provinces/
// goals/search/category
// doors V3.2139-36.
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
    "'tests/v32142-mizan-help-expanded-test.ts'"));
const bp = readFileSync(
  'src/components/BoursePanel.tsx', 'utf8');
const at = bp.indexOf('aria-label="ما حال الأسعار والأجور؟"');
const door = at >= 0
  ? bp.slice(Math.max(0, at - 80), at + 420) : '';
ok('help button found once in panel',
  at >= 0 &&
  bp.indexOf('aria-label="ما حال الأسعار والأجور؟"', at + 1) === -1 &&
  door.includes('setMizanHelpOpen((v) => !v)'),
  door);
ok('aria-expanded bound to real open state',
  door.includes('aria-expanded={mizanHelpOpen}'), door);
ok('aria-controls names the help container',
  door.includes("aria-controls={compact ? 'mizan-help-compact' : 'mizan-help'}"), door);
ok('container carries the id once',
  (bp.match(/mizan-help-compact/g) || []).length === 2 &&
  bp.indexOf("id={compact ? 'mizan-help-compact'") >
    bp.indexOf('{mizanHelpOpen && mizanCard && ('));
ok('no aria-pressed on help button',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('w-11 h-11'), door);
// One honest state:
// mizanHelpOpen declared
// once, sole setter the
// button, gates container.
ok('mizanHelpOpen single source gates container',
  bp.includes('const [mizanHelpOpen, setMizanHelpOpen] = useState(false)') &&
  (bp.match(/setMizanHelpOpen/g) || []).length === 2 &&
  bp.includes('{mizanHelpOpen && mizanCard && ('));
// Tutorial caution: the name
// is no glow target, and no
// generic press finishes
// bourse-used or any -used
// flag from this button.
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('help name is no glow target',
  !tutSrc.includes('ما هذا'));
ok('no generic press finishes a used flag',
  tut.tutorialUsePressCounts('bourse-used', 'ما حال الأسعار والأجور؟') === false &&
  tut.tutorialUsePressCounts('build-used', 'ما حال الأسعار والأجور؟') === false);
// Card placement 390x844 zero
// overlap: card vs help ring.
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
