// Noor Al-Shaab — world-placement fix harness (2026-12-05).
// Run: bun tests/world-placement-test.ts
//
// The owner's law (2026-12-05): everything stays connected, but every
// system gets its own standalone, beginner-easy home. This suite pins
// the placement facts that law produced:
//  - the genesis layout (palace, founding houses, and the Diamond &
//    Designs Store on its own cube BESIDE the palace) with ZERO
//    footprint overlaps and every doorstep in the open;
//  - the fresh-kingdom satisfaction anchor stays exactly 85;
//  - the store is crown-placed only: it cannot be player-built
//    anywhere, nothing can be built on its cube, and a forged save
//    cannot duplicate it or park it on neutral land;
//  - the designs tier derivation reads builder facts only (palace
//    designs are LEGENDARY, package restyles are EPIC, base designs
//    are the originals, and a building with no variant has no design).
import {
  createFreshGameState,
  createInitialCubes,
  gameReducer,
} from '../repo/src/game/gameState';
import {
  STARTING_PALACE_COL,
  STARTING_PALACE_ROW,
  STARTING_SHOP_COL,
  STARTING_SHOP_ROW,
  THEMES,
} from '../repo/src/game/constants';
import {
  canPlaceThemeOnCube,
  sanitizeCubesOnHydrate,
} from '../repo/src/game/production';
import {
  getBuildingAnchors,
  getBuildingFootprintRect,
  isPointOverWater,
} from '../repo/src/world3d/anchors';
import {
  auditDoorReachability,
  buildStreetGrid,
  collectBuildingDoors,
  isCorridorPinchPoint,
  isSegmentClear,
  validatePlacementClearance,
} from '../repo/src/world3d/streetPathing';
import { cellToWorldCenter } from '../repo/src/world3d/worldMath';
import {
  getDesignTier,
  THEME_PACKAGES,
} from '../repo/src/game/themePackages';
import type { Cube } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const now = 1700000000000;
const cubes = createInitialCubes(now);
const byId = (id: number) => cubes[id];

