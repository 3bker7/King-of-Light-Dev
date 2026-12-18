// V3.783 — warehouse/shop capacity and owner lines obey under-12-words law.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const visualCounts = (blocks: string[]) => blocks.flatMap((block) =>
  block.split('\n').map((line) => line.trim()).filter(Boolean)
    .map((line) => line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shop = fresh.cubes.find((c) => c.themeId === 'shop')!;
const shopView = warehouseShopShipmentCapacityTransportView(fresh, shop.id, 0);
check('shop every visual line under 12 words',
  visualCounts(shopView.linesAr).every((n) => n < 12),
  `${visualCounts(shopView.linesAr).join(',')}: ${shopView.linesAr.join(' | ')}`);
check('shop broker reserve kept',
  shopView.linesAr.join('\n').includes('بذور وقمح ودقيق السلسلة'));
check('shop owner network kept',
  shopView.linesAr.join('\n').includes('المحل بيتموّن من مخازن صاحبه المرتبطة'));

const warehouseState: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => c.id === shop.id ? { ...c, themeId: 'warehouse_bldg' as const } : c),
};
const warehouseView = warehouseShopShipmentCapacityTransportView(warehouseState, shop.id, 0);
check('warehouse every visual line under 12 words',
  visualCounts(warehouseView.linesAr).every((n) => n < 12),
  `${visualCounts(warehouseView.linesAr).join(',')}: ${warehouseView.linesAr.join(' | ')}`);
check('warehouse owner network kept',
  warehouseView.linesAr.join('\n').includes('المخزن بيخدم محلات صاحبه المرتبطة'));

const source = readFileSync(new URL('../src/game/warehouseShopView.ts', import.meta.url), 'utf8');
check('surplus exit-only wording split short',
  source.includes('ده فوق السعة: خروج بس\\n') && source.includes('ومفيش حاجة بتتصادر'));
check('version is V3.783', GAME_VERSION === 'V3.783', GAME_VERSION);
console.log(`\n==== V3.783 WAREHOUSE SHOP LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
