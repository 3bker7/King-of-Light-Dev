// V3.313 — tax collection honesty: the project tax statement splits
// WHY part was not collected (kingdom compliance shortfall vs the
// owner's protected reserve) from the settlement's own stored
// numbers; older rows declare the split unknown; uncollected tax is
// not carried as debt. No tax numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ProjectTaxStatement } from '../src/game/types';
import { taxCollectionView } from '../src/game/taxPolicy';
import {
  businessTaxPayable,
  sanitizeProjectTaxStatements,
} from '../src/game/privateLand';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

const row = (patch: Partial<ProjectTaxStatement> = {}): ProjectTaxStatement => ({
  cubeId: 1, themeId: 'bakery' as ProjectTaxStatement['themeId'], ownerId: 7,
  employees: 1, dueGold: 10, compliancePercent: 70, compliantDueGold: 7,
  collectedGold: 5, uncollectedGold: 5, reserveGold: 40, ...patch,
});

// Split: due 10, compliant 7, collected 5 -> 3 compliance + 2 reserve.
const view = taxCollectionView([row()]);
ok(view.dueGold === 10 && view.collectedGold === 5 && view.uncollectedGold === 5, 'totals from stored rows');
ok(view.complianceShortfallGold === 3, 'compliance shortfall = due - compliant due');
ok(view.reserveShortfallGold === 2, 'reserve shortfall = compliant due - collected');
ok(view.unknownSplitGold === 0, 'no unknown split when compliant due recorded');
const text = view.linesAr.join(' ').replace(/\s+/g, ' ');
ok(text.includes('نسبة واحدة للمملكة كلها') && text.includes('45%'), 'compliance is kingdom-wide with 45% floor, declared');
ok(text.includes('احتياطي المالك محمي'), 'protected reserve declared');
ok(text.includes('مش بيترحّل دين'), 'uncollected not carried as debt, declared');

// Older row without compliant due: split unknown, never guessed.
const old = taxCollectionView([row({ compliantDueGold: undefined })]);
ok(old.unknownSplitGold === 5 && old.complianceShortfallGold === 0 && old.reserveShortfallGold === 0, 'old row split unknown');
ok(old.linesAr.join(' ').includes('مش هنخمّن'), 'unknown split declared, not guessed');

// No projects: honest empty, no invented collection.
const empty = taxCollectionView(undefined);
ok(empty.projects === 0 && empty.dueGold === 0 && empty.linesAr.join(' ').includes('مفيش مشاريع خاصة'), 'empty statement honest');

// Collection math unchanged: payable is compliant due capped above reserve.
ok(businessTaxPayable({ dueTax: 10, ownerWealth: 45, reserveGold: 40, compliance: 0.7 }) === 5, 'payable math unchanged (reserve cap)');
ok(businessTaxPayable({ dueTax: 10, ownerWealth: 500, reserveGold: 40, compliance: 0.7 }) === 7, 'payable math unchanged (compliance cap)');
ok(businessTaxPayable({ dueTax: 10, ownerWealth: 40, reserveGold: 40, compliance: 1 }) === 0, 'reserve itself never taxed');

// Sanitize: compliant due clamped between collected and due; absent stays absent.
const clean = sanitizeProjectTaxStatements([
  { ...row(), compliantDueGold: 999 },
  { ...row(), cubeId: 2, compliantDueGold: 1 },
  { ...row(), cubeId: 3, compliantDueGold: undefined },
])!;
ok(clean[0].compliantDueGold === 10, 'forged compliant due clamped to due');
ok(clean[1].compliantDueGold === 5, 'compliant due clamped up to collected');
ok(clean[2].compliantDueGold === undefined, 'absent compliant due stays absent');

// Settlement records compliant due; inspector reads the one view and
// declares wage-tax limits.
const monthly = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
ok(monthly.includes('compliantDueGold: Math.floor('), 'settlement records compliant due');
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('taxCollectionView('), 'inspector reads tax collection view');
ok(inspector.includes('ضريبة المرتبات تُخصم قبل وصول المرتب'), 'wage withholding timing declared');
ok(inspector.includes('بتقف عند الأغنياء'), 'grant taper limit declared');

console.log(`v3306 tax-collection honesty: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
