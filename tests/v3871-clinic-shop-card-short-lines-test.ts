// V3.871 — clinic/shop inspector card collapsed every line break
// (no whitespace-pre-line), so all facts rendered as one visual
// paragraph, and two joined segments reached 13-14 words — past
// احمد's under-12 law (2026-12-17: details in full must not reach
// 12 words). Card now preserves breaks; doctor/seller, treatment
// stock/last-month and seller/shelf facts are separate short lines.
// No clinic/shop logic or numbers changed.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const segments = (lines: string[]) => lines.flatMap((l) => l.split('\n'));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;
const clinicState: GameState = {
  ...fresh,
  totalMonths: 10,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
  ),
  health: {
    clinicStock: { [makeSlotKey(emptyCube.id, 0)]: 5 },
    clinicLastMonth: { [makeSlotKey(emptyCube.id, 0)]: { treated: 3, waiting: 2 } },
  },
};

const clinic = clinicShopMedicineDoctorShelfView(clinicState, emptyCube.id, 0, true);
check(clinic.hasLastMonthRecord && clinic.treatedLastMonth === 3 &&
  clinic.waitingLastMonth === 2, 'last-month record reads live');
const clinicSegs = segments(clinic.linesAr);
check(clinicSegs.every((s) => words(s) < 12),
  'every clinic visual line under 12 words',
  clinicSegs.filter((s) => words(s) >= 12).join(' | '));
check(clinicSegs.some((s) => s.includes('اتعالج هنا: 3 مرضى')) &&
  clinicSegs.some((s) => s.includes('استنى من غير علاج: 2 مريضان')),
  'treated and waiting facts preserved');

const shop = clinicShopMedicineDoctorShelfView(fresh, shopCube.id, 0, true);
const shopSegs = segments(shop.linesAr);
check(shopSegs.every((s) => words(s) < 12),
  'every shop visual line under 12 words',
  shopSegs.filter((s) => words(s) >= 12).join(' | '));

const panel = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const cardAt = panel.indexOf('clinicShopCard');
check(cardAt >= 0 &&
  panel.slice(cardAt, cardAt + 600).includes('whitespace-pre-line'),
  'inspector card preserves line breaks');

check(Number(GAME_VERSION.replace('V3.','')) >= 871, 'version at least V3.871', GAME_VERSION);

console.log(`\n==== V3.871 CLINIC SHOP CARD SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
