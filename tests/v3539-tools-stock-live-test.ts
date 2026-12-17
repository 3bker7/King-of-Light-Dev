// V3.539 — advisor «مخزن الأدوات فارغ» came from last month's
// unmet-consumables snapshot: tools restocked since still alarmed
// all month. Live warehouse tools stock is the truth.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as advisor from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.539', parseFloat(GAME_VERSION.slice(1)) >= 3.539, GAME_VERSION);
const fn = (advisor as any).advisorToolsStock;
ok('advisorToolsStock exported', typeof fn === 'function');
if (typeof fn === 'function') {
  ok('live tools read', fn({ tools: 12 }) === 12);
  ok('absent tools zero', fn({}) === 0);
  ok('forged rejected', fn({ tools: -5 }) === 0 && fn({ tools: NaN }) === 0 && fn({ tools: Infinity }) === 0);
}
const line = { severity: 'medium', textAr: 'عدّة ناقصة 3 — مخزن الأدوات فارغ.', action: { type: 'none' } } as any;
const restocked = advisor.filterStaleAdvisorLines([line], [], 0, [], { toolsStock: 12 } as any);
ok('restocked drops stale line', restocked.length === 0);
const stillEmpty = advisor.filterStaleAdvisorLines([line], [], 0, [], { toolsStock: 0 } as any);
ok('still empty keeps line', stillEmpty.length === 1);
const unknown = advisor.filterStaleAdvisorLines([line], [], 0, []);
ok('unknown keeps line', unknown.length === 1);
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('briefing checks live tools', src.includes('advisorToolsStock(input.warehouse)'));
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('overlay passes live tools', overlay.includes('toolsStock: state.warehouse.tools'));
console.log(fails ? `${fails} FAIL` : 'v3539 ok');
process.exit(fails ? 1 : 0);
