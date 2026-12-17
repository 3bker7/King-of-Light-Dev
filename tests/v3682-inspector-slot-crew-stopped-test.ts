// V3.682: a degraded stopped building's card listed its registered
// seat holders under «العاملون هنا» and showed a crew skill factor,
// though the building works nothing and pays no wage (V3.611 law).
// The roster stays (names open profiles) but is named stopped, and
// no crew pace factor is shown while stopped.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as workerCounts from '../src/game/workerCounts';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.682', parseFloat(GAME_VERSION.slice(1)) >= 3.682, GAME_VERSION);

const label = (workerCounts as {
  slotCrewLabelAr?: (degraded: boolean) => string;
}).slotCrewLabelAr;
ok('slot crew label exists', typeof label === 'function');
ok('standing slot crew named working',
  label?.(false) === 'العاملون هنا', label?.(false));
ok('degraded slot crew named stopped',
  label?.(true) === 'شغلهم واقف صيانة هنا', label?.(true));

const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok('inspector roster heading reads degraded label',
  inspector.includes('slotCrewLabelAr(cube.degraded)'));
ok('inspector crew skill gated on standing building',
  /crewSkillFactor =\s*\n?\s*chainStatus && !cube\.degraded && slotWorkers\.length > 0/.test(inspector));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3682 inspector slot crew stopped: all ok');
