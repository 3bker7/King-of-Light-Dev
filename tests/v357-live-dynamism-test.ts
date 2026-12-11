// V3.57 — dynamism: every change in requests/grants/alerts reflects
// instantly in UI, advisor and badges with no manual refresh. All
// surfaces derive from the same live state; a pure signature proves
// a change is detectable the moment state changes.
// Run: bun tests/v357-live-dynamism-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { liveSignalSignature } from '../src/game/buildingAlerts';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh = createFreshGameState(5);
const base = { cubes: fresh.cubes, citizens: fresh.citizens, landRequests: [] as any[], gold: 500 };
const sig0 = liveSignalSignature(base as any);
check('signature stable for same state', liveSignalSignature(base as any) === sig0);
// New investment request -> signature changes instantly.
const req: any = { id: 'r1', citizenId: 1, cubeId: 10, price: 9, month: 1, businessThemeId: 'shop', signal: 'work', source: 'unemployment', reasonAr: 'x', selfContribution: 80, totalCost: 100, crewNeeded: 2, grantAsk: 55, reserveGold: 124, projectCost: 91, planTotal: 224 };
check('new request changes signature', liveSignalSignature({ ...base, landRequests: [req] } as any) !== sig0);
check('grant ask change changes signature', liveSignalSignature({ ...base, landRequests: [{ ...req, grantAsk: 56 }] } as any) !== liveSignalSignature({ ...base, landRequests: [req] } as any));
check('treasury change changes signature (grant affordability)', liveSignalSignature({ ...base, gold: 499 } as any) !== sig0);
// Building becomes unstaffed/degraded -> signature changes.
const cubes2 = fresh.cubes.map((c, i) => i === 0 ? { ...c, owner: 'player' as const, themeId: 'clinic' as const, degraded: true } : c);
check('degraded building changes signature', liveSignalSignature({ ...base, cubes: cubes2 } as any) !== sig0);
// Surfaces derive live (no stored copies / manual refresh):
{
  const top = read('src/components/TopBar.tsx');
  check('advisor badge includes pending land requests live', /advisorBadge = unreadFaxes \+ unreadDaily \+ state\.landRequests\.length/.test(top));
  const canvas = read('src/components/WorldCanvas.tsx');
  check('world sync effect depends on landRequests', /landRequests,\n    \]\);/.test(canvas));
  const adv = read('src/components/AdvisorOverlay.tsx');
  check('advisor derives requests from state each render', adv.includes('state.landRequests.map'));
  const insp = read('src/components/Inspector.tsx');
  check('inspector alert memoized on live state slices', insp.includes('useMemo') && insp.includes('deriveBuildingAlerts'));
  const eng = read('src/world3d/WorldEngine.ts');
  check('engine badge sync signature-gated on live alerts', eng.includes('syncAlertBadges') && eng.includes('lastAlertBadgeSignature'));
}
check('version is V3.57 or later', /V3\.(5[7-9]|[6-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
