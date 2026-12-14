// Chapter 1 Part 1 lore — Ahmed canon 2026-12-14.
// RULES (binding):
// 1. Any new player who registers sees this FIRST: after login,
//    before any game UI (and before kingdom naming).
// 2. Always gated before the game UI on that first entry; shown once
//    per account on this device (seen-flag), never nagging returning
//    players every login. Skip is always available (faint gold).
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
export const loreSeenKey = (uid: string) => `noor:lore-ch1p1-seen:${uid}`;
export function shouldShowLoreCh1P1(uid: string | null, seen: boolean): boolean {
  return !!uid && !seen;
}
export function wordCountAr(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
