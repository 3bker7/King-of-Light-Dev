/**
 * V3.20/V3.33 — the public LIVE visual snapshot of a kingdom.
 * Owner 2026-12-11: kingdom 1 and kingdom 2 SEE each other for
 * real — his buildings, his terrain, his skins, his people moving
 * — never an illusion or a static picture, so skins sell by
 * psychological marketing. Privacy: visual data only (themes,
 * slots, skin package per building, herd kind, population count)
 * — never gold, warehouse, or citizen identities.
 *
 * Firestore live rules pin shape top-level keys to
 * cells/counts/updatedAt, so kingdom-level visual data rides as
 * sentinel entries inside counts (_pkg/_pop) and per-building
 * data inside each cell. sanitize extracts and strips them.
 */
import { STRINGS } from './strings';
import {
  buildingsCountAr, citizensCountAr, countedNounAr, fromThemAr,
} from './countNounAr';
import {
  DEFAULT_VISUAL_SELECTION,
  resolveBuildingPackage,
  resolveOutfitPaletteId,
  type PackageId,
  type VisualSelection,
} from './themePackages';
import type { Citizen, Cube, ThemeId } from './types';
import { sanitizeBridges, type Bridge } from './bridges';
import { getCitizenRenderWardrobe } from './wardrobe';
import { workingCitizenIds } from './workerCounts';
import {
  CITIZEN_SKIN_TONES,
  citizenLegColor,
  citizenLook,
  displayRoleForIdentity,
  lookFitsIdentity,
  packCitizenIdentity,
  packCitizenLook,
  unpackCitizenIdentity,
  unpackCitizenLook,
  visualIdentityForCitizen,
  type CitizenAgeBand,
  type CitizenGender,
  type CitizenLook,
  type CitizenProfession,
} from './citizenLook';
export type {
  CitizenAgeBand, CitizenGender, CitizenLook, CitizenProfession,
};

// V3.1723: counted forms after من/لـ take the oblique dual
// («من 2 مواطنين», «لـ2 مبنيين»); pasture/other-type counted
// forms for the visit notices. Display only.
const citizensObliqueAr = (n: number): string =>
  `${n} ${countedNounAr(n, {
    one: 'مواطن', two: 'مواطنين', few: 'مواطنين', many: 'مواطنًا',
  })}`;
const buildingsObliqueAr = (n: number): string =>
  `${n} ${countedNounAr(n, {
    one: 'مبنى', two: 'مبنيين', few: 'مبانٍ', many: 'مبنى',
  })}`;
const pasturesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, {
    one: 'مرعى', two: 'مرعيان', few: 'مراعٍ', many: 'مرعى',
  })}`;
const otherTypesCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, {
    one: 'نوع آخر', two: 'نوعان آخران',
    few: 'أنواع أخرى', many: 'نوعًا آخر',
  })}`;

export interface KingdomShapeCell {
  r: number;
  c: number;
  theme: ThemeId;
  /** Real slot inside the cube (0/1) — same placement as his own view. */
  s?: 0 | 1;
  /** His resolved skin package for this building. */
  p?: PackageId;
  /** Pasture herd kind. */
  a?: 'sheep' | 'cattle';
}
export interface KingdomShapeVisual {
  packageId: PackageId;
  population: number;
  /** V3.86: false/absent on old publishes without _pkg/_pop, so a
   *  default base/0 is never mistaken for owner-published truth. */
  packagePublished?: boolean;
  populationPublished?: boolean;
  /**
   * V3.48 (owner: «اللبس مش زي المملكه انا عاوز ع الوقاع الحقيقي
   * في نفس الوقت مش توليد حاجة تخمين»): the REAL appearance of
   * the owner's citizens as they render in his own kingdom —
   * robe/accent/skin/shoes colours + role, per citizen. Absent
   * on old publishes: declared unknown, never guessed.
   */
  appearances?: CitizenAppearance[];
  /** V3.86 truth: citizens offered by the owner before the declared
   *  performance cap; absent on old publishes (total then unknown). */
  appearanceTotal?: number;
  /** V3.86: declared visit-performance cap used by the publisher. */
  appearanceLimit?: number;
  /** V3.86: appearance records the wire claimed (_an), so a truncated
   *  or malformed old publish is declared incomplete, not silently
   *  treated as the whole published set. */
  appearanceExpected?: number;
}
export type CitizenAppearanceRole =
  | 'man' | 'woman' | 'child' | 'elder' | 'farmer' | 'fisher'
  | 'miner' | 'woodcutter' | 'baker' | 'miller' | 'shopkeeper'
  | 'manager' | 'police';
export interface CitizenAppearance {
  robe: number;
  accent: number;
  skin: number;
  shoes: number | null;
  /** Trouser colour exactly as the owner renders it (V3.87).
   *  Absent on old publishes — declared, never guessed. */
  legs?: number;
  role: CitizenAppearanceRole;
  /** V3.87 explicit identity axes, from the citizen's own record.
   *  Gender is NEVER derived from profession: a female farmer
   *  publishes gender 'f' + profession 'farmer'. Absent on old
   *  publishes, where only man/woman roles prove gender. */
  gender?: CitizenGender;
  ageBand?: CitizenAgeBand;
  profession?: CitizenProfession | null;
  /** Owner's outfit package at publish time — the visitor renders
   *  THIS package (linen/kohl/gold), not his own kingdom setting. */
  pharaonic?: boolean;
  /** Outfit style variant 0..2, rendered on belt/scarf/collar. */
  style?: number;
  /** V3.74 real face: hair colour/style, beard, stature. Absent on
   *  old publishes — visitor renders anatomy only, never guesses. */
  look?: CitizenLook;
}
export { CITIZEN_SKIN_TONES };
const APPEARANCE_ROLES: CitizenAppearanceRole[] = [
  'man', 'woman', 'child', 'elder', 'farmer', 'fisher', 'miner',
  'woodcutter', 'baker', 'miller', 'shopkeeper', 'manager', 'police',
];
/** Work-uniform garment colours exactly as the owner's view renders
 *  them (peopleAgents role materials + pharaonic linen palette). */
