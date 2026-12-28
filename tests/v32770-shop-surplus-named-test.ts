// V3.2770 — shop over-capacity reserved named, not a bare
// contradiction (dev only). Food/water sim 2026-12-26: shop
// capacity 20kg/40L beside reserved 270kg/270L with no word
// explaining it. Warehouse view already names surplus
// exit-only; shop view/panel had no such line. Now shop view
// carries surplusExitOnly/surplusAr and the panel renders it
// like the warehouse. Numbers unchanged, nothing confiscated.
// Public V0.08 untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { shopHouseView } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2770',
  Number(GAME_VERSION.replace('V3.', '')) >= 2770, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32770-shop-surplus-named-test.ts'"));

const s = createFreshGameState(1000000);
const shop = s.cubes.find((c) => c.themeId === 'shop')!;

// Exact sim numbers: capacity 20/40, reserved 270/270.
const over = shopHouseView({
  cube: shop, stock: {}, ownerNameAr: null,
  reserved: { water: 270 },
}) as ReturnType<typeof shopHouseView> & {
  surplusExitOnly?: boolean; surplusAr?: string;
};
ok('capacity/reserved numbers unchanged',
  over.capacityKg === 20 && over.capacityLitres === 40
  && over.reservedKg === 270 && over.reservedLitres === 270,
  `${over.capacityKg}/${over.capacityLitres} ${over.reservedKg}/${over.reservedLitres}`);
ok('over-capacity named surplus exit-only',
  over.surplusExitOnly === true
  && /فوق السعة/.test(over.surplusAr ?? '')
  && /خروج/.test(over.surplusAr ?? ''),
  String(over.surplusAr));
ok('surplus line under 12 words',
  (over.surplusAr ?? '').split(/\s+/).filter(Boolean).length < 12,
  over.surplusAr);

const normal = shopHouseView({
  cube: shop, stock: { bread: 10 }, ownerNameAr: null,
  reserved: { bread: 4 },
}) as typeof over;
ok('normal shop not surplus', normal.surplusExitOnly === false,
  String(normal.surplusAr));

const panel = readFileSync('src/components/HousePanels.tsx', 'utf8');
ok('shop panel renders surplus line',
  panel.includes('view.surplusAr')
  && panel.split('view.surplusAr').length >= 3);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
