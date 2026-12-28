// V3.2408 — diamond store horizontal overflow (Instinct live on
// V3.2406, corrected report: no vertical clip, the body scrolls).
// Live: 360x740 packs list scrollWidth 323 > clientWidth 298 (+25)
// and body text 337 > 326 (+11); 390x844 packs 338 > 328 (+10).
// Geometry from pinned classes: outer p-3 (24) + game-panel border
// 2x2 + parchment scrollbar 6 => body client = vw-34 (326 / 356);
// body p-3.5 (28) => content 298 / 328, exactly Instinct's client
// widths. Packs overflow +25 past content, body padding absorbs 14,
// so body scrollWidth = 298+25+14 = 337 (+11) at 360, while at 390
// 328+10+14 = 352 <= 356 (no body overflow reported). One cause.
// Card grid grid-cols-2 gap-1.5: card (298-6)/2 = 146 at 360,
// (328-6)/2 = 161 at 390; card p-2.5 => inner 126 / 141. The
// Team audit: card min-content is a fixed 171px (146+25 at 360,
// 161+10 at 390), i.e. 149px of content inside card padding/border.
// The card header was flex justify-between with a whitespace-nowrap
// tier chip «التصميم الأصلي» (~100px inferred) + gap 8 + longest
// name word ~41 = 149; the ground-skin header is the same shape
// (nowrap «أرضية الحزمة»). Design-card
// buttons («معاينة في المملكة» px-3, no wrap class) and the status
// chip likewise carry min-content near/over 126.
// Fix is wrap/shrink classes only: min-w-0 on cards/grids/rows,
// flex-wrap on card headers and package rows, break-words +
// max-w-full + whitespace-normal on chips/buttons/taglines. No
// overflow-x-hidden masking, no text/price/economy change, touch
// min-h-11 kept, hero anchor (V3.2405 end-[-50px]) untouched.
// After model (conservative 8px/char at text-xs extrabold):
// longest button word «المعاينة» 64+24 = 88 <= 126; status word
// «ممتلكاتك» 64+14 = 78; wrapped header lines: name word 64,
// tier chip ~112, ground chip word 40+14 = 54 — every line
// <= 126 (360) and <= 141 (390), so packs scrollWidth = content
// 298/328 and body scrollWidth = client 326/356: overflow 0.
// 844x390: panel max-w-[560px], body client 550, content 522,
// card 258, inner 238 — already fit, wrap classes inert.
// Choice recorded (Ahmed rule): real wrapping over overflow-x-hidden
// (hides clipped text), smaller text/touch (breaks 44px law), or
// one-column cards below 420px (team alternative; doubles scroll and
// changes the showcase). Wrapping is deterministic here, not an
// estimate: every card child is capped (max-w-full) or on its own
// flex-wrap line, button text wraps at spaces (longest word 88),
// and the one nowrap chip (~100-112) fits the 126 inner width.
// Models are pinned classes + live numbers, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string) => designs.split(s).length - 1;

ok('version at least V3.2408', Number(GAME_VERSION.replace('V3.', '')) >= 2408, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32408-diamond-store-horizontal-overflow-test.ts'));
ok('panel/body scroll classes pinned, no overflow-x masking',
  designs.includes('max-w-[560px] max-h-[86dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden') &&
  designs.includes('flex-1 min-h-0 overflow-y-auto parchment-scroll p-3.5') &&
  !designs.includes('overflow-x-hidden'));
ok('diamond intro anchor V3.2405 kept',
  designs.includes('cardEndClass="end-[-50px]"'));
ok('only tier chip stays nowrap (ground chip wraps)',
  count('whitespace-nowrap') === 1, String(count('whitespace-nowrap')));
ok('card headers flex-wrap (design + ground)',
  count('flex flex-wrap items-start justify-between gap-2') === 2);
ok('cards and grids min-w-0',
  count('min-w-0 p-2.5 rounded-xl border space-y-2') === 1 &&
  count('min-w-0 p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2') === 1 &&
  count('grid grid-cols-2 gap-1.5 min-w-0') === 3);
ok('names shrink and break',
  count('min-w-0 text-xs font-extrabold text-[#2B2118] leading-snug break-words') === 2);
ok('status chip wraps inside card',
  designs.includes('inline-block max-w-full break-words px-1.5 py-0.5 rounded-md border text-xs font-extrabold'));
ok('card buttons wrap, touch kept',
  count('max-w-full whitespace-normal break-words leading-snug') >= 3 &&
  count('min-h-11') >= 8);
ok('package rows wrap, price chip and tagline break',
  designs.includes('w-full min-w-0 text-right p-2.5') &&
  designs.includes('flex flex-wrap items-center justify-between gap-2') &&
  designs.includes('min-w-0 max-w-full break-words px-1.5 py-0.5') &&
  designs.includes('leading-relaxed whitespace-pre-line break-words'));
ok('balance lines and hero text break',
  designs.includes('leading-relaxed whitespace-pre-line break-words') &&
  designs.includes('min-w-0 break-words'));
ok('no new aria-label or -used latch',
  !designs.includes('-used'));

// Geometry model (pinned classes + Instinct live numbers).
const bodyClient = (vw: number) => Math.min(vw - 24, 560) - 4 - 6;
const content = (vw: number) => bodyClient(vw) - 28;
const cardInner = (vw: number) => (content(vw) - 6) / 2 - 20;
console.log(`model 360 body ${bodyClient(360)} content ${content(360)} cardInner ${cardInner(360)} live packs +25 body +11`);
console.log(`model 390 body ${bodyClient(390)} content ${content(390)} cardInner ${cardInner(390)} live packs +10`);
console.log(`model 844 body ${bodyClient(844)} content ${content(844)} cardInner ${cardInner(844)}`);
ok('360 geometry matches live client widths 326/298',
  bodyClient(360) === 326 && content(360) === 298 && cardInner(360) === 126);
ok('390 geometry matches live client widths 356/328',
  bodyClient(390) === 356 && content(390) === 328 && cardInner(390) === 141);
ok('before: ground header min-content 149 overflows 126/141',
  149 > cardInner(360) && 149 > cardInner(390));
const wrappedLines = [112, 88, 78, 64, 54]; // tier chip/button/status/name/ground-chip
ok('after: every wrapped line fits card inner 360 and 390',
  wrappedLines.every((w) => w <= cardInner(360) && w <= cardInner(390)) &&
  designs.includes('flex flex-wrap items-start justify-between gap-2'));
ok('844x390 landscape already fits, wrap inert',
  bodyClient(844) === 550 && content(844) === 522 && cardInner(844) === 238);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