const ROLE_GARMENT: Record<string, { base: number; pharaonic: number }> = {
  farmer: { base: 0x5c7a44, pharaonic: 0xe6d7b4 },
  fisher: { base: 0x2f6d94, pharaonic: 0xdccfae },
  miner: { base: 0x6b635a, pharaonic: 0xd8c9a4 },
  woodcutter: { base: 0x7b502c, pharaonic: 0xe2d2ac },
  baker: { base: 0xeee2c4, pharaonic: 0xf7efdd },
  miller: { base: 0x8a6244, pharaonic: 0xe9dcc0 },
  shopkeeper: { base: 0xe3cca0, pharaonic: 0xefe0bc },
  manager: { base: 0x243b55, pharaonic: 0xf2e6c8 },
  elder: { base: 0xd5d0c4, pharaonic: 0xf5eedd },
  police: { base: 0x1d3557, pharaonic: 0x2c56a8 },
};
const PHARAONIC_MAN = [0xf2e8d5, 0xe9dcc0, 0xdfcfa8];
const PHARAONIC_WOMAN = [0xf5eedd, 0x2c56a8, 0xe8d9b8, 0xf0e2c4];
const PHARAONIC_CHILD = [0xf7efdd, 0xefe3c2, 0xe9d9ae, 0xf3e8ce];
const CHILD_MATS = [0xe8ab3d, 0x52a674, 0xd96b52, 0x4b93ba];
/** Professions whose work uniform replaces the civilian robe
 *  only when the citizen owns no outfit (V3.352: a bought outfit
 *  shows on every profession and on children, exactly as the
 *  owner's body renders it; shopkeeper/manager wear their own
 *  clothes + apron/collar). */
const UNIFORM_PROFESSIONS: ReadonlySet<string> = new Set([
  'farmer', 'fisher', 'miner', 'woodcutter', 'baker', 'miller',
  'police',
]);

/**
 * The exact clothes this citizen wears in his owner's kingdom right
 * now — same identity (gender/age/profession from his own record),
 * same pure wardrobe mapping, same role uniforms, same pharaonic
 * linen the owner view uses. No generation, no guessing: gender
 * comes from citizen.gender, never from the job.
 */
export function citizenAppearance(
  citizen: Citizen,
  totalMonths: number,
  pharaonic: boolean,
  workingIds?: ReadonlySet<number>,
): CitizenAppearance {
  const identity = visualIdentityForCitizen(citizen, totalMonths, workingIds);
  const role = displayRoleForIdentity(identity) as CitizenAppearanceRole;
  const render = getCitizenRenderWardrobe(citizen, workingIds);
  const variant = Math.abs(Math.trunc(citizen.id));
  let robe: number;
  // Class trim rides the belt (men/children) or scarf (women) for
  // EVERY role — uniform workers included (V3.87: it used to vanish
  // on uniform bodies). Pharaonic accent is the gold collar/scarf.
  const accent = pharaonic ? 0xd8ab3d : render.accentColor;
  if (pharaonic) {
    // Complete pharaonic package suppresses the wardrobe override in
    // the owner's view; linen palette by identity/variant is truth.
    robe = identity.profession
      ? ROLE_GARMENT[identity.profession].pharaonic
      : identity.ageBand === 'child'
        ? PHARAONIC_CHILD[variant % PHARAONIC_CHILD.length]
        : identity.ageBand === 'elder'
          ? ROLE_GARMENT.elder.pharaonic
          : identity.gender === 'f'
            ? PHARAONIC_WOMAN[variant % PHARAONIC_WOMAN.length]
            : PHARAONIC_MAN[variant % PHARAONIC_MAN.length];
  } else if (render.wearingOwnedOutfit) {
    // V3.352: the outfit he bought and wears is his published
    // robe on every role — uniform professions and children too.
    robe = render.robeColor;
  } else if (identity.ageBand === 'child') {
    robe = CHILD_MATS[variant % CHILD_MATS.length];
  } else if (identity.profession
    && UNIFORM_PROFESSIONS.has(identity.profession)) {
    robe = ROLE_GARMENT[identity.profession].base; // work uniform
  } else {
    robe = render.robeColor; // civilian default dress
  }
  const look = citizenLook(citizen.id, identity);
  return {
    robe, accent,
    skin: CITIZEN_SKIN_TONES[look.skinIdx],
    shoes: render.shoesColor,
    legs: citizenLegColor(citizen.id, pharaonic),
    role,
    gender: identity.gender,
    ageBand: identity.ageBand,
    profession: identity.profession,
    pharaonic,
    style: render.styleVariant % 3,
    look,
  };
}
export const MAX_PUBLISHED_APPEARANCES = 28;
/**
 * V3.45 — his REAL land, cell by cell (owner: «الارضية وتضاريس
 * اللاعب المجاور مش حقيقية»). Row bitmasks over the 12x12 grid:
 * owned = every player cube (empty bought land included — the
 * brick floor stands on ALL of it, not only building cells);
 * sea = owner-view water (bought sea + natural ready sea);
 * forest = natural forest cells. pattern = his identity terrain
 * pattern (seed % 20), the same one his own view renders.
 * partial = genesis fallback: founding land only, purchases
 * unknown and never invented until he publishes.
 */
export interface KingdomShapeLand {
  owned: number[];
  sea: number[];
  forest: number[];
  pattern: number | null;
  partial?: boolean;
  /** V3.86: every owned/sea/forest row mask was present on the wire.
   *  Missing rows are unknown land, never proof of empty land. */
  complete?: boolean;
}
export type KingdomShapeProvenance = 'published' | 'genesis-inferred';
export interface KingdomShape {
  cells: KingdomShapeCell[];
  counts: Partial<Record<ThemeId, number>>;
  /** V3.86: building counts exactly as published, kept separately
   *  from counts derived from positioned cells. A surplus means
   *  buildings exist whose original positions were not published. */
  publishedCounts?: Partial<Record<ThemeId, number>>;
  updatedAt: number;
  /** Client-side provenance only; never written to Firestore. */
  provenance?: KingdomShapeProvenance;
  /** V3.86: bridge records claimed by the wire (_brn). */
  bridgesExpected?: number;
  /** Parsed from counts sentinels; never written as a top-level key. */
  visual?: KingdomShapeVisual;
  /** V3.45: parsed from counts sentinels; never a top-level key. */
  land?: KingdomShapeLand;
  /** V3.53: his real bridges, parsed from counts sentinels. */
  bridges?: Bridge[];
}

