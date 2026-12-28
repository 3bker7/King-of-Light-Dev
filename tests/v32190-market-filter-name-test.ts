// V3.2190 — market resource filter name.
// On head V3.2189 (2f1644c7) the resource filter
// <select> on the market tab (the default tab, shown
// before any connection gate) had no aria-label, id,
// title or linked <label> — a screen reader announced
// only "dropdown: all resources" without saying it
// filters the offers. Fix: one aria-label naming the
// filter. No behaviour, layout, visible text, economy
// number, Firebase or public change. The name contains
// no tutorial glow target and changing the filter
// latches no -used flag. Choice recorded (take-the-
// most-suitable, احمد absent): one attribute over
// wrapping in a <label> (layout change) and over the
// narrower tax-rate slider candidate (conditional
// reach) from team research.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2190', Number(GAME_VERSION.replace('V3.', '')) >= 2190, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32190-market-filter-name-test.ts'"));
const market = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const selAt = market.indexOf('value={resourceFilter}');
ok('resource filter select found', selAt >= 0);
const sel = market.slice(
  market.lastIndexOf('<select', selAt), selAt + 700);
ok('filter named for screen readers',
  sel.includes('aria-label="تصفية العروض حسب المورد"'), sel);
ok('filter value and change handler stand',
  sel.includes('value={resourceFilter}') &&
  sel.includes('setResourceFilter(e.target.value'));
ok('filter options stand',
  sel.includes('<option value="all">كل الموارد</option>') &&
  sel.includes('TRADED_RESOURCES.map'));
ok('filter touch target 44px stands',
  sel.includes('min-h-11'));
ok('market tab is the default reach',
  market.includes("useState<MarketOverlayTab>('market')") &&
  market.includes("tab === 'market'"));
ok('dialog name stands',
  market.includes('role="dialog"') &&
  market.includes('aria-label="السوق العالمي"'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('market overlay mounted once',
  (app.match(/<MarketOverlay/g) || []).length === 1);
// Tutorial: the new name holds no glow target and the
// filter press latches nothing.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target inside filter name',
  !'تصفية العروض حسب المورد'.includes('السوق العالمي') &&
  !'تصفية العروض حسب المورد'.includes('اضغط عرض') &&
  !tutorial.includes('تصفية العروض حسب المورد'));
ok('filter latches no -used flag',
  !sel.includes('-used') &&
  tutorial.includes("flag === 'market-used'"));
// Geometry 390x844 from proven classes: overlay p-3
// around a w-full panel capped at 600px / 85dvh.
ok('390x844 panel width inside screen',
  market.includes('p-3 bg-black/50') &&
  market.includes('w-full max-w-[600px]') &&
  390 - 24 < 390);
ok('390x844 panel height inside screen',
  market.includes('max-h-[85dvh]') &&
  Math.floor(844 * 0.85) < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
