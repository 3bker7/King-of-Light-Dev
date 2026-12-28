// V3.2161 — Slot chain help:
// the SlotCard «؟» beside
// the chain panel title
// toggled chainHelpOpen and
// revealed its dynamic
// intro card with the
// generic «ما هذا؟» name
// and no disclosure state —
// a screen reader heard an
// unnamed question and
// never knew whether the
// help was open, nor which
// chain it explained.
// Choice recorded: derived
// distinct name from the
// card title + expanded +
// scoped id + controls,
// mirror of shares/mizan/
// requests/books/upkeep/
// citizen/slot help
// V3.2141-V3.2160; the id
// is scoped by cube+slot
// because two SlotCards
// can mount together
// (slot 0+1), so a fixed
// id could duplicate.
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
    "'tests/v32161-slot-chain-help-expanded-test.ts'"));
const insp = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const at = insp.indexOf('setChainHelpOpen((v) => !v)');
const door = at >= 0
  ? insp.slice(Math.max(0, at - 420), at + 420) : '';
ok('help button found with derived distinct name',
  at >= 0 &&
  door.includes(
    'aria-label={`ما ${introCard.titleAr}؟`}') &&
  door.includes('aria-expanded={chainHelpOpen}'),
  door);
ok('controls names the scoped help container',
  door.includes(
    'aria-controls={`slot-chain-help-${cube.id}-${slot}`}'),
  door);
ok('container carries the scoped id once',
  insp.split(
    'id={`slot-chain-help-${cube.id}-${slot}`}').length === 2 &&
  insp.split('slot-chain-help-').length === 3);
ok('state is single source, setter only on button',
  insp.split('setChainHelpOpen').length === 3 &&
  insp.includes(
    'const [chainHelpOpen, setChainHelpOpen]') &&
  insp.includes('{chainHelpOpen && introCard &&'));
const chains = readFileSync('src/game/chains.ts', 'utf8');
const cardIds = ['mill', 'bread_chain', 'clothing_chain',
  'flax', 'shoe_chain', 'tool_craft', 'cafe_drinks',
  'restaurant_meals', 'pasture_meat'];
ok('every chain card really exists when open',
  cardIds.every((id) => chains.includes(`id: '${id}',`)) &&
  cardIds.every((id) => insp.includes(`: '${id}'`)));
ok('two slots can mount, scoped id cannot duplicate',
  insp.includes('orderedSlotThemes(selectedCube, searchFocusTheme).map') && insp.includes('key={slot}') && insp.includes('slot={slot}'));
ok('no aria-pressed on help button',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('w-11 h-11'), door);
const tut: any = await import('../src/game/tutorial');
const strings: any = await import('../src/game/strings');
const names = ['الطاحونة', 'سلسلة الخبز', 'سلسلة الملابس',
  'مزرعة الكتان', 'سلسلة الأحذية', 'حرفة العدد والأدوات',
  'مشروبات المقهى', 'وجبات المطعم', 'لحم الغنم ولحم البقر']
  .map((t) => `ما ${t}؟`);
ok('every derived title really is a card title',
  names.every((n) =>
    chains.includes(`titleAr: '${n.slice(3, -1)}',`)));
const targets = new Set<string>();
for (const s of tut.TUTORIAL_STEPS) {
  for (const t of [s.targetAr, s.useTargetAr, s.doorTargetAr])
    if (t) targets.add(t);
}
for (const c of Object.values(strings.STRINGS.categories) as string[])
  targets.add(c);
for (const th of Object.values(strings.STRINGS.themes) as any[])
  targets.add(`بطاقة بناء ${th.name}`);
ok('help names are no glow target either direction',
  names.every((name) => [...targets].every((t) =>
    !name.includes(t) && !t.includes(name))),
  names.filter((name) => [...targets].some((t) =>
    name.includes(t) || t.includes(name))).join(','));
const usedFlags = [...new Set(tut.TUTORIAL_STEPS
  .map((s: any) => s.practiceFlag)
  .filter((f: string) => f && f.endsWith('-used')))];
ok('no press finishes any used flag',
  usedFlags.length > 0 &&
  names.every((name) => usedFlags.every((f: string) =>
    tut.tutorialUsePressCounts(f, name) === false)),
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