const MAX_CELLS = 288; // 12x12 grid, two slots per cube
const VALID_THEMES = new Set(Object.keys(STRINGS.themes));

export function buildKingdomShape(
  cubes: readonly Pick<Cube, 'owner' | 'row' | 'col' | 'themeId' | 'secondThemeId' | 'pastureAnimal' | 'naturalFeature'>[] & readonly Cube[],
  now = Date.now(),
  opts?: { visualSelection?: VisualSelection; population?: number; terrainSeed?: number; citizens?: readonly Citizen[]; totalMonths?: number; bridges?: readonly Bridge[] }
): KingdomShape {
  const selection = opts?.visualSelection ?? DEFAULT_VISUAL_SELECTION;
  const cells: KingdomShapeCell[] = [];
  const counts: Record<string, number> = {};
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    const entries: Array<[ThemeId | null, 0 | 1]> = [
      [cube.themeId, 0],
      [cube.secondThemeId, 1],
    ];
    for (const [theme, slot] of entries) {
      if (!theme || cells.length >= MAX_CELLS) continue;
      const cell: KingdomShapeCell = {
        r: cube.row, c: cube.col, theme, s: slot,
        p: resolveBuildingPackage(selection, theme),
      };
      if (theme === 'pasture') cell.a = cube.pastureAnimal ?? 'sheep';
      cells.push(cell);
      counts[theme] = (counts[theme] ?? 0) + 1;
    }
  }
  // V3.45: publish his real land inside counts sentinels — live
  // Firestore rules pin shape keys to cells/counts/updatedAt and
  // counts is an unrestricted map, so this needs NO rules change
  // and old public clients simply ignore the unknown keys.
  const land: KingdomShapeLand = {
    owned: new Array(12).fill(0),
    sea: new Array(12).fill(0),
    forest: new Array(12).fill(0),
    pattern: typeof opts?.terrainSeed === 'number' && opts.terrainSeed
      ? ((Math.trunc(opts.terrainSeed) % 20) + 20) % 20 : null,
    complete: true,
  };
  for (const cube of cubes) {
    if (cube.row < 0 || cube.row > 11 || cube.col < 0 || cube.col > 11) continue;
    const bit = 1 << cube.col;
    if (cube.owner === 'player') land.owned[cube.row] |= bit;
    // V3.575: both slots — a second-slot sea and a built forest are
    // his real land too; the visitor's terrain must not drop them.
    if ((cube.owner === 'player'
        && (cube.themeId === 'sea' || cube.secondThemeId === 'sea'))
      || (cube.naturalFeature === 'sea' && cube.owner !== 'player'))
      land.sea[cube.row] |= bit;
    if (cube.naturalFeature === 'forest'
      || (cube.owner === 'player'
        && (cube.themeId === 'forest' || cube.secondThemeId === 'forest')))
      land.forest[cube.row] |= bit;
  }
  for (let r = 0; r < 12; r++) {
    counts[`_o${r}`] = land.owned[r];
    counts[`_s${r}`] = land.sea[r];
    counts[`_f${r}`] = land.forest[r];
  }
  counts._pat = land.pattern === null ? 0 : land.pattern + 1;
  counts._pkg = selection.packageId === 'pharaonic' ? 1 : 0;
  counts._pop = Math.max(0, Math.min(100000, Math.floor(opts?.population ?? 0)));
  // V3.48: real citizen clothes in counts sentinels (rules-safe).
  // _a{i} = robe + accent*2^24 (exact < 2^48); _b{i} packs skin
  // index, role index and shoes colour+1 (0 = barefoot).
  const pharaonic = resolveOutfitPaletteId(selection) === 'pharaonic_linen';
  // V3.650: published profession reads working seats only — a
  // stopped/demolished/repurposed workplace publishes no uniform.
  const publishedWorking = workingCitizenIds(cubes as readonly Cube[], opts?.citizens ?? [], opts?.totalMonths ?? 0);
  const appearances = (opts?.citizens ?? [])
    .slice(0, MAX_PUBLISHED_APPEARANCES)
    .map((c) => citizenAppearance(c, opts?.totalMonths ?? 0, pharaonic, publishedWorking));
  if (opts?.citizens) {
    counts._an = appearances.length;
    counts._at = Math.max(0, Math.min(100000, opts.citizens.length));
    counts._al = MAX_PUBLISHED_APPEARANCES;
    appearances.forEach((a, i) => {
      counts[`_a${i}`] = a.robe + a.accent * 16777216;
      const skinIdx = Math.max(0, CITIZEN_SKIN_TONES.indexOf(a.skin as never));
      counts[`_b${i}`] = skinIdx
        + APPEARANCE_ROLES.indexOf(a.role) * 4
        + ((a.shoes === null ? 0 : a.shoes + 1)) * 64;
      // V3.74: his real face rides its own sentinel; old clients
      // ignore it, old publishes lack it (declared, not guessed).
      if (a.look) counts[`_c${i}`] = packCitizenLook(a.look);
      // V3.87: explicit gender/age/profession + trouser colour, so
      // the visitor never has to infer gender from the job.
      if (a.gender && a.ageBand) {
        counts[`_d${i}`] = packCitizenIdentity({
          gender: a.gender, ageBand: a.ageBand,
          profession: a.profession ?? null,
        });
      }
      if (typeof a.legs === 'number') counts[`_e${i}`] = a.legs + 1;
      if (a.pharaonic) counts[`_h${i}`] = 1; // V3.201: _f is forest rows; collision corrupted both
      if (typeof a.style === 'number') counts[`_g${i}`] = (a.style % 3) + 1;
    });
  }
  // V3.53: bridges in counts sentinels (rules-safe, old clients
  // ignore): _brn count, _br{i} = row + col*12 + dir*144 + kind*288.
  const bridges = sanitizeBridges(opts?.bridges ? [...opts.bridges] : []);
  if (opts?.bridges) {
    counts._brn = bridges.length;
    bridges.forEach((b, i) => {
      counts[`_br${i}`] = b.row + b.col * 12
        + (b.dir === 'S' ? 144 : 0) + (b.kind === 'stone' ? 288 : 0);
    });
  }
  return {
    cells,
    counts: counts as Partial<Record<ThemeId, number>>,
    ...(opts?.bridges ? { bridges, bridgesExpected: bridges.length } : {}),
    publishedCounts: Object.fromEntries(
      Object.entries(counts).filter(([theme]) => VALID_THEMES.has(theme)),
    ) as Partial<Record<ThemeId, number>>,
    updatedAt: Math.trunc(now),
    provenance: 'published',
    visual: {
      packageId: selection.packageId, population: counts._pop,
      packagePublished: true, populationPublished: true,
      ...(opts?.citizens ? {
        appearances,
        appearanceTotal: counts._at,
        appearanceLimit: MAX_PUBLISHED_APPEARANCES,
        appearanceExpected: appearances.length,
      } : {}),
    },
    land,
  };
}

