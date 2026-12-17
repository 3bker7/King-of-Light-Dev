// V3.87 — citizen visual identity: gender/age/profession are
// independent axes. A female farmer is a woman in a farmer uniform
// (scarf, no beard), never a bearded man; an elder woman is grey
// and scarfed, never bearded; published clothes (robe/accent/legs/
// shoes/skin/face/identity) round-trip exactly to the visitor.
// Run: bun tests/v387-people-identity-clothes-test.ts
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  citizenLook, visualIdentityForCitizen, displayRoleForIdentity,
  packCitizenIdentity, unpackCitizenIdentity,
  CITIZEN_PROFESSIONS,
} from '../src/game/citizenLook';
import {
  buildKingdomShape, kingdomShapeWire, sanitizeKingdomShape,
  citizenAppearance,
} from '../src/game/kingdomShape';
import { getCitizenRenderWardrobe } from '../src/game/wardrobe';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ' ' + d}`);
};

const THEME_OF: Record<string, ThemeId> = {
  farmer: 'farm', fisher: 'sea', miner: 'quarry',
  woodcutter: 'forest', baker: 'bakery', miller: 'mill',
  shopkeeper: 'shop', manager: 'clinic', police: 'palace',
};
const citizen = (over: Record<string, unknown> = {}) => ({
  id: 7, name: 'x', gender: 'f', birthMonth: -30, jobThemeId: 'farm',
  wealth: 200, wealthClass: 'rich',
  wardrobe: {
    outfits: [{ palette: 1, style: 2, band: 2, wear: 0, boughtMonth: 3 }],
    current: 0, shoes: { band: 2, wear: 0, boughtMonth: 3 },
  },
  ...over,
}) as never;

// ── Every gender × profession × age band ──────────────────────
{
  let combos = 0, beardViolations = 0, identityViolations = 0;
  for (const gender of ['m', 'f'] as const) {
    for (const age of [5, 13, 14, 30, 54, 55, 80]) {
      for (const prof of [null, ...CITIZEN_PROFESSIONS]) {
        for (let id = 1; id <= 12; id++) {
          combos++;
          const c = citizen({
            id, gender, birthMonth: -age,
            jobThemeId: prof ? THEME_OF[prof] : null,
          });
          const identity = visualIdentityForCitizen(c, 0);
          const look = citizenLook(id, identity);
          const adultMale = gender === 'm' && age >= 14;
          if (!adultMale && look.beard !== 0) beardViolations++;
          const app = citizenAppearance(c, 0, false);
          if (app.gender !== gender
            || app.ageBand !== identity.ageBand
            || app.profession !== identity.profession
            || app.look?.beard !== look.beard
            || app.role !== displayRoleForIdentity(identity)) {
            identityViolations++;
          }
          // Identity pack/unpack exact.
          const back = unpackCitizenIdentity(packCitizenIdentity(identity));
          if (JSON.stringify(back) !== JSON.stringify(identity)) {
            identityViolations++;
          }
        }
      }
    }
  }
  check(`all gender/profession/age combos (${combos}): beard only adult men`,
    beardViolations === 0, `violations=${beardViolations}`);
  check('appearance carries explicit gender/ageBand/profession + role',
    identityViolations === 0, `violations=${identityViolations}`);
}

// The reported defect, named: female farmer + elder woman.
{
  const farmer = citizenAppearance(citizen({}), 0, false);
  check('female farmer: role farmer, gender f, beard 0, uniform robe',
    farmer.role === 'farmer' && farmer.gender === 'f'
    && farmer.look?.beard === 0 && farmer.robe === 0x5c7a44);
  const elderWoman = citizenAppearance(
    citizen({ birthMonth: -70, jobThemeId: null }), 0, false);
  check('elder woman: elder + f + no beard + long hair under scarf',
    elderWoman.role === 'elder' && elderWoman.gender === 'f'
    && elderWoman.ageBand === 'elder'
    && elderWoman.look?.beard === 0 && elderWoman.look?.hairStyle === 2);
  const elderFarmer = citizenAppearance(
    citizen({ gender: 'm', birthMonth: -70 }), 0, false);
  check('elder male farmer keeps beard (adult man) + farmer uniform',
    elderFarmer.role === 'farmer' && elderFarmer.ageBand === 'elder'
    && (elderFarmer.look?.beard ?? 0) > 0 && elderFarmer.robe === 0x5c7a44);
  const childWorker = citizenAppearance(
    citizen({ gender: 'm', birthMonth: -9 }), 0, false);
  check('child with a job theme still renders as child, no beard/uniform',
    childWorker.role === 'child' && childWorker.profession === null
    && childWorker.look?.beard === 0 && childWorker.robe !== 0x5c7a44);
}

// ── Clothing cycle: uniform + class trim + owned civilian robe ─
{
  // Uniform professions wear the uniform; class trim rides accent
  // for EVERY role (rich gold / fallen grey), child included.
  for (const prof of CITIZEN_PROFESSIONS) {
    const rich = citizenAppearance(
      citizen({ jobThemeId: THEME_OF[prof], wealthClass: 'rich' }), 0, false);
    const fallen = citizenAppearance(citizen({
      jobThemeId: THEME_OF[prof], wealthClass: 'unemployed',
    }), 0, false);
    check(`${prof}: rich accent gold, fallen accent grey`,
      rich.accent === 0xd8ab3d && fallen.accent === 0x8f8a80,
      `rich=${rich.accent.toString(16)} fallen=${fallen.accent.toString(16)}`);
  }
  const miller = citizenAppearance(
    citizen({ gender: 'm', jobThemeId: 'mill' }), 0, false);
  check('miller wears a real uniform colour (not his civilian robe)',
    miller.robe === 0x8a6244);
  const millerPh = citizenAppearance(
    citizen({ gender: 'm', jobThemeId: 'mill' }), 0, true);
  check('pharaonic miller wears linen uniform + gold accent',
    millerPh.robe === 0xe9dcc0 && millerPh.accent === 0xd8ab3d);
  // Civilian robe = the outfit he actually owns; worn-out outfit
  // falls back to default dress (the cycle closes visually).
  const civilian = citizen({ jobThemeId: null });
  check('civilian robe = owned outfit colour',
    citizenAppearance(civilian, 0, false).robe
      === getCitizenRenderWardrobe(civilian).robeColor);
  const wornOut = citizen({
    jobThemeId: null,
    wardrobe: {
      outfits: [{ palette: 1, style: 2, band: 2, wear: 100, boughtMonth: 3 }],
      current: 0, shoes: { band: 2, wear: 100, boughtMonth: 3 },
    },
  });
  const wornApp = citizenAppearance(wornOut, 0, false);
  check('worn-out outfit + shoes: default dress, barefoot',
    wornApp.robe === getCitizenRenderWardrobe(wornOut).robeColor
    && wornApp.shoes === null);
  check('legs colour published (trousers are clothing too)',
    typeof citizenAppearance(civilian, 0, false).legs === 'number');
}

// ── Publish → visitor: exact round-trip, forged/old honesty ───
{
  const citizens = [
    citizen({ jobCubeId: 1, jobSlot: 0 }), // female farmer, standing seat
    citizen({ id: 8, gender: 'm', birthMonth: -70, jobThemeId: 'mill', jobCubeId: 2, jobSlot: 0 }),
    citizen({ id: 9, gender: 'f', birthMonth: -8, jobThemeId: null }),
    citizen({ id: 10, gender: 'm', birthMonth: -40, jobThemeId: null }),
  ];
  const seatCubes = [
    { id: 1, owner: 'player', row: 0, col: 0, themeId: 'farm', secondThemeId: null },
    { id: 2, owner: 'player', row: 0, col: 1, themeId: 'mill', secondThemeId: null },
  ] as never[];
  const shape = buildKingdomShape(seatCubes, 5000, {
    population: 4, citizens, totalMonths: 0,
  } as never);
  const wire = kingdomShapeWire(shape);
  check('wire still only cells/counts/updatedAt (rules-safe)',
    Object.keys(wire).sort().join(',') === 'cells,counts,updatedAt');
  const seen = sanitizeKingdomShape(wire).visual?.appearances ?? [];
  check('visitor receives exact published appearances',
    JSON.stringify(seen) === JSON.stringify(
      citizens.map((c) => citizenAppearance(c, 0, false, new Set([7, 8])))));
  check('visitor female farmer has no beard',
    seen[0]?.gender === 'f' && seen[0]?.look?.beard === 0);

  // Old publish (no identity sentinel): a profession role cannot
  // prove gender, so the face is declared unpublished — the old
  // possibly-bearded female farmer can never render again.
  const oldWire = JSON.parse(JSON.stringify(wire));
  for (let i = 0; i < 4; i++) delete oldWire.counts[`_d${i}`];
  const oldSeen = sanitizeKingdomShape(oldWire).visual?.appearances ?? [];
  check('old publish: profession/elder/child faces stripped, not guessed',
    oldSeen[0]?.look === undefined && oldSeen[1]?.look === undefined
    && oldSeen[2]?.look === undefined);
  check('old publish: unambiguous adult man keeps his face',
    oldSeen[3]?.look !== undefined && oldSeen[3]?.gender === 'm');

  // Pharaonic package + outfit style publish and round-trip too:
  // the visitor renders the OWNER's package, not his own setting.
  const phCitizens = citizens.map((c) => c);
  const phShape = buildKingdomShape(seatCubes, 6000, {
    population: 4, citizens: phCitizens, totalMonths: 0,
    visualSelection: { packageId: 'pharaonic', overrides: {} },
  } as never);
  const phSeen = sanitizeKingdomShape(
    kingdomShapeWire(phShape)).visual?.appearances ?? [];
  check('pharaonic appearances round-trip (linen/gold/identity/style)',
    JSON.stringify(phSeen) === JSON.stringify(
      phCitizens.map((c) => citizenAppearance(c, 0, true, new Set([7, 8]))))
    && phSeen.every((a) => a.pharaonic === true
      && typeof a.style === 'number'));

  // Forged identity/look mismatch (female + beard) is stripped.
  const forged = JSON.parse(JSON.stringify(wire));
  forged.counts._c0 += 2 * 128; // beard=2 on the female farmer
  const forgedSeen = sanitizeKingdomShape(forged).visual?.appearances ?? [];
  check('forged bearded-woman look stripped by sanitize',
    forgedSeen[0]?.look === undefined);
}

// ── Mesh: same builder owner/visitor, scarf/dress/no beard ────
{
  const mgr = new PeopleAgentsManager(null, true);
  const colours = (root: THREE.Object3D) => {
    const out: number[] = [];
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (m?.color) out.push(m.color.getHex());
      }
    });
    return out;
  };
  const meshCount = (root: THREE.Object3D) => {
    let n = 0;
    root.traverse((o) => { if ((o as THREE.Mesh).isMesh) n++; });
    return n;
  };
  const app = citizenAppearance(citizen({}), 0, false);
  const body = mgr.createNeighbourBody(app, 0);
  const cols = colours(body.root);
  check('visitor female farmer wears uniform+accent+legs+shoes exactly',
    [app.robe, app.accent, app.legs, app.shoes]
      .every((c) => c === null || c === undefined || cols.includes(c)));
  check('visitor body part count bounded (perf, touch)',
    meshCount(body.root) <= 24, `meshes=${meshCount(body.root)}`);

  // Perf: building 28 visitor bodies stays cheap and allocation-light.
  const apps = Array.from({ length: 28 }, (_, i) => citizenAppearance(
    citizen({ id: i + 1, gender: i % 2 ? 'f' : 'm' }), 0, false));
  for (const a of apps) mgr.createNeighbourBody(a, 0); // warm caches
  const t0 = performance.now();
  for (const a of apps) mgr.createNeighbourBody(a, 0);
  const ms = performance.now() - t0;
  check(`28 bodies built fast (${ms.toFixed(1)}ms < 250ms)`, ms < 250);
}

// ── Source gates: no role-derived gender anywhere in the path ─
{
  const look = readFileSync('src/game/citizenLook.ts', 'utf8');
  check('citizenLook takes explicit gender+ageBand, not a role string',
    look.includes('gender') && !look.includes("role: string"));
  const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
  check('no citizenLook(id, role) call sites remain',
    !/citizenLook\([^)]*\.role\)/.test(people)
    && !people.includes('citizenLook(citizen.id, agent.role)')
    && !people.includes('citizenLook(spec.citizen.id, spec.role)'));
  check('beard render gated on explicit adult-male identity',
    people.includes("identity?.gender === 'm'"));
  const app = readFileSync('src/App.tsx', 'utf8');
  check('republish effect watches citizens+totalMonths (clothes live)',
    app.includes('state.citizens, state.totalMonths'));
  const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
  check('version is V3.87 or later',
    /GAME_VERSION = 'V3\.(8[7-9]|[9]\d)'/.test(guard));
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
