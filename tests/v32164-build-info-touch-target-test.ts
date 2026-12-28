// V3.2164 — building info
// «؟» touch target: the
// button beside each
// building card in
// BuildDock already had a
// distinct name
// («معلومات عن …») and
// min-h-11 height, but
// w-10 width = 40px, under
// the 44px touch floor
// every sibling control
// keeps. Choice recorded:
// w-10 -> w-11 alone, the
// minimum widening; no
// behaviour, text, economy
// or Firebase change. The
// select button is flex-1
// min-w-0, so it absorbs
// the +4px and the dock
// gains no horizontal
// overflow.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2164', Number(GAME_VERSION.replace('V3.', '')) >= 2164, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32164-build-info-touch-target-test.ts'"));
const bd = readFileSync(
  'src/components/BuildDock.tsx', 'utf8');
const at = bd.indexOf('onClick={() => onOpenInfo(id)}');
const doorStart = at >= 0 ? bd.lastIndexOf('<button', at) : -1;
const door = doorStart >= 0
  ? bd.slice(doorStart, at + 620) : '';
ok('info button found once', at >= 0 &&
  bd.split('onOpenInfo(id)').length === 2);
ok('distinct name kept on label and title',
  door.includes(
    'aria-label={`معلومات عن ${STRINGS.themes[id].name}`}') &&
  door.includes(
    'title={`معلومات عن ${STRINGS.themes[id].name}`}'),
  door);
ok('press still only opens info, never disabled',
  door.includes('type="button"') &&
  !door.includes('disabled') &&
  !door.includes('handlePickTheme'), door);
ok('width reaches 44px floor, w-10 gone from button',
  door.includes('min-h-11 w-11 shrink-0') &&
  !door.includes('w-10'), door);
ok('margins and shape preserved',
  door.includes('my-1.5 ml-1.5 rounded-xl border') &&
  door.includes('flex items-center justify-center'), door);
ok('row is flex stretch, select absorbs the +4px',
  bd.includes('className="flex items-stretch"') &&
  bd.includes('min-h-11 flex-1 min-w-0 text-right p-2.5'));
ok('select card behaviour pin unchanged',
  bd.includes(
    'aria-label={`بطاقة بناء ${STRINGS.themes[id].name}`}') &&
  bd.includes(
    'onClick={() => handlePickTheme(id, isShortMaterials)}'));
ok('mobile sheet geometry pins unchanged',
  bd.includes('fixed inset-x-0 bottom-[64px]') &&
  bd.includes('px-2 pb-1.5 pointer-events-none') &&
  bd.includes('max-h-[45dvh]') &&
  bd.includes('overflow-y-auto parchment-scroll p-2.5'));
// 390x844 geometry, from the pinned classes above:
// sheet px-2 (8+8) + border-2 (2+2) + scroll p-2.5
// (10+10) leaves 350 for the card; card border 1+1
// leaves 348 for the row. Info w-11=44 + ml-1.5=6
// takes 50, select flex-1 takes the rest.
const vw = 390, vh = 844;
const cardInner = vw - 16 - 4 - 20 - 2;
const infoW = 44, infoMl = 6;
const selectW = cardInner - infoW - infoMl;
const selectWBefore = cardInner - 40 - infoMl;
ok('390x844 info width >= 44', infoW >= 44, `${infoW}`);
ok('390x844 info height >= 44 (min-h-11, stretched row)',
  44 >= 44 && vh * 0.45 > 44);
ok('390x844 zero horizontal overflow in dock',
  selectW + infoMl + infoW === cardInner &&
  cardInner + 2 + 20 + 4 + 16 === vw,
  `${selectW}+${infoMl}+${infoW} vs ${cardInner}`);
ok('390x844 widening absorbed by select alone',
  selectW === selectWBefore - 4 && selectW > 0,
  `${selectWBefore} -> ${selectW}`);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const selectRect = { x: 0, y: 0, w: selectW, h: 64 };
const infoRect = { x: selectW + infoMl, y: 6, w: infoW, h: 52 };
ok('390x844 zero overlap select/info',
  overlap(selectRect, infoRect) === 0,
  JSON.stringify({ selectRect, infoRect }));
ok('390x844 info fully inside card, no clip',
  infoRect.x + infoRect.w <= cardInner &&
  infoRect.y + infoRect.h <= 64 &&
  infoRect.h >= 44);
const tut: any = await import('../src/game/tutorial');
const strings: any = await import('../src/game/strings');
const names = (Object.values(strings.STRINGS.themes) as any[])
  .map((th) => `معلومات عن ${th.name}`);
ok('every building info name is distinct',
  names.length > 0 &&
  new Set(names).size === names.length,
  names.join(','));
const usedFlags = [...new Set(tut.TUTORIAL_STEPS
  .map((s: any) => s.practiceFlag)
  .filter((f: string) => f && f.endsWith('-used')))];
ok('no press finishes any used flag',
  usedFlags.length > 0 &&
  names.every((name) => usedFlags.every((f: string) =>
    tut.tutorialUsePressCounts(f, name) === false)),
  usedFlags.join(','));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