/** Rules-safe wire form: only cells/counts/updatedAt leave the client. */
export function kingdomShapeWire(shape: KingdomShape): {
  cells: KingdomShapeCell[];
  counts: Partial<Record<ThemeId, number>>;
  updatedAt: number;
} {
  return { cells: shape.cells, counts: shape.counts, updatedAt: shape.updatedAt };
}

export function sanitizeKingdomShape(raw: unknown): KingdomShape {
  const out: KingdomShape = { cells: [], counts: {}, updatedAt: 0 };
  if (!raw || typeof raw !== 'object') return out;
  out.provenance = 'published';
  const rec = raw as Record<string, unknown>;
  const rawCells = Array.isArray(rec.cells) ? rec.cells : [];
  // V3.43: one building per physical slot. A duplicated house cell
  // in a published shape rendered a 6th building (3 red houses)
  // while counts announced 5 — dedupe here so rendered == announced.
  const seenSlots = new Set<string>();
  for (const cell of rawCells) {
    if (out.cells.length >= MAX_CELLS) break;
    if (!cell || typeof cell !== 'object') continue;
    const { r, c, theme, s, p, a } = cell as Record<string, unknown>;
    if (
      typeof r !== 'number' || typeof c !== 'number' ||
      !Number.isInteger(r) || !Number.isInteger(c) ||
      r < 0 || r > 11 || c < 0 || c > 11 ||
      typeof theme !== 'string' || !VALID_THEMES.has(theme)
    ) continue;
    const t = theme as ThemeId;
    const slotKey = (s === 0 || s === 1)
      ? `${r},${c},${s}` : `${r},${c},-,${t}`;
    if (seenSlots.has(slotKey)) continue;
    seenSlots.add(slotKey);
    const clean: KingdomShapeCell = { r, c, theme: t };
    if (s === 0 || s === 1) clean.s = s;
    if (p === 'base' || p === 'pharaonic') clean.p = p;
    if (a === 'sheep' || a === 'cattle') clean.a = a;
    out.cells.push(clean);
    out.counts[t] = (out.counts[t] ?? 0) + 1;
  }
  const rawCounts = (rec.counts && typeof rec.counts === 'object')
    ? rec.counts as Record<string, unknown> : {};
  // V3.86: keep the owner's published counts separately from the
  // positioned cells. Counts prove types/numbers only; they never
  // prove an original position and must not be turned into cells.
  const publishedCounts: Partial<Record<ThemeId, number>> = {};
  for (const [theme, n] of Object.entries(rawCounts)) {
    if (!VALID_THEMES.has(theme)) continue;
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) continue;
    publishedCounts[theme as ThemeId] =
      Math.min(MAX_CELLS, Math.floor(n));
  }
  if (Object.keys(publishedCounts).length) {
    out.publishedCounts = publishedCounts;
  }
  if (out.cells.length === 0) out.counts = { ...publishedCounts };
  // V3.45: land sentinels. Absent (old publish) => no land; the
  // visitor declares that instead of inventing his floor.
  const landPrefixes = ['_o', '_s', '_f'] as const;
  const hasLandSentinel = '_pat' in rawCounts || landPrefixes.some(
    (prefix) => Array.from({ length: 12 }, (_, r) => r)
      .some((r) => `${prefix}${r}` in rawCounts),
  );
  if (hasLandSentinel) {
    const mask = (prefix: string) => Array.from({ length: 12 }, (_, r) => {
      const v = rawCounts[`${prefix}${r}`];
      return typeof v === 'number' && Number.isFinite(v)
        ? Math.trunc(v) & 0xfff : 0;
    });
    const complete = landPrefixes.every((prefix) =>
      Array.from({ length: 12 }, (_, r) => rawCounts[`${prefix}${r}`])
        .every((v) => typeof v === 'number' && Number.isFinite(v)));
    const pat = rawCounts._pat;
    out.land = {
      owned: mask('_o'), sea: mask('_s'), forest: mask('_f'),
      pattern: typeof pat === 'number' && pat >= 1 && pat <= 20
        ? Math.trunc(pat) - 1 : null,
      complete,
      partial: !complete,
    };
  }
  out.visual = {
    packageId: rawCounts._pkg === 1 ? 'pharaonic' : 'base',
    packagePublished: rawCounts._pkg === 0 || rawCounts._pkg === 1,
    population: typeof rawCounts._pop === 'number' && Number.isFinite(rawCounts._pop)
      ? Math.max(0, Math.min(100000, Math.floor(rawCounts._pop))) : 0,
    populationPublished:
      typeof rawCounts._pop === 'number' && Number.isFinite(rawCounts._pop),
  };
  // V3.48: real citizen appearances. Absent (old publish) stays
  // absent — the visitor declares it, never invents clothes.
  if (typeof rawCounts._an === 'number' && Number.isFinite(rawCounts._an)) {
    const n = Math.max(0, Math.min(MAX_PUBLISHED_APPEARANCES, Math.floor(rawCounts._an)));
    const appearances: CitizenAppearance[] = [];
    for (let i = 0; i < n; i++) {
      const a = rawCounts[`_a${i}`];
      const b = rawCounts[`_b${i}`];
      if (typeof a !== 'number' || !Number.isFinite(a) || a < 0
        || a >= 281474976710656
        || typeof b !== 'number' || !Number.isFinite(b) || b < 0) break;
      const packed = Math.floor(a);
      const meta = Math.floor(b);
      const skinIdx = meta % 4;
      const roleIdx = Math.floor(meta / 4) % 16;
      const shoesPacked = Math.floor(meta / 64);
      if (skinIdx >= CITIZEN_SKIN_TONES.length
        || roleIdx >= APPEARANCE_ROLES.length
        || shoesPacked > 16777216) break;
      const role = APPEARANCE_ROLES[roleIdx] ?? 'man';
      let look = unpackCitizenLook(rawCounts[`_c${i}`]);
      let identity = unpackCitizenIdentity(rawCounts[`_d${i}`]);
      // Identity must agree with the published role; a forged or
      // inconsistent pair proves nothing, so the face is dropped.
      if (identity && displayRoleForIdentity(identity) !== role) {
        identity = null;
      }
      if (!identity && (role === 'man' || role === 'woman')) {
        // Old publish: only these two roles prove gender+adult.
        // Profession/elder/child roles cannot prove gender (the old
        // bearded-female-farmer bug), so their faces stay declared
        // unpublished until the owner republishes with identity.
        identity = {
          gender: role === 'woman' ? 'f' : 'm',
          ageBand: 'adult', profession: null,
        };
      }
      if (look && (!identity || !lookFitsIdentity(look, identity))) {
        look = null; // e.g. a forged beard on a published woman
      }
      const legsPacked = rawCounts[`_e${i}`];
      const legs = typeof legsPacked === 'number'
        && Number.isFinite(legsPacked) && legsPacked >= 1
        && legsPacked <= 16777216
        ? Math.floor(legsPacked) - 1 : undefined;
      appearances.push({
        robe: packed % 16777216,
        accent: Math.floor(packed / 16777216) % 16777216,
        skin: CITIZEN_SKIN_TONES[skinIdx],
        shoes: shoesPacked === 0 ? null : shoesPacked - 1,
        ...(legs !== undefined ? { legs } : {}),
        role,
        ...(identity ? {
          gender: identity.gender,
          ageBand: identity.ageBand,
          profession: identity.profession,
        } : {}),
        ...(identity ? { pharaonic: rawCounts[`_h${i}`] === 1 } : {}),
        ...(typeof rawCounts[`_g${i}`] === 'number'
          && (rawCounts[`_g${i}`] as number) >= 1
          && (rawCounts[`_g${i}`] as number) <= 3
          ? { style: Math.floor(rawCounts[`_g${i}`] as number) - 1 } : {}),
        ...(look ? { look } : {}),
      });
    }
    // Keep the valid published prefix; visitTruth declares the gap
    // when it is shorter than the claimed _an record count.
    out.visual.appearances = appearances;
    out.visual.appearanceExpected = n;
    if (typeof rawCounts._at === 'number' && Number.isFinite(rawCounts._at)) {
      out.visual.appearanceTotal =
        Math.max(0, Math.min(100000, Math.floor(rawCounts._at)));
    }
    if (typeof rawCounts._al === 'number' && Number.isFinite(rawCounts._al)) {
      out.visual.appearanceLimit =
        Math.max(1, Math.min(1000, Math.floor(rawCounts._al)));
    }
  }
  // V3.53: bridges from sentinels; absent = none published.
  if (typeof rawCounts._brn === 'number' && Number.isFinite(rawCounts._brn)) {
    const n = Math.max(0, Math.min(24, Math.floor(rawCounts._brn)));
    const list: Bridge[] = [];
    for (let i = 0; i < n; i++) {
      const v = rawCounts[`_br${i}`];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) break;
      const packed = Math.floor(v);
      list.push({
        id: i + 1,
        row: packed % 12,
        col: Math.floor(packed / 12) % 12,
        dir: Math.floor(packed / 144) % 2 ? 'S' : 'E',
        kind: Math.floor(packed / 288) % 2 ? 'stone' : 'wooden',
      });
    }
    out.bridges = sanitizeBridges(list);
    out.bridgesExpected = n;
  }
  out.updatedAt =
    typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt)
      ? Math.trunc(rec.updatedAt)
      : 0;
  return out;
}

