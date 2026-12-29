// V3.2163 — Bourse mizan
// help distinct name: the
// «؟» beside «ميزان
// المملكة» in BoursePanel
// already had expanded +
// controls + id (V3.2142/
// V3.2143) but kept the
// generic «ما هذا؟» name,
// one of the last two in
// src — a screen reader
// heard an unnamed question
// and could not tell which
// help it opened.
// Choice recorded: distinct
// name «ما حال الأسعار والأجور؟»
// naming the adjacent
// heading and card title,
// mirror of shares/mizan/
// requests/books/upkeep/
// citizen/slot help
// V3.2141-V3.2161; expanded
// and controls unchanged.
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
    "'tests/v32162-bourse-mizan-help-name-test.ts'"));
const bp = readFileSync(
  'src/components/BoursePanel.tsx', 'utf8');
const at = bp.indexOf('setMizanHelpOpen((v) => !v)');
const door = at >= 0
  ? bp.slice(Math.max(0, at - 420), at + 420) : '';
ok('help button found with distinct name',
  at >= 0 &&
  door.includes('aria-label="ما حال الأسعار والأجور؟"') &&
  !bp.includes('aria-label="ما هذا؟"'),
  door);
ok('expanded still bound to real open state',
  door.includes('aria-expanded={mizanHelpOpen}'), door);
ok('controls still names the help container',
  door.includes(
    "aria-controls={compact ? 'mizan-help-compact' : 'mizan-help'}"),
  door);
ok('container carries distinguished id once',
  bp.split(
    "id={compact ? 'mizan-help-compact' : 'mizan-help'}").length === 2 &&
  bp.includes('{mizanHelpOpen && mizanCard && ('));
ok('state is single source, setter only on button',
  bp.split('setMizanHelpOpen').length === 3 &&
  bp.includes(
    'const [mizanHelpOpen, setMizanHelpOpen] = useState(false)'));
const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('mizan card really exists with that title',
  chains.includes("id: 'mizan',") &&
  chains.includes("titleAr: 'حال الأسعار والأجور',") &&
  bp.includes("CHAIN_INTRO_CARDS.find((c) => c.id === 'mizan')"));
ok('panel mounts twice, compact distinguishes ids',
  readFileSync('src/components/Inspector.tsx', 'utf8')
    .includes('<BoursePanel') &&
  readFileSync('src/components/Modals.tsx', 'utf8')
    .includes('<BoursePanel'));
ok('no aria-pressed on help button',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('w-11 h-11'), door);
const tut: any = await import('../src/game/tutorial');
const strings: any = await import('../src/game/strings');
const name = 'ما حال الأسعار والأجور؟';
const targets = new Set<string>();
for (const s of tut.TUTORIAL_STEPS) {
  for (const t of [s.targetAr, s.useTargetAr, s.doorTargetAr])
    if (t) targets.add(t);
}
for (const c of Object.values(strings.STRINGS.categories) as string[])
  targets.add(c);
for (const th of Object.values(strings.STRINGS.themes) as any[])
  targets.add(`بطاقة بناء ${th.name}`);
ok('help name is no glow target either direction',
  [...targets].every((t) =>
    !name.includes(t) && !t.includes(name)),
  [...targets].filter((t) =>
    name.includes(t) || t.includes(name)).join(','));
const usedFlags = [...new Set(tut.TUTORIAL_STEPS
  .map((s: any) => s.practiceFlag)
  .filter((f: string) => f && f.endsWith('-used')))];
ok('no press finishes any used flag',
  usedFlags.length > 0 &&
  usedFlags.every((f: string) =>
    tut.tutorialUsePressCounts(f, name) === false),
  usedFlags.join(','));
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
