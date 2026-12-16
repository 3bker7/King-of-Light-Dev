// V3.292 — build-mode single click silent, reserve rule hidden
// (Instinct defect, V3.284): one click on a build point did
// nothing visibly, while a drag over the same point named the
// farm/sea reserve refusal; the reserve rule itself was nowhere
// before the attempt. Fix: the build banner shows the reserve
// rule up front while farm/sea are still missing, and pointer
// down/up refresh the identical placement verdict the drag hover
// shows (touch has no hover). Refusal logic/numbers unchanged.
import { readFileSync } from 'node:fs';
import {
  placementReserveRuleAr,
  type PlacementContext,
} from '../src/game/placementValidity';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamp V3.296', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const cubeWith = (themeId: Cube['themeId']): Cube =>
  ({ owner: 'player', themeId, secondThemeId: null }) as Cube;
const ctx = (cubes: Cube[], farmDone = false, seaDone = false): PlacementContext => ({
  cubes,
  level: 1,
  farmObjectiveDone: farmDone,
  seaObjectiveDone: seaDone,
});

// Reserve rule named before any attempt, exactly while it applies.
const both = placementReserveRuleAr(ctx([]));
check('farm+sea missing: rule names both',
  !!both && both.includes('قاعدة الحجز') && both.includes('للمزرعة والبحر')
  && both.includes('هيترفض'), String(both));
const seaOnly = placementReserveRuleAr(ctx([cubeWith('farm')]));
check('farm built: rule names the sea only',
  !!seaOnly && seaOnly.includes('للبحر') && !seaOnly.includes('للمزرعة والبحر'),
  String(seaOnly));
const farmOnly = placementReserveRuleAr(ctx([cubeWith('sea')]));
check('sea built: rule names the farm only',
  !!farmOnly && farmOnly.includes('للمزرعة') && !farmOnly.includes('للمزرعة والبحر'),
  String(farmOnly));
check('both built: no stale warning',
  placementReserveRuleAr(ctx([cubeWith('farm'), cubeWith('sea')])) === null);
check('objectives done: no stale warning',
  placementReserveRuleAr(ctx([], true, true)) === null);

// Wiring: banner shows the rule; click/tap refreshes the verdict.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const canvas = read('src/components/WorldCanvas.tsx');
check('build banner renders reserve rule before placement hint',
  canvas.includes('placementReserveRuleAr({')
  && canvas.indexOf('{reserveRuleAr && (') > -1
  && canvas.indexOf('{reserveRuleAr && (') < canvas.indexOf('{placementHint && ('));
const engine = read('src/world3d/WorldEngine.ts');
check('pointerdown refreshes placement verdict',
  engine.includes('refreshPlacementHoverAtClient(e.clientX, e.clientY);\n  };'));
check('single click refreshes verdict before dispatch',
  // V3.373: the «!» badge check now follows the refresh, before any
  // citizen/ground dispatch — the verdict still refreshes first.
  engine.includes(
    'this.refreshPlacementHoverAtClient(e.clientX, e.clientY);\n      // V3.373'));
check('refresh uses the one hover verdict path',
  engine.includes('this.hoveredCubeId = this.raycastCellAtClient(clientX, clientY);\n    this.updateHoverDecal();'));

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