/**
 * V3.86 visit-truth law. Published counts prove building types and
 * numbers only. They do NOT prove original positions, so this
 * compatibility entry point deliberately returns the shape unchanged:
 * no spiral, ring, centre placement, or other generated layout may
 * be drawn as the owner's kingdom. Exact cells are the only source
 * of original building positions; genesis cells are labelled
 * inferred; counts-only buildings stay unpositioned and declared.
 */
export function shapeFromPublishedCounts(shape: KingdomShape): KingdomShape {
  return shape;
}

function publishedBuildingTotal(
  shape: KingdomShape | null | undefined,
): number | null {
  const counts = shape?.publishedCounts;
  if (!counts || !Object.keys(counts).length) return null;
  return Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
}

/** Any owner-published evidence at all (as opposed to genesis). */
export function hasPublishedKingdomShapeData(
  shape: KingdomShape | null | undefined,
): boolean {
  if (!shape || shape.provenance === 'genesis-inferred') return false;
  return shape.cells.length > 0
    || publishedBuildingTotal(shape) !== null
    || !!shape.land
    || shape.visual?.appearances !== undefined
    || shape.bridges !== undefined
    || shape.updatedAt > 0;
}

function shapeEvidenceScore(shape: KingdomShape): number {
  return (shape.cells.length ? 16 : 0)
    + (publishedBuildingTotal(shape) !== null ? 8 : 0)
    + (shape.land?.complete ? 4 : shape.land ? 2 : 0)
    + (shape.visual?.appearances !== undefined ? 2 : 0)
    + (shape.bridges !== undefined ? 1 : 0);
}

/**
 * Newest owner publish wins across embedded registry + legacy doc.
 * A newer counts-only publish therefore replaces older exact cells:
 * presenting stale positions as current would be invention. On an
 * exact timestamp tie, the shape carrying more published evidence
 * wins. Genesis inference is used only when neither source has an
 * owner publish.
 */
