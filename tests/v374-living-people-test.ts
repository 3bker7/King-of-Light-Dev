// V3.74 — living people: real faces (eyes/brows/nose/mouth), hair
// colour+style and beard hashed independently of skin, stature and
// build per citizen, class trim on belt/scarf. The look publishes
// with the appearance (_c sentinel) so a visit renders his real
// face; an old publish renders anatomy only, never a guessed beard.
// Run: bun tests/v374-living-people-test.ts
import { readFileSync } from 'node:fs';
import {
  citizenLook, packCitizenLook, unpackCitizenLook,
} from '../src/game/citizenLook';
import {
  buildKingdomShape, kingdomShapeWire, sanitizeKingdomShape,
} from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

// Determinism + skin compatibility with V3.48 publishing (id % 3).
check('look is deterministic', JSON.stringify(citizenLook(42, { gender: 'm', ageBand: 'adult' })) === JSON.stringify(citizenLook(42, { gender: 'm', ageBand: 'adult' })));
check('skin index stays id%3 (published tone unchanged)',
  [0, 1, 2, 3, 7, 100].every((id) => citizenLook(id, { gender: 'm', ageBand: 'adult' }).skinIdx === id % 3));

// Decorrelation: same skin tone must not mean same hair/beard.
{
  const sameSkin = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30].map((id) => citizenLook(id, { gender: 'm', ageBand: 'adult' }));
  check('same skin, varied hair colours', new Set(sameSkin.map((l) => l.hairIdx)).size >= 3);
  check('same skin, varied beards', new Set(sameSkin.map((l) => l.beard)).size >= 2);
  const crowd = Array.from({ length: 60 }, (_, i) => citizenLook(i + 1, { gender: 'm', ageBand: 'adult' }));
  check('crowd of 60 has many distinct faces',
    new Set(crowd.map((l) => `${l.skinIdx}/${l.hairIdx}/${l.hairStyle}/${l.beard}`)).size >= 25);
  check('stature and build vary within bounds',
    crowd.every((l) => l.heightScale >= 0.94 && l.heightScale <= 1.06
      && l.buildScale >= 0.92 && l.buildScale <= 1.12)
    && new Set(crowd.map((l) => l.heightScale)).size >= 8);
}
check('women and children never get beards',
  [1, 2, 3, 4, 5, 6, 7, 8].every((id) =>
    citizenLook(id, { gender: 'f', ageBand: 'adult' }).beard === 0
    && citizenLook(id, { gender: 'm', ageBand: 'child' }).beard === 0
    && citizenLook(id, { gender: 'f', ageBand: 'elder' }).beard === 0));
check('elder men mostly bearded',
  Array.from({ length: 20 }, (_, i) =>
    citizenLook(i + 1, { gender: 'm', ageBand: 'elder' }))
    .every((l) => l.beard > 0));

// Pack/unpack roundtrip + forged values rejected.
{
  let ok = true;
  for (let id = 1; id <= 200; id++) {
    for (const identity of [
      { gender: 'm', ageBand: 'adult' }, { gender: 'f', ageBand: 'adult' },
      { gender: 'm', ageBand: 'child' }, { gender: 'm', ageBand: 'elder' },
      { gender: 'f', ageBand: 'elder' },
    ] as const) {
      const look = citizenLook(id, identity);
      const back = unpackCitizenLook(packCitizenLook(look));
      if (JSON.stringify(back) !== JSON.stringify(look)) ok = false;
    }
  }
  check('pack/unpack roundtrip exact for 1000 looks', ok);
  check('absent/forged look rejected, not guessed',
    unpackCitizenLook(undefined) === null && unpackCitizenLook(0) === null
    && unpackCitizenLook(-5) === null && unpackCitizenLook('x') === null
    && unpackCitizenLook(1 + 3) === null); // skinIdx 3 impossible
}

// Publish -> wire -> sanitize keeps the real face; old publish has none.
{
  const citizen = {
    id: 7, birthMonth: -360, gender: 'm', jobThemeId: null,
    wealth: 200, wealthClass: 'rich',
    wardrobe: { outfits: [], current: -1, shoes: null },
  } as any;
  const shape = buildKingdomShape([], 123, {
    citizens: [citizen], totalMonths: 0, population: 1,
  });
  const wire = kingdomShapeWire(shape);
  check('wire carries only cells/counts/updatedAt',
    Object.keys(wire).sort().join(',') === 'cells,counts,updatedAt');
  check('look sentinel published', typeof (wire.counts as any)._c0 === 'number');
  const back = sanitizeKingdomShape(wire);
  const app = back.visual?.appearances?.[0];
  check('visitor receives his real look',
    JSON.stringify(app?.look) === JSON.stringify(citizenLook(7, { gender: 'm', ageBand: 'elder' })));
  const oldWire = JSON.parse(JSON.stringify(wire));
  delete oldWire.counts._c0;
  const oldBack = sanitizeKingdomShape(oldWire);
  check('old publish: clothes known, face honestly absent',
    !!oldBack.visual?.appearances?.[0]
    && oldBack.visual.appearances[0].look === undefined);
}

// Source gates: face paths + perf shape + no NoorBrain touch.
{
  const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
  check('face built in createAgentMesh via addFace', people.includes('this.addFace(bodyPivot, agentId, role, look, skinIdx, identity, pharaonic)'));
  check('touch face is one cached vertex-coloured mesh',
    people.includes('faceGeoCache') && people.includes("face.name = 'citizenFace'"));
  check('unpublished neighbour gets anatomy only (look null)',
    people.includes('appearance?.look ?'));
  check('class trim rides belt/scarf (zero extra parts)',
    people.includes('effectiveAccent ?? this.leatherMat')
    && people.includes('wardrobeAccentMaterial'));
  const app = readFileSync('src/App.tsx', 'utf8');
  check('banner declares unpublished faces', app.includes('visitingTruth.noticesAr') && readFileSync('src/game/kingdomShape.ts', 'utf8').includes('ملامح بعض المواطنين غير منشورة'));
  const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
  check('version is V3.74 or later', /GAME_VERSION = 'V3\.(7[4-9]|[8-9]\d)'/.test(guard));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
