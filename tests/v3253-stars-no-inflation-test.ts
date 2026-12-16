// V3.253: stars without inflation. World impact counts only settled
// supply contracts; culture/services count only services that actually
// operate (staffed + not degraded); earned trust is separated from
// financial stability (no arrears alone grants no points, arrears only
// deduct); a fresh kingdom still starts at exactly 0 stars.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { kingdomStars } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube, GameState, SupplyContract, ThemeId } from '../src/game/types';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};
const aspect = (s: GameState, id: string) =>
  kingdomStars(s).aspects.find((a) => a.id === id)!;

const fresh = createFreshGameState();
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
ok(kingdomStars(fresh).stars === 0, `fresh kingdom starts at exactly 0 stars (got ${kingdomStars(fresh).stars})`);
ok(aspect(fresh, 'culture').value === 0, 'founding mosque alone grants no culture points');
ok(aspect(fresh, 'people').value === 0, 'founding population/satisfaction grants no people points');
ok(aspect(fresh, 'stability').value === 0, 'genesis reputation + no arrears grants no trust points');

// ── World impact: only settled contracts count ─────────────────────
const contract = (status: SupplyContract['status'], i: number): SupplyContract => ({
  id: `c${i}`, kind: 'supply', counterpartyCitizenId: 1, resource: 'crops',
  quantity: 1, unitPriceSilver: 1, escrowSilver: 0, status,
});
const withContracts = (statuses: SupplyContract['status'][]) => ({
  ...fresh,
  bourseReceipts: undefined,
  villagesJoined: 0,
  supplyContracts: statuses.map(contract),
}) as GameState;
const unsettled = withContracts([
  ...Array(4).fill('promised'), ...Array(3).fill('delivered'), ...Array(3).fill('breached'),
] as SupplyContract['status'][]);
ok(aspect(unsettled, 'world').value === 0,
  `promised/delivered/breached contracts grant no world points (got ${aspect(unsettled, 'world').value})`);
const settled = withContracts(Array(10).fill('settled') as SupplyContract['status'][]);
ok(Math.abs(aspect(settled, 'world').value - 0.3) < 1e-9,
  `10 settled contracts earn the full contract share (got ${aspect(settled, 'world').value})`);
ok(aspect(settled, 'world').detailAr.includes('عقود توريد مسوّاة 10'),
  'world detail names settled contracts only');

// ── Culture/services: only operating services count ────────────────
const serviceThemes: ThemeId[] = ['mosque', 'clinic', 'cafe', 'theater', 'restaurant', 'grand_market'];
const serviceState = (opts: { staff: boolean; degraded?: ThemeId[] }) => {
  const base = fresh.cubes[0];
  const cubes: Cube[] = serviceThemes.map((themeId, i) => ({
    ...base, id: 100 + i, owner: 'player', themeId, secondThemeId: null,
    privateOwnerId: null, degraded: (opts.degraded ?? []).includes(themeId),
  }));
  const citizens = opts.staff
    ? Array.from({ length: 20 }, (_, i) => ({
        ...fresh.citizens[0], id: 1000 + i, birthMonth: fresh.totalMonths - 30,
        jobCubeId: null, employerId: null, cvFiled: true,
      }))
    : [];
  return {
    ...fresh, cubes, citizens, population: citizens.length,
  } as unknown as GameState;
};
const unstaffed = serviceState({ staff: false });
ok(aspect(unstaffed, 'culture').value === 0,
  `built but unstaffed services grant no culture points (got ${aspect(unstaffed, 'culture').value})`);
const operating = serviceState({ staff: true });
ok(aspect(operating, 'culture').value === 1,
  `all non-founding services operating earn full culture (got ${aspect(operating, 'culture').value})`);
const degraded = serviceState({ staff: true, degraded: ['clinic', 'cafe', 'theater', 'restaurant', 'grand_market'] });
ok(aspect(degraded, 'culture').value === 0,
  `degraded services grant no culture points (got ${aspect(degraded, 'culture').value})`);
ok(aspect(operating, 'culture').detailAr.includes('تعمل فعلًا'),
  'culture detail says operating services');

// ── Trust vs financial stability ───────────────────────────────────
const popOnly = { ...fresh, population: 100, reputation: 50, arrears: 0 } as GameState;
ok(aspect(popOnly, 'stability').value === 0,
  `population >10 with no arrears grants no trust bonus (got ${aspect(popOnly, 'stability').value})`);
const earned = { ...fresh, population: 100, reputation: 100, arrears: 0 } as GameState;
ok(aspect(earned, 'stability').value === 1,
  `reputation earned above genesis fills trust (got ${aspect(earned, 'stability').value})`);
const inArrears = { ...fresh, population: 100, reputation: 100, arrears: 40 } as GameState;
ok(aspect(inArrears, 'stability').value < aspect(earned, 'stability').value,
  'arrears deduct from trust instead of stability granting points');
ok(aspect(earned, 'stability').detailAr.includes('الثقة المكتسبة'),
  'stability detail separates earned trust');
ok(aspect(earned, 'stability').detailAr.includes('الاستقرار المالي'),
  'stability detail separates financial stability');
ok(aspect(earned, 'stability').labelAr.includes('الثقة') && aspect(earned, 'stability').labelAr.includes('الاستقرار المالي'),
  'stability label names trust and financial stability separately');

// Stars remain a derived indicator: no magical advantage wiring.
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok(!/kingdomStars\([^)]*\)\s*[-+*/]/.test(hud.replace(/export function kingdomStars[\s\S]*$/, '')),
  'stars grant no advantage inside hudDetails');

console.log(`v3253-stars-no-inflation ${n - failed}/${n}`);
if (failed > 0) process.exit(1);