export function pickNewerKingdomShape(
  a: KingdomShape | null | undefined,
  b: KingdomShape | null | undefined
): KingdomShape | null {
  const cand = [a, b].filter((s): s is KingdomShape => !!s);
  if (!cand.length) return null;
  const published = cand.filter(hasPublishedKingdomShapeData);
  const pool = published.length ? published : cand;
  return pool.reduce((best, s) => {
    if (s.updatedAt !== best.updatedAt) {
      return s.updatedAt > best.updatedAt ? s : best;
    }
    return shapeEvidenceScore(s) > shapeEvidenceScore(best) ? s : best;
  }, pool[0]);
}

/**
 * A kingdom whose owner has not yet entered a shape-publishing
 * build has no published shape. The founding layout is a system
 * inference, not owner-published current truth: it may be shown
 * only with that label, and any owner publish replaces it whole.
 */
export function shapeFromGenesisKingdom(population: number): KingdomShape {
  const cells: KingdomShapeCell[] = [
    { r: 10, c: 10, theme: 'palace', s: 0, p: 'base' },
    { r: 10, c: 11, theme: 'house', s: 0, p: 'base' },
    { r: 10, c: 11, theme: 'house', s: 1, p: 'base' },
    { r: 9, c: 10, theme: 'diamond_shop', s: 0, p: 'base' },
    { r: 9, c: 11, theme: 'signal_tower', s: 0, p: 'base' },
    // AUD-21 founding viability buildings (createInitialCubes).
    { r: 9, c: 9, theme: 'farm', s: 0, p: 'base' },
    { r: 10, c: 9, theme: 'shop', s: 0, p: 'base' },
    { r: 11, c: 9, theme: 'house', s: 0, p: 'base' },
    { r: 11, c: 9, theme: 'house', s: 1, p: 'base' },
    { r: 11, c: 10, theme: 'well', s: 0, p: 'base' },
  ];
  const counts: Partial<Record<ThemeId, number>> = {};
  for (const cell of cells) counts[cell.theme] = (counts[cell.theme] ?? 0) + 1;
  const pop = Math.max(0, Math.min(100000, Math.floor(population || 0)));
  const owned = new Array(12).fill(0);
  owned[9] = owned[10] = owned[11] = 7 << 9;
  return {
    cells,
    counts,
    updatedAt: 0,
    provenance: 'genesis-inferred',
    visual: {
      packageId: 'base', population: pop,
      packagePublished: false, populationPublished: false,
    },
    land: {
      owned,
      sea: new Array(12).fill(0),
      forest: new Array(12).fill(0),
      pattern: null,
      partial: true,
      complete: false,
    },
  };
}

export type VisitTruthState =
  | 'published' | 'inferred' | 'unpublished' | 'partial';

export interface VisitTruth {
  provenance: KingdomShapeProvenance | 'unpublished';
  buildings: VisitTruthState;
  buildingPositions: VisitTruthState;
  land: VisitTruthState;
  peopleCount: VisitTruthState;
  clothes: VisitTruthState;
  faces: VisitTruthState;
  bridges: VisitTruthState;
  /** Visitor walking is a declared simulation, never the owner's
   *  live citizen coordinates; unpublished when nobody is
   *  displayed to walk (V3.2820). */
  movement: 'inferred' | 'unpublished';
  population: number;
  displayedPeople: number;
  publishedAppearances: number;
  appearanceTotal: number | null;
  positionedBuildings: number;
  publishedBuildingTotal: number | null;
  unpositionedBuildings: number;
  noticesAr: string[];
}

function shapeCanPlacePeople(shape: KingdomShape | null | undefined): boolean {
  if (!shape) return false;
  if (shape.cells.some((cell) => cell.theme !== 'sea')) return true;
  if (!shape.land) return false;
  return shape.land.owned.some((owned, r) =>
    (owned & ~(shape.land!.sea[r] ?? 0) & 0xfff) !== 0);
}

/** The one displayed-people law shared by banner and renderer. */
export function visitDisplayedPeopleCount(
  shape: KingdomShape | null | undefined,
  population: number,
): number {
  if (!shapeCanPlacePeople(shape)) return 0;
  return Math.min(
    Math.max(0, Math.floor(population || 0)),
    MAX_PUBLISHED_APPEARANCES,
  );
}

