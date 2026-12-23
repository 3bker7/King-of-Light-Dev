/**
 * V3.74 living people + V3.87 visual identity.
 *
 * A citizen's FACE is a pure deterministic function of his id and
 * his EXPLICIT identity — gender and age band read from his own
 * registry record, never inferred from his profession. The old
 * signature took a display role ('farmer', 'elder', …) and treated
 * every role that was not 'woman'/'child' as an adult man, so a
 * female farmer (and every elder woman, whose role is 'elder')
 * could grow a beard. Gender, age and profession are three
 * independent axes now:
 *
 *   gender     'm' | 'f'            (citizen.gender)
 *   ageBand    child|adult|elder    (real age: <14, 14–54, 55+)
 *   profession farmer|…|police|null (job theme; null for children
 *                                    and civilians)
 *
 * Beard law: adult/elder MEN only. Hair: women wear it long under
 * the scarf; elders go grey. Skin index stays `id % 3` — the exact
 * tone published to neighbours since V3.48.
 *
 * The look + identity publish with the appearance (kingdomShape
 * `_c{i}`/`_d{i}` sentinels): a visitor renders the owner's real
 * face, scarf and uniform, and an old publish without identity
 * renders anatomy only where gender cannot be proven — never a
 * guessed beard.
 */
import type { ThemeId } from './types';

export const CITIZEN_SKIN_TONES = [0xd2a47c, 0xbd8c5f, 0x8a5f3d] as const;
export const CITIZEN_HAIR_COLORS = [
  0x1d140d, 0x2b2019, 0x3d2a18, 0x5a3d24, 0x6e5638,
] as const;
export const ELDER_HAIR_COLOR = 0x9a938a;
/** Trouser colours (owner legMats) + pharaonic linen equivalents. */
export const CITIZEN_LEG_COLORS = [0x4f4237, 0x37414d, 0x6b5a43] as const;
export const CITIZEN_LEG_COLORS_PHARAONIC = [0xe8dcc0, 0xdfcfa8, 0xefe3c2] as const;

export type CitizenGender = 'm' | 'f';
export type CitizenAgeBand = 'child' | 'adult' | 'elder';
export const CITIZEN_PROFESSIONS = [
  'farmer', 'fisher', 'miner', 'woodcutter', 'baker', 'miller',
  'shopkeeper', 'manager', 'police',
] as const;
export type CitizenProfession = (typeof CITIZEN_PROFESSIONS)[number];

/** The three independent visual axes of one real citizen. */
export interface CitizenVisualIdentity {
  gender: CitizenGender;
  ageBand: CitizenAgeBand;
  profession: CitizenProfession | null;
}

export type CitizenDisplayRole =
  | 'man' | 'woman' | 'child' | 'elder' | CitizenProfession;

export function citizenAgeBand(ageYears: number): CitizenAgeBand {
  const age = Number.isFinite(ageYears) ? Math.trunc(ageYears) : 0;
  return age < 14 ? 'child' : age >= 55 ? 'elder' : 'adult';
}

/** Job theme → profession. The ONE mapping owner + visitor share. */
export function professionForTheme(
  theme: ThemeId | null | undefined,
): CitizenProfession | null {
  switch (theme) {
    case 'palace': return 'police';
    case 'farm': case 'wheat_farm': case 'cotton_farm':
    case 'flax_farm': case 'orchard': case 'pasture': case 'tea_farm': case 'sheep_pasture':
    // V3.2571: palm/apiary/rubber groves were the only worker
    // themes missing here, so a staffed seat got role null,
    // never entered staffedWorkSlots, and the workplace
    // looked empty. Field work like orchard/tea: farmer.
    case 'palm_grove': case 'apiary': case 'rubber_grove': return 'farmer';
    case 'brick_kiln': case 'glass_furnace': case 'coal_mine': case 'steel_furnace': case 'gear_workshop': return 'miner';
    case 'sea': return 'fisher';
    case 'quarry': case 'iron_mine': case 'copper_mine':
    case 'gold_mine': case 'gem_mine': case 'oil_well': return 'miner';
    case 'forest': return 'woodcutter';
    case 'bakery': case 'restaurant': case 'cafe': return 'baker';
    case 'mill': return 'miller';
    case 'shop': case 'grand_market': case 'jeweler': case 'workshop':
    case 'weaver': case 'clothing_factory': case 'clothing_shop':
    case 'tannery': case 'shoe_workshop': case 'blacksmith':
    case 'carpenter': return 'shopkeeper';
    case 'trade_office': case 'hotel': case 'warehouse_bldg':
    case 'clinic': case 'school': case 'theater': return 'manager';
    default: return null;
  }
}