// ── Genesis layout ──────────────────────────────────────────────────
const palaceCube = byId(STARTING_PALACE_ROW * 12 + STARTING_PALACE_COL);
const shopCube = byId(STARTING_SHOP_ROW * 12 + STARTING_SHOP_COL);
check('palace stands at its genesis cube', palaceCube.themeId === 'palace');
// Site selection BY PROPERTY (coordinator ruling on owner decision 124:
// ready buildings are placed by suitability, never hard-coded to one
// fixed cube — the original cube-143 site was superseded by the owner
// himself after fix round 1 measured it strangling the founding house).
// This check re-audits the chosen site against every property that
// selected it, so any future genesis change must re-earn the site:
//   · owned at genesis, beside the palace;
//   · lawful for a full building under the clearance law;
//   · the founding house's dwell ring keeps its baseline lawful count
//     on both slots (the shop is in no doorstep approach / dwell ring);
//   · door-network reachability preserved: no unreachable door, a
//     farm (transit-legal field) stays lawful on every remaining
//     owned genesis cube, and any sea/full-building refusal on a
//     remaining cube is the door-protection law itself at work
//     ('seals-existing-door') — never a door the shop stranded.
const dwellLawful = (set: Cube[], houseId: number, slot: number): number => {
  const grid = buildStreetGrid(set, []);
  const door = collectBuildingDoors(set, [], grid).find(
    (d) => d.cubeId === houseId && d.slot === slot
  );
  if (!door) return -1;
  let lawful = 0;
  for (let k = 0; k < 12; k++) {
    const ang = (k * Math.PI) / 6;
    const cx = door.doorstep.x + Math.cos(ang) * 0.95;
    const cz = door.doorstep.z + Math.sin(ang) * 0.95;
    if (isPointOverWater(cx, cz, [])) continue;
    if (isCorridorPinchPoint(grid, cx, cz)) continue;
    if (!isSegmentClear(grid, door.doorstep.x, door.doorstep.z, cx, cz, houseId))
      continue;
    lawful++;
  }
  return lawful;
};
const houseCube = cubes.find((c) => c.themeId === 'house') as Cube;
const shopLessCubes = cubes.map((c) =>
  c.themeId === 'diamond_shop' ? { ...c, themeId: null, builtAt: null } : c
);
const siteAudit = {
  besidePalace:
    Math.max(
      Math.abs(STARTING_SHOP_ROW - STARTING_PALACE_ROW),
      Math.abs(STARTING_SHOP_COL - STARTING_PALACE_COL)
    ) === 1,
  clearance: validatePlacementClearance(
    shopLessCubes,
    [],
    STARTING_SHOP_ROW,
    STARTING_SHOP_COL,
    'diamond_shop',
    0
  ),
  dwell0: dwellLawful(cubes, houseCube.id, 0),
  dwell0Base: dwellLawful(shopLessCubes, houseCube.id, 0),
  dwell1: dwellLawful(cubes, houseCube.id, 1),
  dwell1Base: dwellLawful(shopLessCubes, houseCube.id, 1),
  unreachable: auditDoorReachability(cubes, []).unreachable.length,
  farmRefused: cubes
    .filter(
      (c) =>
        c.owner === 'player' && c.themeId === null && !c.isRocky && c.id !== shopCube.id
    )
    .filter(
      (c) => !validatePlacementClearance(cubes, [], c.row, c.col, 'farm', 0).ok
    )
    .map((c) => c.id),
  seaRefusalReasons: cubes
    .filter(
      (c) =>
        c.owner === 'player' && c.themeId === null && !c.isRocky && c.id !== shopCube.id
    )
    .map((c) => validatePlacementClearance(cubes, [], c.row, c.col, 'sea', 0))
    .filter((r) => !r.ok)
    .map((r) => (r.ok ? '' : r.reason)),
};
check(
  'diamond shop stands at genesis beside the palace on the audited site (owned, clearance-lawful, house dwell rings + door network at baseline)',
  shopCube.themeId === 'diamond_shop' &&
    shopCube.owner === 'player' &&
    siteAudit.besidePalace &&
    siteAudit.clearance.ok &&
    siteAudit.dwell0 === siteAudit.dwell0Base &&
    siteAudit.dwell1 === siteAudit.dwell1Base &&
    siteAudit.unreachable === 0 &&
    // Farm law (2026-12-07): a farm on the bridge cube 143 seals
    // the shop door like a sea/full building — exactly that cube.
    JSON.stringify(siteAudit.farmRefused) === JSON.stringify([143]) &&
    siteAudit.seaRefusalReasons.every((r) => r === 'seals-existing-door'),
  JSON.stringify(siteAudit)
);
check(
  'exactly one diamond shop exists at genesis',
  cubes.filter((c) => c.themeId === 'diamond_shop').length === 1
);
check(
  'the shop is a full-footprint, non-demolishable, category-less crown building',
  THEMES.diamond_shop.footprint === 'full' &&
    THEMES.diamond_shop.nonDemolishable === true &&
    THEMES.diamond_shop.category === null &&
    THEMES.diamond_shop.workers === 0
);

// ── Zero overlaps + doors in the open ───────────────────────────────
interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rects: Array<{ label: string; rect: Rect }> = [];
for (const cube of cubes) {
  const slots: Array<[0 | 1, string | null]> = [
    [0, cube.themeId],
    [1, cube.secondThemeId],
  ];
  for (const [slot, themeId] of slots) {
    if (!themeId) continue;
    const def = THEMES[themeId as keyof typeof THEMES];
    rects.push({
      label: `${themeId}@${cube.id}:${slot}`,
      rect: getBuildingFootprintRect(
        themeId as never,
        def.footprint,
        slot,
        cellToWorldCenter(cube.row, cube.col)
      ),
    });
  }
}
let overlapFound = '';
for (let i = 0; i < rects.length; i++) {
  for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i].rect;
    const b = rects[j].rect;
    const dx = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
    const dz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
    if (dx > 0 && dz > 0) overlapFound = `${rects[i].label} x ${rects[j].label}`;
  }
}
check('zero footprint overlaps at genesis', overlapFound === '', overlapFound);

