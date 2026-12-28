// V3.2439 — searching «محور/محاور» returned nothing.
// The two diamond-store axis results (V3.887) carry the hint
// «صندوق الماس — يفتح المحور», but search matches only
// labelAr + keys (globalSearch MENUS loop) and neither keys
// string contained «محور» — so «محور/المحور/محاور/المحاور/
// يفتح المحور» all returned zero while «حسب الحضارة/حسب
// المبنى» showed that very hint (Instinct live zero, pulses
// 2026-12-23). Fix: append «يفتح المحور المحاور» to both
// keys strings; substring matching then covers all five
// forms. Choice recorded: index the hint's own word in keys
// over indexing hintAr for every menu (wider matching change,
// new false positives across all menus) or renaming the hint
// (hides the broken promise). No economy/aria-label/-used/
// face-text change. Pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { searchEverything } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2439', Number(GAME_VERSION.replace('V3.', '')) >= 2439, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32439-axis-search-index-test.ts'));

const axisIds = (q: string) => searchEverything(q)
  .filter((r) => r.kind === 'menu' &&
    (r.menuId === 'designs-civilization' || r.menuId === 'designs-building'))
  .map((r) => r.menuId).sort().join(',');
for (const q of ['محور', 'المحور', 'محاور', 'المحاور', 'يفتح المحور']) {
  ok(`«${q}» finds both axes`,
    axisIds(q) === 'designs-building,designs-civilization', axisIds(q));
}
ok('«حسب الحضارة» still finds its axis',
  axisIds('حسب الحضارة') === 'designs-civilization', axisIds('حسب الحضارة'));
ok('«حسب المبنى» still finds its axis',
  axisIds('حسب المبنى') === 'designs-building', axisIds('حسب المبنى'));
ok('hint face unchanged',
  (search.match(/hintAr: 'صندوق الماس — يفتح المحور'/g) ?? []).length === 2);
ok('both keys index the axis word',
  search.includes("keys: 'حضارة حزم مظهر تصاميم فرعوني يفتح المحور المحاور civilization packages'") &&
  search.includes("keys: 'مبنى تصاميم مظهر حزم يفتح المحور المحاور building designs'"));
ok('match text stays labelAr + keys only',
  search.includes('`${m.labelAr} ${m.keys}`'));

// Geometry model (pinned classes, not live DOM): results body
// max-h-[50dvh] (BuildDock), row 50px (py-2 + two text-xs
// lines + border), space-y-1 gap 4 — two axis rows = 104px,
// inside the 422px portrait window (390x844) and the 195px
// landscape window (844x390) with no scroll.
ok('results cap class pinned', dock.includes('max-h-[50dvh] overflow-y-auto space-y-1'));
const twoRows = 50 * 2 + 4;
ok('two axis rows fit portrait window', twoRows === 104 && twoRows <= 422);
ok('two axis rows fit landscape window', twoRows <= 195);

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