export function visitTruth(
  shape: KingdomShape | null | undefined,
  opts?: {
    registryPopulation?: number;
    registryUpdatedAt?: number;
    patternPublished?: boolean;
  },
): VisitTruth {
  const genesis = shape?.provenance === 'genesis-inferred';
  const published = hasPublishedKingdomShapeData(shape);
  const registryPopulation = Math.max(
    0, Math.floor(opts?.registryPopulation ?? 0));
  const shapePopulation = shape?.visual?.populationPublished
    ? Math.max(0, Math.floor(shape.visual.population || 0)) : null;
  const population = shapePopulation !== null && published
    && (opts?.registryUpdatedAt === undefined
      || (shape?.updatedAt ?? 0) >= opts.registryUpdatedAt)
    ? shapePopulation
    : registryPopulation;
  const displayedPeople = visitDisplayedPeopleCount(shape, population);
  const appearances = shape?.visual?.appearances;
  const publishedAppearances = appearances?.length ?? 0;
  const appearanceTotal = shape?.visual?.appearanceTotal
    ?? (appearances ? Math.max(population, publishedAppearances) : null);
  const buildingTotal = publishedBuildingTotal(shape);
  const positionedBuildings = shape?.cells.length ?? 0;
  const unpositionedBuildings = buildingTotal === null
    ? 0 : Math.max(0, buildingTotal - positionedBuildings);
  const missingSlots = shape?.cells.filter((cell) =>
    cell.theme !== 'sea' && cell.s === undefined).length ?? 0;
  const missingPackages = shape?.cells.filter((cell) =>
    cell.theme !== 'sea' && cell.p === undefined).length ?? 0;
  const missingHerds = shape?.cells.filter((cell) =>
    cell.theme === 'pasture' && cell.a === undefined).length ?? 0;

  const buildings: VisitTruthState = genesis
    ? 'inferred'
    : positionedBuildings > 0
      ? unpositionedBuildings > 0 ? 'partial' : 'published'
      : buildingTotal !== null ? 'published' : 'unpublished';
  const buildingPositions: VisitTruthState = genesis
    ? 'inferred'
    : positionedBuildings > 0
      ? unpositionedBuildings > 0 || missingSlots > 0
        ? 'partial' : 'published'
      : 'unpublished';
  const land: VisitTruthState = genesis
    ? 'inferred'
    : !shape?.land
      ? 'unpublished'
      : shape.land.complete && !shape.land.partial
        ? 'published' : 'partial';
  const clothes: VisitTruthState = !appearances
    ? 'unpublished'
    : (shape?.visual?.appearanceExpected ?? publishedAppearances)
        > publishedAppearances
      || (appearanceTotal ?? 0) > publishedAppearances
      || displayedPeople > publishedAppearances
      ? 'partial' : 'published';
  const faces: VisitTruthState = !appearances
    ? 'unpublished'
    : appearances.some((a) => !a.look)
      || displayedPeople > publishedAppearances
      ? 'partial' : 'published';
  const bridges: VisitTruthState = shape?.bridges === undefined
    ? 'unpublished'
    : (shape.bridgesExpected ?? shape.bridges.length)
        > shape.bridges.length
      ? 'partial' : 'published';

  const noticesAr: string[] = [];
  if (genesis) {
    // V3.802: every visit notice is its own visual line under
    // 12 words (احمد law 2026-12-17); facts unchanged.
    noticesAr.push(
      'المباني والأرض الظاهرة تأسيسية مستنتجة',
      'حالتها الحالية غير منشورة بعد',
    );
  } else if (!published) {
    noticesAr.push('شكل المملكة غير منشور بعد', 'لا تُخترع مبانٍ أو أرض');
  } else if (positionedBuildings === 0 && buildingTotal !== null) {
    noticesAr.push(
      'أعداد المباني منشورة',
      'مواقعها الأصلية غير منشورة',
      'فلا تُرسم في أماكن مولّدة',
    );
  } else if (unpositionedBuildings > 0) {
    noticesAr.push(
      `${buildingsCountAr(unpositionedBuildings)} منشور العدد`,
      'بلا موقع أصلي منشور فلا يُرسم',
    );
  } else if (positionedBuildings > 0) {
    noticesAr.push('مواقع المباني الظاهرة منشورة كما هي');
  } else {
    noticesAr.push('المباني غير منشورة بعد');
  }
  if (missingSlots > 0 && !genesis) {
    noticesAr.push(
      `الموضع الدقيق داخل القطعة غير منشور لـ${buildingsObliqueAr(missingSlots)}`,
      'النموذج في مركز قطعته المنشورة فقط',
    );
  }
  if (missingPackages > 0 && !genesis) {
    noticesAr.push(`جلد ${buildingsCountAr(missingPackages)} غير منشور`);
  }
  if (missingHerds > 0 && !genesis) {
    noticesAr.push(`نوع قطيع ${pasturesCountAr(missingHerds)} غير منشور`);
  }
  if (!genesis && published && !shape?.visual?.packagePublished) {
    noticesAr.push('حزمة جلد المملكة غير منشورة في هذا الشكل القديم');
  }
  if (!genesis && published && shapePopulation === null) {
    noticesAr.push('عدد السكان داخل الشكل غير منشور', 'العدد الظاهر من سجل المملكة');
  }
  if (!genesis && published) {
    if (opts?.patternPublished === false) {
      noticesAr.push('نمط التضاريس مستنتج من هوية المملكة', 'مش منشور في الشكل');
    }
    if (land === 'published') noticesAr.push('الأرض والبحر والغابة منشورة');
    else if (land === 'partial') {
      noticesAr.push('أخبار الأرض المنشورة ناقصة', 'الجزء الناقص غير معروف ولا يُخترع');
    } else {
      noticesAr.push('الأرض الكاملة غير منشورة', 'الظاهر من قطع المباني المنشورة فقط');
    }
  }
  if (population > 0 && displayedPeople === 0) {
    noticesAr.push(
      `السكان ${citizensCountAr(population)}`,
      'لا أرض أو مبانٍ منشورة المواضع لوضعهم',
      'فلا يُرسمون في أماكن مخترعة',
    );
  } else if (population > displayedPeople) {
    noticesAr.push(
      `يظهر ${citizensCountAr(displayedPeople)} من ${citizensObliqueAr(population)}`,
      `لحد أداء الزيارة (${citizensCountAr(MAX_PUBLISHED_APPEARANCES)})`,
      'الباقي لا يُمثَّل بصمت',
    );
  } else if (population > 0) {
    noticesAr.push(`يظهر كل السكان المنشور عددهم (${citizensCountAr(population)})`);
  }
  if (!appearances) {
    noticesAr.push(
      'لبس المواطنين وملامحهم غير منشورة بعد',
      'الجسم محايد معلن لا لبس مخترع',
    );
  } else {
    if ((appearanceTotal ?? 0) > publishedAppearances) {
      noticesAr.push(
        `اللبس الحقيقي منشور لـ${citizensObliqueAr(publishedAppearances)} من ${citizensObliqueAr(appearanceTotal)}`,
        'لحد أداء النشر والزيارة',
        'لبس الباقي غير منشور',
      );
    } else if (displayedPeople > publishedAppearances) {
      noticesAr.push(
        `اللبس الحقيقي منشور لـ${citizensObliqueAr(publishedAppearances)} فقط`,
        'باقي الظاهرين بلبس محايد معلن',
      );
    } else if (publishedAppearances > 0) {
      noticesAr.push('لبس الظاهرين منشور حقيقي كما عند صاحبه');
    }
    if (appearances.some((a) => !a.look)) {
      noticesAr.push('ملامح بعض المواطنين غير منشورة بعد');
    }
  }
  if (bridges === 'unpublished') {
    noticesAr.push('الجسور غير منشورة بعد', 'الحركة لا تخترع عبورًا فوق الماء');
  } else if (bridges === 'partial') {
    noticesAr.push('أخبار الجسور المنشورة ناقصة؛ الناقص لا يُخترع');
  }
  if (displayedPeople > 0) {
    noticesAr.push('حركة السكان للعرض في الزيارة', 'على الأرض والجسور المنشورة', 'وليست أماكنهم الحية عند صاحبهم');
  }

  return {
    provenance: genesis
      ? 'genesis-inferred' : published ? 'published' : 'unpublished',
    buildings,
    buildingPositions,
    land,
    peopleCount: population > 0 || shapePopulation !== null
      ? 'published' : 'unpublished',
    clothes,
    faces,
    bridges,
    movement: displayedPeople > 0 ? 'inferred' : 'unpublished',
    population,
    displayedPeople,
    publishedAppearances,
    appearanceTotal,
    positionedBuildings,
    publishedBuildingTotal: buildingTotal,
    unpositionedBuildings,
    noticesAr,
  };
}

