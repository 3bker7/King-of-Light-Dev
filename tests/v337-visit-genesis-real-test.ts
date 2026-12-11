// V3.37: Mohamed's registry doc carries NO published shape
// (he plays the public build, which predates shape publishing),
// so every visit rendered empty land despite a real kingdom with
// population. Every kingdom is founded with the same real,
// non-demolishable genesis buildings at fixed coords (palace,
// houses, diamond shop, signal tower — createInitialCubes).
// Until his first shape-publishing login, the visit must show
// those real founding buildings + his published people on his
// terrain — never empty land — and his published shape, when it
// arrives, replaces the genesis set completely.
import { readFileSync } from 'node:fs';
import { parseWorldKingdomSummary } from '../src/net/worldMap';
import { neighbourPlacements } from '../src/game/openWorld';
import { shapeFromGenesisKingdom } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

// His real published summary: population, NO shape field.
const mohamed = parseWorldKingdomSummary('mohamed-uid', {
  uid: 'mohamed-uid', nameAr: 'مملكة نور الشعب', rulerName: 'Mohamed Nasr',
  wx: 3, wy: 1, reputation: 32, population: 5, provincesCount: 1,
  goldBand: 'mid', updatedAt: 100,
});
ok(!!mohamed, 'summary parses');
ok((mohamed?.shape?.cells.length ?? 0) >= 5, 'genesis buildings present without published shape');
const themes = (mohamed?.shape?.cells ?? []).map((c) => c.theme);
ok(themes.includes('palace') && themes.includes('diamond_shop') && themes.includes('signal_tower'),
  'palace + diamond shop + signal tower (non-demolishable genesis)');
ok(themes.filter((t) => t === 'house').length === 2, 'two founding houses');
const palace = mohamed?.shape?.cells.find((c) => c.theme === 'palace');
ok(palace?.r === 10 && palace?.c === 10, 'palace at its real genesis coords');
ok(mohamed?.shape?.visual?.population === 5, 'his published population rides the shape');

// Full path to renderer.
const placed = neighbourPlacements({ wx: 0, wy: 0, uid: 'ahmed' }, mohamed ? [mohamed] : [], 'mohamed-uid');
ok(placed.length === 1 && (placed[0]?.shape?.cells.length ?? 0) >= 5,
  'genesis buildings reach the renderer on visit');
ok(placed[0]?.population === 5, 'his people reach the renderer');

// Published shape always wins over genesis.
const published = parseWorldKingdomSummary('mohamed-uid', {
  uid: 'mohamed-uid', nameAr: 'مملكة نور الشعب', rulerName: 'Mohamed Nasr',
  wx: 3, wy: 1, reputation: 32, population: 9, provincesCount: 1,
  goldBand: 'mid', updatedAt: 200,
  shape: {
    cells: [
      { r: 10, c: 10, theme: 'palace', s: 0, p: 'pharaonic' },
      { r: 8, c: 8, theme: 'cemetery', s: 0 },
      { r: 7, c: 7, theme: 'sea', s: 0 },
    ],
    counts: { palace: 1, cemetery: 1, sea: 1, _pkg: 1, _pop: 9 },
    updatedAt: 200,
  },
});
ok(published?.shape?.cells.length === 3, 'published layout replaces genesis completely');
ok(published?.shape?.visual?.packageId === 'pharaonic', 'his real skin wins');

// Genesis helper is pure and population-aware.
const g = shapeFromGenesisKingdom(12);
ok(g.cells.length >= 5 && g.visual?.population === 12, 'genesis helper carries population');

const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.37'"), 'version stamped V3.37');

console.log(`v337: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