let doorBlocked = '';
for (const cube of cubes) {
  const slots: Array<[0 | 1, string | null]> = [
    [0, cube.themeId],
    [1, cube.secondThemeId],
  ];
  for (const [slot, themeId] of slots) {
    if (!themeId) continue;
    const def = THEMES[themeId as keyof typeof THEMES];
    const anchors = getBuildingAnchors(
      themeId as never,
      def.footprint,
      slot,
      cellToWorldCenter(cube.row, cube.col),
      { cubes }
    );
    const d = anchors.doorstep;
    const inside = rects.find(
      (r) =>
        d.x >= r.rect.minX && d.x <= r.rect.maxX &&
        d.z >= r.rect.minZ && d.z <= r.rect.maxZ
    );
    if (inside) doorBlocked = `${themeId}@${cube.id} door inside ${inside.label}`;
  }
}
check('every genesis doorstep stands in the open', doorBlocked === '', doorBlocked);

// ── Anchor ──────────────────────────────────────────────────────────
const fresh = createFreshGameState(now);
check(
  'fresh kingdom satisfaction is exactly 85 with the shop standing',
  fresh.satisfaction === 85,
  `got ${fresh.satisfaction}`
);

// ── Crown-placed only ───────────────────────────────────────────────
const emptyOwned = cubes.find(
  (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
) as Cube;
check(
  'the diamond shop can never be player-built',
  canPlaceThemeOnCube(emptyOwned, 'diamond_shop', 2).valid === false
);
check(
  'nothing can be built on the shop cube (full footprint, occupied)',
  canPlaceThemeOnCube(shopCube, 'farm', 2).valid === false &&
    canPlaceThemeOnCube(shopCube, 'house', 2).valid === false
);
const demolishAttempt = gameReducer(fresh, {
  type: 'DEMOLISH_THEME',
  cubeId: shopCube.id,
  slot: 0,
});
check(
  'the shop cannot be demolished',
  demolishAttempt.cubes[shopCube.id].themeId === 'diamond_shop'
);

// ── Hydrate sanitizer: one shop, player-owned, slot 0 only ─────────
const forged = createInitialCubes(now).map((c) => ({ ...c }));
// A second forged shop on a neutral cube, and one in a second slot.
forged[50] = { ...forged[50], owner: 'neutral', themeId: 'diamond_shop' };
forged[131] = { ...forged[131], secondThemeId: 'diamond_shop' };
const cleaned = sanitizeCubesOnHydrate(forged, now);
check(
  'hydrate keeps exactly one diamond shop (the genesis one)',
  cleaned.filter((c) => c.themeId === 'diamond_shop').length === 1 &&
    cleaned[shopCube.id].themeId === 'diamond_shop',
  `found ${cleaned.filter((c) => c.themeId === 'diamond_shop').length}`
);
check(
  'hydrate strips a forged second-slot shop',
  cleaned[131].secondThemeId !== 'diamond_shop'
);

// ── Design tiers read builder facts only ────────────────────────────
check(
  'palace designs are LEGENDARY in both packages (light-ray remodels)',
  getDesignTier('base', 'palace') === 'legendary' &&
    getDesignTier('pharaonic', 'palace') === 'legendary'
);
check(
  'pharaonic restyles are EPIC (remodels without the ray rig)',
  getDesignTier('pharaonic', 'house') === 'epic' &&
    getDesignTier('pharaonic', 'mosque') === 'epic' &&
    getDesignTier('pharaonic', 'grand_market') === 'epic'
);
check(
  'base designs are the originals, not a rarity tier',
  getDesignTier('base', 'house') === 'original' &&
    getDesignTier('base', 'mosque') === 'original'
);
check(
  'a building with no variant in a package has no design there',
  getDesignTier('pharaonic', 'theater') === null &&
    THEME_PACKAGES.pharaonic.variants.theater === undefined
);

console.log(
  `\n==== WORLD PLACEMENT RESULT: ${pass} passed, ${fail} failed ====`
);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
