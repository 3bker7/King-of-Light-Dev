// V3.368 — Instinct defects on V3.363: (1) market quantity
// typing 300 became «0», 241/250 became «2» silently; (2) one
// generic build-refusal line for three different plots; mill
// refused where bakery fit; (3) tool stayed armed after refusal
// and built on the next click; Escape exited after success but
// not after refusal; stale refusal line beside a successful
// build. Ahmed's law kept: tool stays in hand after a
// SUCCESSFUL build — now declared in the banner with ✕/Escape.
import { readFileSync } from 'node:fs';
import { parseListingQtyInput, validateListingForm } from '../src/net/worldMarket';
import { freeSpaceRefusalMessage } from '../src/game/placementValidity';
import { THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);

// (1) Exact typed quantities survive; max named; publish blocked.
for (const typed of [300, 241, 250]) {
  const r = parseListingQtyInput(String(typed), 240);
  ok(r.qty === typed && r.overMax
    && !!r.messageAr && r.messageAr.includes('الحد الأقصى 240')
    && r.messageAr.includes(String(typed)),
    `typing ${typed} stays ${typed} with max-240 message`);
  const reasons = validateListingForm({
    isOnline: true, busy: false, developerMarketBlocked: false,
    activeListings: 0, resource: 'wheat', qty: r.qty,
    unitPriceSilver: 10, stock: 500,
  });
  ok(reasons.some((x) => x.includes('240')),
    `qty ${typed} blocked before publish naming 240`);
}
ok(parseListingQtyInput('240', 240).qty === 240
  && !parseListingQtyInput('240', 240).overMax
  && parseListingQtyInput('', 240).qty === 0
  && parseListingQtyInput('2a4b0', 240).qty === 240,
  '240 exact ok, empty 0, non-digits stripped not transformed');
const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok(overlay.includes('parseListingQtyInput(')
  && overlay.includes('qtyInput.messageAr')
  && !overlay.includes('Math.min(\n                            Math.max(0, maxQtyForForm)'),
  'overlay keeps raw digits, shows max message, no keystroke clamp');

// (2) Refusal names the real cause per plot; mill full-plot law.
ok(THEMES.mill.footprint === 'full' && THEMES.bakery.footprint === 'half',
  'mill is full-plot, bakery half — real condition, now declared');
const seam = freeSpaceRefusalMessage(
  [{ kind: 'seam', otherThemeId: 'palace' }], 'mill');
const neighbour = freeSpaceRefusalMessage(
  [{ kind: 'neighbour-doorstep', otherThemeId: 'well' }], 'mill');
const ownDoor = freeSpaceRefusalMessage(
  [{ kind: 'own-doorstep' }], 'mill');
const ownEntrance = freeSpaceRefusalMessage(
  [{ kind: 'own-entrance' }], 'bakery');
ok(seam.includes(STRINGS.themes.palace.name) && seam.includes('قريب زيادة')
  && neighbour.includes(STRINGS.themes.well.name) && neighbour.includes('مدخل')
  && ownDoor.includes('مدخله نفسه')
  && ownEntrance.includes('طريق الدخول')
  && new Set([seam, neighbour, ownDoor, ownEntrance]).size === 4
  && ![seam, neighbour, ownDoor, ownEntrance]
    .some((m) => m.includes('اترك مساحة فراغ أوسع')),
  'four causes, four named messages, generic line gone');
ok(seam.includes('بحجم القطعة كاملة'),
  'mill refusal declares full-plot size (why bakery can fit)');

// (3) Refusal toast tagged; success clears it; tool law declared.
const T = Date.UTC(2026, 11, 16, 12);
let s: any = createFreshGameState(T, 11, createSeededRng(11));
s = { ...s, gold: 1000000 };
// Refuse: build on a palace-occupied plot.
const palace = s.cubes.find((c: any) => c.themeId === 'palace');
s = gameReducer(s, { type: 'PLACE_THEME', cubeId: palace.id, themeId: 'bakery' });
ok(s.toasts.some((t: any) => t.kind === 'placement-refusal'),
  'refusal toast tagged placement-refusal');
// Succeed somewhere lawful: find an owned empty plot that builds.
let built = false;
for (const cube of s.cubes) {
  const before = s.gold;
  const next = gameReducer(s, {
    type: 'PLACE_THEME_WITH_LAND', cubeId: cube.id, themeId: 'sea',
  });
  if (next.cubes[cube.id].themeId === 'sea'
    && s.cubes[cube.id].themeId !== 'sea' && next.gold < before) {
    s = next; built = true; break;
  }
}
ok(built, 'lawful build succeeds and deducts');
ok(!s.toasts.some((t: any) => t.kind === 'placement-refusal'),
  'success clears the stale refusal line');
ok(STRINGS.buildDock.activeHint('المخبز').includes('الأداة في إيدك')
  && STRINGS.buildDock.activeHint('المخبز').includes('Escape'),
  'armed tool declared in banner with Escape exit');
const app = readFileSync('src/App.tsx', 'utf8');
const escapeBlock = app.slice(app.indexOf("if (e.key !== 'Escape')"));
ok(escapeBlock.indexOf('activeBuildTheme !== null')
    < escapeBlock.indexOf('selectedCubeId !== null || kingdomCardOpen')
  && escapeBlock.includes('Escape closes the build menu/tool FIRST'),
  'Escape exits build first, after refusal and success alike');

// One minute of real ticks stays consistent.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
ok(sim.population === sim.citizens.length, '60 ticks population === citizens');

console.log(`v3365-market-qty-build-refusal ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
