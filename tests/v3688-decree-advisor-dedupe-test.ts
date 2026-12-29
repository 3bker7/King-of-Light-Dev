// V3.688: the decision register repeated the same advisor
// recommendation 4x in month 6 (Instinct V3.682) — every click on
// the first-step card logged a fresh decree with identical
// month/kind/label/projection, no dedupe. Same recommendation in
// the same month is one decision; a different month, label or
// projection, and non-advisor decrees, still log.
import { GAME_VERSION } from '../src/game/updateGuard';
import { logDecree, sanitizeDecreesOnHydrate } from '../src/game/decrees';
import type { Decree } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.688', Number(GAME_VERSION.replace('V3.', '')) >= 688, GAME_VERSION);

const rec = {
  month: 6, kind: 'advisor_action' as const,
  labelAr: 'ابدأ من هنا: ابنِ بيتًا', projectedAr: 'سكن للمنتظرين',
  projectedValue: null,
};
let decrees: Decree[] = [];
for (let i = 0; i < 4; i++) decrees = logDecree(decrees, rec);
ok('same recommendation 4x in month 6 logs once', decrees.length === 1, String(decrees.length));
ok('kept entry keeps month/title', decrees[0]?.month === 6 && decrees[0]?.labelAr === rec.labelAr);

decrees = logDecree(decrees, { ...rec, month: 7 });
ok('same recommendation next month logs again', decrees.length === 2, String(decrees.length));
decrees = logDecree(decrees, { ...rec, labelAr: 'ابدأ من هنا: ابنِ بئرًا' });
ok('different recommendation same month logs', decrees.length === 3, String(decrees.length));
decrees = logDecree(decrees, { ...rec, projectedAr: 'سبب مختلف' });
ok('different projection same month logs', decrees.length === 4, String(decrees.length));
decrees = logDecree(decrees, { month: 6, kind: 'land_sale', labelAr: 'بيع أرض', projectedAr: 'x', projectedValue: 10 });
decrees = logDecree(decrees, { month: 6, kind: 'land_sale', labelAr: 'بيع أرض', projectedAr: 'x', projectedValue: 10 });
ok('non-advisor decrees never deduped', decrees.length === 6, String(decrees.length));

// Existing saves already carry the repeats: hydrate collapses
// identical advisor entries, keeping the first (measured or not).
const legacy: Decree[] = [1, 2, 3, 4].map((i) => ({
  id: `dec-6-${i}`, month: 6, kind: 'advisor_action',
  labelAr: rec.labelAr, projectedAr: rec.projectedAr,
  projectedValue: null, actualValue: null, actualAr: null,
}));
const cleaned = sanitizeDecreesOnHydrate(legacy);
ok('hydrate collapses legacy advisor repeats', cleaned.length === 1, String(cleaned.length));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3688 decree advisor dedupe OK');
