// V3.2193 — offered-resource select programmatic name.
// Team research on V3.2192: the resource <select> in the
// new-listing form (MarketOverlay.tsx) had no aria-label,
// no id and a sibling <label> without htmlFor, so a screen
// reader heard an unnamed combobox. Fix: one aria-label
// naming the visible «المورد» heading in its form context.
// No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2193', Number(GAME_VERSION.replace('V3.', '')) >= 2193, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32193-offer-resource-name-test.ts'"));
const market = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const at = market.indexOf('value={formResource}');
ok('offer resource select found', at >= 0);
const select = market.slice(
  market.lastIndexOf('<select', at), at + 500);
ok('select named for its form purpose',
  select.includes('aria-label="المورد المعروض للبيع"'),
  select);
ok('select value and handler stand',
  select.includes('handleSelectFormResource(') &&
  select.includes('e.target.value as TradedResourceKey'));
ok('select options stand',
  select.includes('TRADED_RESOURCES.map'));
ok('select touch target 44px stands',
  select.includes('min-h-11'));
ok('visible resource heading stands',
  market.includes('المورد\n                    </label>'));
ok('form heading stands',
  market.includes('عرض بضاعة جديدة'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('market overlay mounted once',
  (app.match(/<MarketOverlay\n/g) || []).length === 1);
// Tutorial: the new name holds no glow target and the
// select latches nothing (market-used finishes only on
// selecting a real offer).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target inside select name',
  !tutorial.includes('المورد المعروض للبيع'));
ok('select latches no -used flag',
  !select.includes('-used'));
// Geometry 390x844 from proven classes: market panel
// w-full capped 600, max-h 85dvh.
ok('390x844 panel width inside screen',
  market.includes('max-w-[600px]') && 390 < 600);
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