/**
 * Identity from the citizen's OWN record: gender is his registered
 * gender, age band his real age, profession his real job theme.
 * A child never carries a profession visually, whatever a stale
 * jobThemeId says.
 */
export function visualIdentityForCitizen(
  citizen: { id?: number; gender: CitizenGender; birthMonth: number; jobThemeId?: ThemeId | null },
  totalMonths: number,
  // V3.650: when the caller knows who actually works (registered
  // seat in a standing workplace, workingCitizenIds V3.611), a
  // degraded/demolished/repurposed/minor record wears no profession
  // uniform. Absent set = legacy record-only read.
  workingIds?: ReadonlySet<number>,
): CitizenVisualIdentity {
  const ageBand = citizenAgeBand(
    Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth));
  const working = workingIds === undefined ||
    (typeof citizen.id === 'number' && workingIds.has(citizen.id));
  return {
    gender: citizen.gender === 'f' ? 'f' : 'm',
    ageBand,
    profession: ageBand === 'child' || !working
      ? null : professionForTheme(citizen.jobThemeId ?? null),
  };
}

/** Display role is DERIVED from identity, never the other way. */
export function displayRoleForIdentity(
  identity: CitizenVisualIdentity,
): CitizenDisplayRole {
  if (identity.ageBand === 'child') return 'child';
  if (identity.profession) return identity.profession;
  if (identity.ageBand === 'elder') return 'elder';
  return identity.gender === 'f' ? 'woman' : 'man';
}

export function identityKey(identity: CitizenVisualIdentity): string {
  return `${identity.gender}:${identity.ageBand}:${identity.profession ?? '-'}`;
}

export interface CitizenLook {
  skinIdx: number; // 0..2 into CITIZEN_SKIN_TONES
  hairIdx: number; // 0..4 into CITIZEN_HAIR_COLORS
  hairStyle: number; // 0 short cap, 1 full cap, 2 long back
  beard: number; // 0 none, 1 short, 2 full (adult/elder men only)
  heightScale: number; // 0.94..1.06 adult stature (1 for children)
  buildScale: number; // 0.92..1.12 torso breadth
}

function hash(seed: number, salt: number): number {
  let h = Math.imul(Math.trunc(seed) ^ salt, 2654435761);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return h >>> 0;
}

export function citizenLook(
  seed: number,
  identity: Pick<CitizenVisualIdentity, 'gender' | 'ageBand'>,
): CitizenLook {
  const id = Math.abs(Math.trunc(seed));
  const adultMale = identity.gender === 'm' && identity.ageBand !== 'child';
  const beardRoll = hash(id, 0xbe42d) % 10;
  return {
    skinIdx: id % CITIZEN_SKIN_TONES.length,
    hairIdx: hash(id, 0x9a17) % CITIZEN_HAIR_COLORS.length,
    // Women/girls wear hair long (under the scarf for adults);
    // men/boys hash short/full/long.
    hairStyle: identity.gender === 'f' ? 2 : hash(id, 0x5711e) % 3,
    // ~60% of adult men wear a beard; elder men almost always do.
    // Women and children NEVER do — profession plays no part here.
    beard: !adultMale ? 0
      : identity.ageBand === 'elder' ? (beardRoll < 2 ? 1 : 2)
      : beardRoll < 4 ? 0 : beardRoll < 7 ? 1 : 2,
    heightScale: identity.ageBand === 'child' ? 1
      : 0.94 + (hash(id, 0x9e17) % 13) * 0.01,
    buildScale: 0.92 + (hash(id, 0xb011d) % 11) * 0.02,
  };
}

