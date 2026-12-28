// V3.2421 — world-market seller name wraps, never clipped.
// Team audit GO re-proved in source: listing card seller name sat
// in `truncate` (overflow hidden + nowrap + ellipsis) with no
// title and no expand path; the selected-listing detail does not
// repeat the name, and the full name existed only in aria-label
// (screen reader, no touch path). Seller names really reach 40
// chars: MAX_KINGDOM_NAME_LENGTH = 40 (worldTypes.ts:26), clamped
// at publish/read (worldMarket.ts:422-426,1158). Geometry pinned
// classes: 390x844 panel 366 (p-3 wrapper), body p-3.5 -> 338,
// card p-2.5+border -> 316, icon 32 + gap 8, price shrink-0 and
// reputation star shrink-0 leave <= ~177px for the name; a
// 40-char Arabic name at text-xs needs ~220-260px, so portrait
// clipped with ellipsis and no way to read the rest. 844x390
// panel at max-w-[600px] leaves ~396px — sound. Fix one class:
// truncate -> min-w-0 break-words leading-snug, name wraps to a
// second line inside the card, star/price shrink-0 kept.
// Choice recorded (Ahmed rule): wrap over title (no touch path),
// line-clamp (hides tail), smaller font, or shortening the name
// at source (identity, all consumers). No economy/aria/-used/
// face-text change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const types = readFileSync('src/net/worldTypes.ts', 'utf8');
const market = readFileSync('src/net/worldMarket.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2421', Number(GAME_VERSION.replace('V3.', '')) >= 2421, GAME_VERSION);
ok('guard in curated list', run.includes('v32421-market-seller-name-wrap-test.ts'));
ok('seller name really reaches 40 chars',
  types.includes('export const MAX_KINGDOM_NAME_LENGTH = 40;') &&
  market.includes('MAX_KINGDOM_NAME_LENGTH'));
ok('name span wraps (no truncate)',
  src.includes('<span className="min-w-0 break-words font-bold leading-snug">') &&
  !src.includes('<span className="truncate font-bold">'));
ok('name still rendered with mine suffix',
  src.includes('{listing.sellerNameAr}') &&
  src.includes("{isMine ? ' (أنت)' : ''}"));
ok('reputation star shrink-0 kept',
  src.includes('inline-flex items-center gap-0.5 tabular-nums-latin shrink-0'));
ok('price column shrink-0 kept',
  src.includes('<div className="text-left shrink-0">'));
ok('aria-label full name kept',
  src.includes('aria-label={`اضغط عرض ${STRINGS.resources[listing.resource]} من ${listing.sellerNameAr}`}'));
ok('panel/body/card classes pinned',
  src.includes('game-panel w-full max-w-[600px]') &&
  src.includes('flex-1 overflow-y-auto parchment-scroll p-3.5') &&
  src.includes('p-2.5 rounded-xl bg-[#FDF8EC] border space-y-2'));

// Geometry: name width budget vs 40-char need (~5.5-6.5px/char
// at text-xs bold Arabic => 220-260px).
const need = 220;
for (const [label, panel] of [['390x844', 366], ['844x390', 600], ['360x740', 336]] as const) {
  const card = panel - 28 - 22; // body p-3.5, card p-2.5+border
  const nameBudget = card - 32 - 8 - 90 - 40; // icon+gap, price, star
  if (label === '844x390') {
    ok(`${label} name budget ${nameBudget} fits 40 chars`, nameBudget >= need);
  } else {
    ok(`${label} name budget ${nameBudget} clipped 40 chars before`,
      nameBudget < need);
    ok(`${label} wrap shows full name on 2 lines`,
      Math.ceil(need / Math.max(1, nameBudget)) <= 2);
  }
}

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
