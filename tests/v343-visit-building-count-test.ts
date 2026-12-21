/**
 * V3.43 — visit building count truth.
 * Sim V3.42: banner announced 5 (house x2, palace, diamond shop,
 * signal tower) but scene showed 6 with 3 red houses. No layer
 * prevented duplication: shape cells were never deduped, neighbour
 * placements never deduped by uid/slot, summary counted the counts
 * field instead of the rendered cells, and the banner was a stale
 * click-time snapshot. This test counts buildings end to end.
 */
import { readFileSync } from 'node:fs';
import {
  sanitizeKingdomShape,
  shapeBuildingSummaryAr,
  shapeFromGenesisKingdom,
} from '../src/game/kingdomShape';
import { neighbourPlacements } from '../src/game/openWorld';
import { parseWorldKingdomSummary } from '../src/net/worldMap';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};
const houses = (cells: { theme: string }[]) =>
  cells.filter((c) => c.theme === 'house').length;

// 1. Genesis shape: exactly the announced five, two houses.
const genesis = shapeFromGenesisKingdom(25);
check('genesis cells = 5', genesis.cells.length === 5);
check('genesis houses = 2', houses(genesis.cells) === 2);
check('genesis summary announces house x2',
  shapeBuildingSummaryAr(genesis).includes('2 مبنيان'));

// 2. A published shape carrying a duplicated house cell (same
//    r/c/slot) must render/announce it once, not twice.
const dup = sanitizeKingdomShape({
  cells: [
    { r: 10, c: 10, theme: 'palace', s: 0 },
    { r: 10, c: 11, theme: 'house', s: 0 },
    { r: 10, c: 11, theme: 'house', s: 1 },
    { r: 10, c: 11, theme: 'house', s: 1 },
    { r: 9, c: 10, theme: 'diamond_shop', s: 0 },
    { r: 9, c: 11, theme: 'signal_tower', s: 0 },
  ],
  counts: { palace: 1, house: 2, diamond_shop: 1, signal_tower: 1 },
  updatedAt: 123,
});
check('duplicate house cell deduped: cells = 5', dup.cells.length === 5);
check('duplicate house cell deduped: houses = 2', houses(dup.cells) === 2);
check('summary matches rendered cells (house x2, no x3)',
  shapeBuildingSummaryAr(dup).includes('2 مبنيان') &&
  !shapeBuildingSummaryAr(dup).includes('3 مبانٍ'));

// 3. Same slot, conflicting theme: one building per physical slot.
const conflict = sanitizeKingdomShape({
  cells: [
    { r: 10, c: 11, theme: 'house', s: 0 },
    { r: 10, c: 11, theme: 'house', s: 0 },
    { r: 10, c: 11, theme: 'shop', s: 0 },
  ],
  counts: {}, updatedAt: 1,
});
check('one building per slot', conflict.cells.length === 1);

// 4. Summary counts rendered cells even if counts field is stale.
const stale = {
  cells: genesis.cells, counts: { house: 9 }, updatedAt: 0,
};
check('summary derives from cells, not stale counts',
  !shapeBuildingSummaryAr(stale as never).includes('9 مبانٍ'));

// 5. Registry parse of a duplicated published shape: 5 rendered.
const parsed = parseWorldKingdomSummary('mohamed', {
  uid: 'mohamed', nameAr: 'مملكة نور الشعب', rulerName: 'Mohamed Nasr',
  wx: 1, wy: 0, reputation: 32, population: 25, provincesCount: 1,
  goldBand: 'mid', updatedAt: 9,
  shape: {
    cells: [
      { r: 10, c: 10, theme: 'palace', s: 0 },
      { r: 10, c: 11, theme: 'house', s: 0 },
      { r: 10, c: 11, theme: 'house', s: 1 },
      { r: 10, c: 11, theme: 'house', s: 1 },
      { r: 9, c: 10, theme: 'diamond_shop', s: 0 },
      { r: 9, c: 11, theme: 'signal_tower', s: 0 },
    ],
    counts: { palace: 1, house: 2, diamond_shop: 1, signal_tower: 1 },
    updatedAt: 9,
  },
});
check('parsed kingdom renders 5 buildings', parsed?.shape?.cells.length === 5);
check('parsed kingdom renders 2 houses',
  !!parsed?.shape && houses(parsed.shape.cells) === 2);

// 6. Placements: same kingdom twice / two kingdoms on one slot
//    must never render two overlapping kingdoms (extra house).
const mk = (uid: string, wx: number, wy: number) => ({
  uid, nameAr: uid, rulerName: uid, wx, wy, reputation: 50,
  population: 25, provincesCount: 1, goldBand: 'mid' as const,
  updatedAt: 1, shape: genesis,
});
const dupUid = neighbourPlacements({ wx: 0, wy: 0, uid: 'me' },
  [mk('mohamed', 1, 0), mk('mohamed', 1, 0)] as never, 'mohamed');
check('duplicate uid placed once', dupUid.length === 1);
const sameSlot = neighbourPlacements({ wx: 0, wy: 0, uid: 'me' },
  [mk('other', 1, 0), mk('mohamed', 1, 0)] as never, 'mohamed');
check('one kingdom per slot, visited wins',
  sameSlot.length === 1 && sameSlot[0].uid === 'mohamed');
const renderedTotal = sameSlot.reduce(
  (n, p) => n + (p.shape?.cells.length ?? 0), 0);
check('rendered buildings on visited slot = announced 5',
  renderedTotal === 5);

// 7. Engine + banner guards wired in source.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('engine skips duplicate building slot',
  engine.includes('renderedSlots') && engine.includes('unknown,${cell.theme}'));
const app = readFileSync('src/App.tsx', 'utf8');
check('banner derives live from rendered kingdom shape',
  app.includes('visitingBuildingsAr'));
const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
check('version stamp V3.86', guard.includes("'V3.86'"));

console.log(`v343 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