/** A published look must be lawful for its published identity. */
export function lookFitsIdentity(
  look: CitizenLook,
  identity: CitizenVisualIdentity,
): boolean {
  if (look.beard > 0
    && !(identity.gender === 'm' && identity.ageBand !== 'child')) {
    return false;
  }
  if (identity.gender === 'f' && look.hairStyle !== 2) return false;
  if (identity.ageBand === 'child' && look.heightScale !== 1) return false;
  return true;
}

/** Trouser colour exactly as the owner's body renders it. */
export function citizenLegColor(id: number, pharaonic: boolean): number {
  const palette = pharaonic
    ? CITIZEN_LEG_COLORS_PHARAONIC : CITIZEN_LEG_COLORS;
  return palette[Math.abs(Math.trunc(id) * 7 + 1) % palette.length];
}

/** Pack for the counts sentinel: small exact integer, 0 = absent. */
export function packCitizenLook(look: CitizenLook): number {
  return 1
    + look.skinIdx
    + look.hairIdx * 4
    + look.hairStyle * 32
    + look.beard * 128
    + Math.round((look.heightScale - 0.94) * 100) * 512
    + Math.round((look.buildScale - 0.92) * 50) * 8192;
}

export function unpackCitizenLook(packed: unknown): CitizenLook | null {
  if (typeof packed !== 'number' || !Number.isFinite(packed)) return null;
  const v = Math.floor(packed);
  if (v < 1) return null;
  const body = v - 1;
  const skinIdx = body % 4;
  const hairIdx = Math.floor(body / 4) % 8;
  const hairStyle = Math.floor(body / 32) % 4;
  const beard = Math.floor(body / 128) % 4;
  const heightStep = Math.floor(body / 512) % 16;
  const buildStep = Math.floor(body / 8192) % 16;
  if (skinIdx > 2 || hairIdx > 4 || hairStyle > 2 || beard > 2
    || heightStep > 12 || buildStep > 10) return null;
  return {
    skinIdx, hairIdx, hairStyle, beard,
    heightScale: 0.94 + heightStep * 0.01,
    buildScale: 0.92 + buildStep * 0.02,
  };
}

/** Identity sentinel `_d{i}`: 1 + gender + ageBand*2 + (prof+1)*8. */
export function packCitizenIdentity(identity: CitizenVisualIdentity): number {
  const ageIdx = identity.ageBand === 'child' ? 0
    : identity.ageBand === 'elder' ? 2 : 1;
  const profIdx = identity.profession
    ? CITIZEN_PROFESSIONS.indexOf(identity.profession) + 1 : 0;
  return 1 + (identity.gender === 'f' ? 1 : 0) + ageIdx * 2 + profIdx * 8;
}

export function unpackCitizenIdentity(
  packed: unknown,
): CitizenVisualIdentity | null {
  if (typeof packed !== 'number' || !Number.isFinite(packed)) return null;
  const v = Math.floor(packed);
  if (v < 1) return null;
  const body = v - 1;
  const gender: CitizenGender = body % 2 === 1 ? 'f' : 'm';
  const ageIdx = Math.floor(body / 2) % 4;
  const profIdx = Math.floor(body / 8);
  if (ageIdx > 2 || profIdx > CITIZEN_PROFESSIONS.length) return null;
  const ageBand: CitizenAgeBand = ageIdx === 0 ? 'child'
    : ageIdx === 2 ? 'elder' : 'adult';
  const profession = profIdx === 0
    ? null : CITIZEN_PROFESSIONS[profIdx - 1];
  // A child profession is an impossible identity — forged, reject.
  if (ageBand === 'child' && profession !== null) return null;
  return { gender, ageBand, profession };
}
