// V3.887 — the diamond-store showcase axes «حسب الحضارة» and
// «حسب المبنى» are on the player's face, but dynamic search
// returned nothing for either exact name (only the whole
// «متجر الماس» panel was indexed, V3.879). A player looking
// for designs by building or civilization found no way in.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const find = (q: string) => searchEverything(q)
  .find((r) => r.kind === 'menu');

const civ = find('حسب الحضارة');
check(civ?.kind === 'menu' && civ.menuId === 'designs-civilization'
  && civ.labelAr === 'حسب الحضارة',
  'search «حسب الحضارة» finds the civilization axis', JSON.stringify(civ));
check(!!civ && searchResultKey(civ) === 'menu-designs-civilization',
  'civilization result key is stable');

const bld = find('حسب المبنى');
check(bld?.kind === 'menu' && bld.menuId === 'designs-building'
  && bld.labelAr === 'حسب المبنى',
  'search «حسب المبنى» finds the building axis', JSON.stringify(bld));
check(!!bld && searchResultKey(bld) === 'menu-designs-building',
  'building result key is stable');

// Controls: the whole diamond store still answers its name.
check(find('متجر الماس')?.kind === 'menu',
  'control: «متجر الماس» still found');

// Press path: App opens the store on the asked axis, and the
// overlay honours the request (nonce so a repeat press lands).
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check(app.includes("menuId === 'designs-civilization'") && app.includes("openDesignsAxis('package')"),
  'App press opens store on civilization axis');
check(app.includes("menuId === 'designs-building'") && app.includes("openDesignsAxis('building')"),
  'App press opens store on building axis');
check(app.includes('openAxisRequest={designsAxisRequest}'),
  'App passes the axis request to the overlay');

const overlay = readFileSync(
  new URL('../src/components/DesignsStoreOverlay.tsx', import.meta.url), 'utf8');
check(overlay.includes('openAxisRequest') && overlay.includes('setAxis(openAxisRequest.axis)'),
  'overlay switches to the requested axis');

check(Number(GAME_VERSION.replace('V3.','')) >= 887, 'version at least V3.887', GAME_VERSION);

console.log(`\n==== V3.887 SEARCH DESIGNS TABS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
