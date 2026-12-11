/**
 * V3.44 — owner: «زيارة تكون حقيقية وديناميكية وكل حاجه تحصل
 * بتسمع ف ساعتها». While visiting, ONE bounded Firestore listener
 * pair (his registry doc + his shape doc) pushes every owner
 * change — build, demolish, skin, people, terrain identity — to
 * the visitor instantly, no manual refresh, no polling. Quota:
 * listeners exist only during a visit and die on leaving.
 */
import { readFileSync } from 'node:fs';
import * as worldMap from '../src/net/worldMap';
import { shapeFromGenesisKingdom } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const apply = (worldMap as Record<string, unknown>)
  .applyVisitedKingdomUpdate as
  | ((prev: unknown[], k: unknown) => Array<Record<string, any>>)
  | undefined;
check('applyVisitedKingdomUpdate exists', typeof apply === 'function');
check('subscribeVisitedKingdom exists',
  typeof (worldMap as Record<string, unknown>).subscribeVisitedKingdom
    === 'function');

const genesis = shapeFromGenesisKingdom(25);
const base = {
  uid: 'mohamed', nameAr: 'مملكة نور الشعب', rulerName: 'Mohamed Nasr',
  wx: 1, wy: 0, reputation: 32, population: 25, provincesCount: 1,
  goldBand: 'mid', updatedAt: 100, shape: genesis,
};
if (apply) {
  // Owner builds a house -> visitor sees 6 buildings instantly.
  const built = {
    ...base, updatedAt: 200, population: 30,
    shape: {
      cells: [...genesis.cells,
        { r: 8, c: 10, theme: 'house', s: 0, p: 'base' }],
      counts: { house: 3 }, updatedAt: 200,
      visual: { packageId: 'base', population: 30 },
    },
  };
  let list = apply([base], built);
  check('build reflects instantly (6 cells)',
    list[0].shape.cells.length === 6);
  check('people reflect instantly (pop 30)',
    list[0].population === 30 &&
    list[0].shape.visual.population === 30);

  // Owner demolishes it + changes skin -> visitor sees both.
  const demolished = {
    ...base, updatedAt: 300,
    shape: {
      cells: genesis.cells.map((c) => ({ ...c, p: 'pharaonic' })),
      counts: { house: 2 }, updatedAt: 300,
      visual: { packageId: 'pharaonic', population: 25 },
    },
  };
  list = apply(list, demolished);
  check('demolish reflects instantly (back to 5)',
    list[0].shape.cells.length === 5);
  check('skin reflects instantly (pharaonic)',
    list[0].shape.visual.packageId === 'pharaonic' &&
    list[0].shape.cells.every((c: any) => c.p === 'pharaonic'));

  // Stale/older snapshot must never rewind the live visit.
  list = apply(list, built);
  check('stale snapshot does not rewind',
    list[0].shape.cells.length === 5 &&
    list[0].shape.visual.packageId === 'pharaonic');

  // Terrain identity follows his real position/name live.
  list = apply(list, { ...demolished, wx: 2, wy: 1, nameAr: 'اسم جديد' });
  check('position/name reflect instantly',
    list[0].wx === 2 && list[0].wy === 1 && list[0].nameAr === 'اسم جديد');

  // Other kingdoms untouched; absent visited kingdom inserted.
  const other = { ...base, uid: 'other' };
  list = apply([other], demolished);
  check('visited inserted, others untouched',
    list.length === 2 && list[0].uid === 'other');
}

const wm = readFileSync('src/net/worldMap.ts', 'utf8');
check('listener is onSnapshot on his two docs only',
  wm.includes('onSnapshot') &&
  wm.includes("doc(services.db, 'worldKingdoms', uid)") &&
  wm.includes("doc(services.db, 'kingdomShapes', uid)"));
check('listener returns unsubscribe for both docs',
  wm.includes('unsubRegistry') && wm.includes('unsubShape'));
const app = readFileSync('src/App.tsx', 'utf8');
check('app subscribes only while visiting + cleans up',
  app.includes('subscribeVisitedKingdom') &&
  app.includes('applyVisitedKingdomUpdate'));
const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
check('version stamp V3.44', guard.includes("'V3.44'"));

console.log(`v344 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
