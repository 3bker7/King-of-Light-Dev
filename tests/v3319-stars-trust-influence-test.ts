// V3.319 — stars, trust and influence honesty: one view declares
// the equal-weight average and half-star rounding, each aspect's
// cap, the bourse receipt counter including simulation deals, earned
// trust above genesis 50 with arrears deduction, reputation drift
// and citizen influence weighting, and the limit that the stars
// themselves grant nothing while reputation has its own effects.
// No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { kingdomStars, starsTrustInfluenceView } from '../src/game/hudDetails';
import type { GameState, SupplyContract } from '../src/game/types';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};

const fresh = createFreshGameState();
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.319 (${GAME_VERSION})`);

// Fresh kingdom: zero stars, genesis reputation, no earned trust.
const freshView = starsTrustInfluenceView(fresh);
ok(freshView.stars === 0, `fresh kingdom 0 stars (got ${freshView.stars})`);
ok(freshView.reputation === 50, `genesis reputation 50 (got ${freshView.reputation})`);
ok(freshView.earnedTrustPercent === 0, 'no earned trust at genesis');
ok(
  freshView.linesAr.some((l) => l.includes('خمسة جوانب بوزن متساوٍ')),
  'equal-weight calculation declared'
);
ok(
  freshView.linesAr.some((l) => l.includes('مقرب لأقرب نص نجمة')),
  'half-star rounding declared'
);
ok(
  freshView.linesAr.some((l) => l.includes('مسجد التأسيس وحده صفر')),
  'founding mosque cap declared'
);

// The view is the same calculation the panel reads.
const grown = {
  ...fresh,
  population: 100,
  satisfaction: 100,
  reputation: 100,
  arrears: 0,
  citizenWealth: 6000,
  villagesJoined: 5,
  bourseReceipts: { seq: 100, headHash: 'x', lastByResource: {}, volumeToday: {} },
  supplyContracts: Array.from({ length: 10 }, (_, i) => ({
    id: `c${i}`, kind: 'supply', counterpartyCitizenId: 1, resource: 'crops',
    quantity: 1, unitPriceSilver: 1, escrowSilver: 0, status: 'settled',
  })) as SupplyContract[],
} as unknown as GameState;
const grownView = starsTrustInfluenceView(grown);
ok(grownView.stars === kingdomStars(grown).stars, 'view stars = engine stars');
ok(grownView.tradeDeals === 100, 'trade counter read from receipt book');
ok(grownView.settledContracts === 10, 'settled contracts counted');
ok(grownView.villagesJoined === 5, 'villages counted');
ok(grownView.earnedTrustPercent === 100, 'full earned trust at reputation 100');
ok(
  grownView.linesAr.some((l) => l.includes('المسوّى بس اللي بيتحسب')),
  'only settled contracts declared'
);
ok(
  grownView.linesAr.some((l) => l.includes('مش صفقات شرائك وبيعك اليدوية بس')),
  'receipt counter includes simulation deals, declared'
);

// Arrears deduct from trust; no arrears alone grants nothing.
const inArrears = { ...grown, arrears: 500 } as GameState;
const arrearsView = starsTrustInfluenceView(inArrears);
ok(arrearsView.stars < grownView.stars, 'arrears lower the stars through trust');
ok(
  arrearsView.linesAr.some((l) => l.includes('عدم وجود متأخرات وحده ما بيمنحش نقاط')),
  'no-arrears-grants-nothing declared'
);

// Reputation/influence mechanics and the stars' own limit.
ok(
  grownView.linesAr.some((l) => l.includes('مرجح بنفوذ كل واحد')),
  'influence-weighted opinion declared'
);
ok(
  grownView.linesAr.some((l) => l.includes('نفوذ المواطن ده مكانته هو')),
  'citizen influence is not kingdom stars, declared'
);
ok(
  grownView.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس')),
  'stars grant nothing alone, declared'
);
ok(
  grownView.linesAr.some((l) => l.includes('انضمام القرى محتاج سمعة 55')),
  'reputation village gate declared separately'
);

// Panel wiring: title and lines come from the one view.
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok(panel.includes('النجوم — تقييم، والسمعة لوحدها'), 'panel title names calculation/trust/influence');
ok(panel.includes('starsTrustInfluenceView(state)'), 'panel reads the one view');
ok(panel.includes('view.linesAr.map'), 'panel renders the view lines');

console.log(`v3319-stars-trust-influence ${n - failed}/${n}`);
if (failed > 0) process.exit(1);
