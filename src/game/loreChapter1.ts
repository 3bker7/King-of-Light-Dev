// Chapter 1 Part 1 lore — Ahmed canon 2026-12-14.
// RULES (binding):
// 1. Any new player who registers sees this FIRST, before any game
//    UI/naming. A restored session alone never auto-starts it before
//    the player acts: entry is confirmed either by an explicit login
//    in this entry OR by pressing «دخول المملكة» while authenticated
//    (Ahmed defect 2026-12-14: that press went straight to game UI).
// 2. Each part unlocks at its player level (part 1 = level 1,
//    part 2 = level 2, monopoly = level 3) and parts show in order,
//    one at a time — never all together. A part missed at its exact
//    level (e.g. part 1 added after the player passed level 1) is
//    still due next entry instead of being lost forever. Shown once
//    per account on this device (seen-flag). Skip always available.
// 3. Slides flip one by one (next/back/swipe/tap), counter + dots.
// 4. Text is UNDER the image, never inside it: title then 10-20 words,
//    big clear Arabic font, fixed text space so slides don't jump.
// 5. Majestic static animation only: slow zoom, light shimmer,
//    banner/fog drift — no heavy motion, phone-safe.
// 6. Part 2 unlocks at level 2, Chapter 3 (monopoly) at level 3 —
//    those are goals, not shown here. No level-4 canon invented.
export interface LoreSlide { id: string; title: string; text: string; scene: string; }
export const LORE_CH1P1: LoreSlide[] = [
  { id: 'scattered', title: 'الممالك المتفرقة', scene: 'kingdoms',
    text: 'كانت الأرض ممالك متفرقة متناحرة، لا عرش يجمعها ولا راية توحّد شعوبها المتعبة أبدًا.' },
  { id: 'rich-man', title: 'الرجل الغني', scene: 'hand',
    text: 'ظهر رجل غني مدّ يده للفقراء، فأطعم الجائع وكسا العاري وآوى من لا مأوى له.' },
  { id: 'houses', title: 'بيوت الفقراء', scene: 'houses',
    text: 'بنى للفقراء بيوتًا تحفظ كرامتهم، فصار لكل أسرة سقف آمن وباب يُغلق على الستر.' },
  { id: 'work', title: 'أبواب العمل', scene: 'work',
    text: 'شغّلهم في مصانعه ومشروعاته، ففتح أبواب العمل والرزق الحلال أمام كل يد قادرة.' },
  { id: 'king-hearts', title: 'الملك في قلوبهم', scene: 'crown',
    text: 'أحبّه الناس واحترموه واعتبروه ملكًا عليهم، لأن العدل عنده كان قبل الذهب والجاه.' },
  { id: 'peoples', title: 'شعوب العالم', scene: 'peoples',
    text: 'توسّع وضمّ الشعوب من كل أنحاء العالم تحت جناحه، فاجتمعت القلوب قبل أن تجتمع الأرض.' },
  { id: 'first-emperor', title: 'أول إمبراطور', scene: 'emperor',
    text: 'صار أول إمبراطور في تاريخ العالم، وتوارثت عائلته العرش ثلاثة آلاف سنة من الوفاء.' },
];
export const LORE_AUTO_FLIP_MS = 10_000;
export type LorePartId = 'ch1p1' | 'ch1p2' | 'ch3';
export const LORE_PART_LEVELS: Record<LorePartId, number> = {
  ch1p1: 1,
  ch1p2: 2,
  ch3: 3,
};
export const LORE_PART_ORDER: LorePartId[] = ['ch1p1', 'ch1p2', 'ch3'];
/** Earliest unseen part already unlocked by the player's level. */
export function lorePartDue(
  playerLevel: number,
  seenParts: ReadonlySet<LorePartId> | readonly LorePartId[],
): LorePartId | null {
  const seen = seenParts instanceof Set ? seenParts : new Set(seenParts);
  const level = Math.floor(playerLevel);
  for (const part of LORE_PART_ORDER) {
    if (seen.has(part)) continue;
    return LORE_PART_LEVELS[part] <= level ? part : null;
  }
  return null;
}
// v2 key: the v1 flag could be set by the broken V3.209 showing
// (story auto-started from a restored session before login), so that
// exposure must not count as seen — one correct showing is owed.
export const loreSeenKey = (uid: string, part: LorePartId = 'ch1p1') =>
  `noor:lore-v2-${part}-seen:${uid}`;
export function shouldShowLorePart(input: {
  uid: string | null;
  /** Explicit login this entry, or «دخول المملكة» pressed while
   *  authenticated. A restored session alone is NOT confirmation. */
  entryConfirmed: boolean;
  playerLevel: number;
  part: LorePartId;
  seen: boolean;
  /** Earlier parts already seen (order gate); defaults to none. */
  seenParts?: readonly LorePartId[];
}): boolean {
  if (!input.uid || !input.entryConfirmed || input.seen) return false;
  const seenParts = new Set<LorePartId>(input.seenParts ?? []);
  return lorePartDue(input.playerLevel, seenParts) === input.part;
}
export function wordCountAr(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
