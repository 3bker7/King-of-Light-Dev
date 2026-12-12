/**
 * V3.74 — living people, not white mannequins.
 *
 * A citizen's FACE is a pure deterministic function of his id and
 * role: skin tone, hair colour/style and beard are derived with
 * independent hashes (the old body tied skin+hair+trousers to one
 * variant index, so a crowd repeated the same three people).
 * Skin index stays `id % 3` — the exact tone already published to
 * neighbours since V3.48 — so publishing the look never changes
 * a skin a visitor already saw.
 *
 * The look is published with the appearance (kingdomShape `_c{i}`
 * sentinel): a visitor renders the owner's real hair/beard, and
 * an old publish without it renders anatomy only (eyes/nose) on
 * the declared-neutral body — never a guessed beard.
 */
export const CITIZEN_SKIN_TONES = [0xd2a47c, 0xbd8c5f, 0x8a5f3d] as const;
export const CITIZEN_HAIR_COLORS = [
  0x1d140d, 0x2b2019, 0x3d2a18, 0x5a3d24, 0x6e5638,
] as const;
export const ELDER_HAIR_COLOR = 0x9a938a;

export interface CitizenLook {
  skinIdx: number; // 0..2 into CITIZEN_SKIN_TONES
  hairIdx: number; // 0..4 into CITIZEN_HAIR_COLORS
  hairStyle: number; // 0 short cap, 1 full cap, 2 long back
  beard: number; // 0 none, 1 short, 2 full (adult men only)
  heightScale: number; // 0.94..1.06 adult stature
  buildScale: number; // 0.92..1.12 torso breadth
}

function hash(seed: number, salt: number): number {
  let h = Math.imul(Math.trunc(seed) ^ salt, 2654435761);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return h >>> 0;
}

const FEMALE_OR_CHILD = new Set(['woman', 'child']);

export function citizenLook(seed: number, role: string): CitizenLook {
  const id = Math.abs(Math.trunc(seed));
  const adultMale = !FEMALE_OR_CHILD.has(role);
  const beardRoll = hash(id, 0xbe42d) % 10;
  return {
    skinIdx: id % CITIZEN_SKIN_TONES.length,
    hairIdx: hash(id, 0x9a17) % CITIZEN_HAIR_COLORS.length,
    hairStyle: hash(id, 0x5711e) % 3,
    // ~60% of adult men wear a beard; elders almost always do.
    beard: !adultMale ? 0
      : role === 'elder' ? (beardRoll < 2 ? 1 : 2)
      : beardRoll < 4 ? 0 : beardRoll < 7 ? 1 : 2,
    heightScale: role === 'child' ? 1
      : 0.94 + (hash(id, 0x9e17) % 13) * 0.01,
    buildScale: 0.92 + (hash(id, 0xb011d) % 11) * 0.02,
  };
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