/**
 * V3.325 — one honest visit view: kingdom / published /
 * simulation, read by the visit banner from the same
 * visitTruth the renderer uses. Published owner data is shown
 * exactly as published (unpublished stays «غير منشور», never
 * invented); walking is a declared local simulation on the
 * published land/bridges, never the owner's live coordinates;
 * the live listener only hears owner publishes, so an absent
 * owner means the last published picture, not a live broadcast.
 * No numbers or visit logic change.
 */
export interface VisitKingdomPublishedSimulationView {
  titleAr: string;
  linesAr: string[];
  truth: VisitTruth;
}

export function visitKingdomPublishedSimulationView(
  shape: KingdomShape | null | undefined,
  opts?: {
    kingdomNameAr?: string;
    registryPopulation?: number;
    registryUpdatedAt?: number;
    patternPublished?: boolean;
    presenceLabelAr?: string;
    /** Render-diagnostic neighbour movement total, if measured. */
    movementMoved?: number | null;
  },
): VisitKingdomPublishedSimulationView {
  const truth = visitTruth(shape, opts);
  const linesAr: string[] = [];
  const name = opts?.kingdomNameAr?.trim();
  // V3.802: each fact its own visual line under 12 words
  // (احمد law 2026-12-17); counts/honesty unchanged.
  linesAr.push(
    `المملكة: ${name || 'غير معروف الاسم'}`,
    `سكانها المنشور عددهم ${citizensCountAr(truth.population)}`,
    `والظاهر ${truth.population === 0 ? 'منهم' : fromThemAr(truth.population)} في الزيارة ${citizensCountAr(truth.displayedPeople)}`,
  );
  if (truth.publishedBuildingTotal !== null) {
    linesAr.push(
      `مبانيها المنشورة ${buildingsCountAr(truth.publishedBuildingTotal)}`,
      `منها ${buildingsCountAr(truth.positionedBuildings)} بمواقع أصلية منشورة`,
    );
  } else {
    linesAr.push(`مبانيها بمواقع منشورة ${buildingsCountAr(truth.positionedBuildings)}`);
  }
  linesAr.push(...truth.noticesAr);
  if (opts?.presenceLabelAr) {
    linesAr.push(...opts.presenceLabelAr.split('\n'));
  }
  linesAr.push(
    'أي نشر جديد من صاحبها يصل الزيارة في لحظته',
    '(بناء أو هدم أو جلد أو لبس)',
    'غيابه يعني آخر صورة منشورة',
    'مش بثًا حيًا من مملكته',
    'الزيارة تقرأ الشكل البصري المنشور بس',
    'ذهب صاحبها ومخزنه وهويات مواطنيه لا تُقرأ ولا تظهر',
  );
  if (opts?.movementMoved !== undefined && opts.movementMoved !== null) {
    linesAr.push(opts.movementMoved > 0
      ? 'حركة الناس ظاهرة في المشهد'
      : 'حركة الناس لسه مش ظاهرة في المشهد');
  }
  return { titleAr: 'الزيارة — مملكة ومنشور وعرض', linesAr, truth };
}

function buildingCountsEntriesAr(
  counts: Partial<Record<ThemeId, number>>,
): string[] {
  const entries = Object.entries(counts)
    .filter(([theme, n]) => VALID_THEMES.has(theme) && (n ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0)
      || a[0].localeCompare(b[0]));
  const shown = entries.slice(0, 8).map(([theme, n]) => {
    const name = STRINGS.themes[theme as ThemeId]?.name ?? theme;
    return (n ?? 0) > 1 ? `${name} ${buildingsCountAr(n ?? 0)}` : name;
  });
  if (entries.length > shown.length) {
    shown.push(`و${otherTypesCountAr(entries.length - shown.length)}`);
  }
  return shown;
}

function buildingCountsSummaryAr(
  counts: Partial<Record<ThemeId, number>>,
): string {
  return buildingCountsEntriesAr(counts).join(' · ');
}

/** Building summary with its truth class attached, never bare
 *  counts or genesis cells presented as current published fact. */
export function shapeBuildingSummaryAr(
  shape: KingdomShape | null | undefined,
): string {
  if (!shape) return '';
  if (shape.provenance === 'genesis-inferred') {
    const summary = buildingCountsSummaryAr(shape.counts);
    return summary ? `تأسيس مستنتج: ${summary}` : '';
  }
  if (shape.cells.length > 0) {
    const cellCounts: Partial<Record<ThemeId, number>> = {};
    for (const cell of shape.cells) {
      cellCounts[cell.theme] = (cellCounts[cell.theme] ?? 0) + 1;
    }
    return buildingCountsSummaryAr(cellCounts);
  }
  const counts = shape.publishedCounts ?? shape.counts;
  const summary = buildingCountsSummaryAr(counts);
  return summary ? `أعداد منشورة بلا مواقع: ${summary}` : '';
}

/** V3.803: same summary as visual lines — truth class on its own
 *  line, each building type on its own line, every line under
 *  12 words (احمد law 2026-12-17). Counts/honesty unchanged. */
export function shapeBuildingSummaryLinesAr(
  shape: KingdomShape | null | undefined,
): string[] {
  if (!shape) return [];
  if (shape.provenance === 'genesis-inferred') {
    const entries = buildingCountsEntriesAr(shape.counts);
    return entries.length ? ['تأسيس مستنتج:', ...entries] : [];
  }
  if (shape.cells.length > 0) {
    const cellCounts: Partial<Record<ThemeId, number>> = {};
    for (const cell of shape.cells) {
      cellCounts[cell.theme] = (cellCounts[cell.theme] ?? 0) + 1;
    }
    return buildingCountsEntriesAr(cellCounts);
  }
  const counts = shape.publishedCounts ?? shape.counts;
  const entries = buildingCountsEntriesAr(counts);
  return entries.length ? ['أعداد منشورة بلا مواقع:', ...entries] : [];
}
