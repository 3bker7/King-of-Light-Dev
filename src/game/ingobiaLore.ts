// V3.102 — Ingobia lore + elections (احمد's story, continuing).
// Lore canon from احمد: one emperor ruled Ingobia for 18 years,
// then tested each son for 3 years from eldest to youngest, and
// the people chose the most active and trusted candidate. Then the
// emperor was struck by infertility, no heir was born, while noble
// revolts rose inside. The story is CONTINUING: this module never
// invents its ending. Elections derive from real citizens only:
// activity = practice + settled contracts + private ownership;
// trust = honesty trait + peer bonds - breached contracts. Every
// adult votes for the candidate he trusts most (never himself);
// no candidate or no voter reads «غير منشور», never a fake winner.
import { ageYears } from './citizens';
import type { GameState } from './types';

export interface ElectionCandidate {
  citizenId: number;
  name: string;
  activity: number;
  trust: number;
  votes: number;
}

export interface IngobiaElection {
  loreAr: string[];
  electionAr: string[];
  candidates: ElectionCandidate[];
  winner: ElectionCandidate | null;
  nobles: number;
  revoltRiskAr: string;
}

const HONESTY: Record<string, number> = {
  honest: 3, mostly_honest: 2, pragmatic: 1, dishonest: -2,
};

export function deriveIngobiaElection(state: GameState): IngobiaElection {
  const contracts = state.supplyContracts ?? [];
  const settled = new Map<number, number>();
  const breached = new Map<number, number>();
  for (const c of contracts) {
    const m = c.status === 'settled' ? settled
      : c.status === 'breached' ? breached : null;
    if (m) m.set(c.counterpartyCitizenId, (m.get(c.counterpartyCitizenId) ?? 0) + 1);
  }
  const owners = new Set(
    state.cubes.filter((c) => typeof c.privateOwnerId === 'number')
      .map((c) => c.privateOwnerId as number));
  const adults = state.citizens.filter((c) => ageYears(c, state.totalMonths) >= 18);
  const scored = adults.map((c) => {
    const practice = Object.values(c.skills ?? {})
      .reduce((a, v) => a + Math.max(0, Math.floor(v ?? 0)), 0);
    const activity = practice + (c.jobThemeId ? 6 : 0)
      + 4 * (settled.get(c.id) ?? 0) + (owners.has(c.id) ? 8 : 0);
    const bonds = (c.affinities ?? []).reduce((a, x) => a + Math.max(0, x.score), 0) / 25;
    const trust = (HONESTY[c.traits?.honesty] ?? 0) + bonds
      - 3 * (breached.get(c.id) ?? 0) + Math.max(0, c.opinionOfKing) / 50;
    return { citizenId: c.id, name: c.name, activity, trust, votes: 0 };
  })
    .sort((a, b) => (b.activity + b.trust) - (a.activity + a.trust) || a.citizenId - b.citizenId)
    .slice(0, 5);
  const byId = new Map(scored.map((c) => [c.citizenId, c]));
  for (const voter of adults) {
    let best: ElectionCandidate | null = null;
    for (const cand of scored) {
      if (cand.citizenId === voter.id) continue;
      const bond = (voter.affinities ?? [])
        .find((x) => x.citizenId === cand.citizenId)?.score ?? 0;
      const score = cand.activity + 2 * cand.trust + bond / 10
        + (voter.householdId === state.citizens.find((x) => x.id === cand.citizenId)?.householdId ? 1 : 0);
      if (!best || score > (best as ElectionCandidate & { _s?: number })._s!) {
        best = cand;
        (best as ElectionCandidate & { _s?: number })._s = score;
      }
    }
    if (best) byId.get(best.citizenId)!.votes++;
    for (const cand of scored) delete (cand as ElectionCandidate & { _s?: number })._s;
  }
  const candidates = [...scored].sort((a, b) => b.votes - a.votes || a.citizenId - b.citizenId);
  const winner = candidates.length && candidates[0].votes > 0 ? candidates[0] : null;
  const nobles = state.citizens.filter((c) =>
    c.wealthClass === 'rich' || c.wealthClass === 'investor' || owners.has(c.id)).length;
  const unhappy = adults.filter((c) => c.opinionOfKing < -20).length;
  const revoltRiskAr = nobles === 0
    ? 'ثورة النبلاء: غير منشور — لا نبلاء مسجلين بعد في هذه المملكة'
    : `ثورة النبلاء: ${nobles} نبيلًا/مالكًا، و${unhappy}/${adults.length} بالغًا رأيهم في الملك أقل من -20 — الخطر يقرأ من الناس لا يخترع`;
  const loreAr = [
    'لور إنجوبيا: كان يحكمها إمبراطور واحد 18 سنة فقط، ثم يختبر أبناءه 3 سنين لكل ابن من الأكبر إلى الأصغر، والشعب يختار الأكثر نشاطًا وثقة.',
    'ثم أصاب الإمبراطور العقم فلم يرزق بولي عهد، وفي الوقت نفسه قامت ثورات داخلية من النبلاء… والقصة مستمرة بقراراتك وناس مملكتك.',
  ];
  const electionAr = candidates.length
    ? [
        `انتخابات إنجوبيا: ${adults.length} ناخبًا بالغًا، مرشحون بالنشاط والثقة الحقيقيين: ${candidates.map((c) => `${c.name} نشاط ${c.activity} ثقة ${Math.round(c.trust * 10) / 10} أصوات ${c.votes}`).join('؛ ')}`,
        winner
          ? `الأقرب لاختيار الشعب الآن: ${winner.name} بـ${winner.votes}/${adults.length} صوتًا — نتيجة حية تتغير بفعل الناس، لا لقب وهمي`
          : 'انتخابات: غير منشور — لا أصوات مسجلة بعد',
        revoltRiskAr,
      ]
    : ['انتخابات إنجوبيا: غير منشور — لا مرشح نشط مسجل بعد', revoltRiskAr];
  return { loreAr, electionAr, candidates, winner, nobles, revoltRiskAr };
}

export interface LorePage { textAr: string; image: string; captionAr: string; imagePromptAr: string }
export interface LoreChapter { level: number; titleAr: string; pages: LorePage[] }
const IMG='/textures/terrain-patterns.jpg';
export function deriveLoreChapters(state: GameState): LoreChapter[] {
  const shops=state.cubes.filter(c=>c.themeId==='shop'||c.secondThemeId==='shop');
  const privateShops=shops.filter(c=>typeof c.privateOwnerId==='number').length;
  const rumor=state.marketStory.at(-1)?.textAr ?? 'غير منشور — لا إشاعة سوق مسجلة بعد';
  const page=(textAr:string,captionAr:string):LorePage=>({textAr,image:IMG,captionAr,imagePromptAr:`صورة قوية من عصور إنجوبيا نفسها: ${captionAr}، بلا لوجو وبلا علامة AI`});
  return [
   {level:1,titleAr:'الفصل 1: إمبراطور الثمانية عشر عامًا',pages:[
    page('قامت إنجوبيا على عهد واضح: إمبراطور واحد يحكم 18 سنة فقط.','أرض إنجوبيا الأولى'),
    page('لا يورث الحكم بالدم وحده؛ الكفاءة هي الباب.','باب القصر'),
    page('يختبر الإمبراطور أبناءه واحدًا واحدًا من الأكبر إلى الأصغر.','اختبار الأبناء'),
    page('لكل ابن 3 سنين كاملة يظهر فيها نشاطه وثقة الناس به.','ثلاث سنين لكل مرشح'),
    page('ثم يختار الشعب الأكثر نشاطًا وثقة من المرشحين.','اختيار الشعب'),
    page('لكن الإمبراطور أصابه العقم، فلم يرزق بولي عهد.','العرش بلا وريث'),
    page('وفي الوقت نفسه قامت ثورات داخلية من النبلاء… والقصة مستمرة.','ثورة النبلاء')]},
   {level:2,titleAr:'الفصل 2: اختبار الأبناء واختيار الشعب',pages:[
    page('يبدأ الاختبار من الابن الأكبر كما جرى العهد.','الابن الأكبر'),
    page('لكل ابن 3 سنين كاملة لا تنقص.','ثلاث سنين'),
    page('ثم يأتي الأصغر فالأصغر حتى آخر المرشحين.','حتى الأصغر'),
    page('النشاط يظهر في العمل لا في الوعود.','نشاط حقيقي'),
    page('الثقة تظهر في العقود والتسليم وحفظ الحقوق.','ثقة موثقة'),
    page('الشعب يختار الأكثر نشاطًا وثقة.','صوت الشعب'),
    page('لكن لا وريث هذه المرة، فصار الاختيار مصير إنجوبيا كلها.','لا وريث')]},
   {level:3,titleAr:'الفصل 3: إشاعات واحتكار',pages:[
    page(`إشاعة السوق المسجلة: ${rumor}`,'سوق إنجوبيا'),
    page(`محلات المملكة ${shops.length}، منها خاصة ${privateShops} — الاحتكار يقرأ من الملكية الحقيقية.`,'ملكية المحلات'),
    page('حين تتركز السلعة بيد واحدة ترتفع الإشاعة قبل السعر.','تركز السلعة'),
    page('النبلاء يهمسون أن العرش الخالي فرصة للسيطرة على الخبز والماء.','همس النبلاء'),
    page('الشعب لا يصدق كل همسة؛ يطلب عقدًا وتسليمًا وسجلًا.','سجل الشعب'),
    page('البديل الحقيقي يكسر الاحتكار، والوعد وحده لا يكسره.','بديل حقيقي'),
    page('قرارك القادم يكتب الصفحة التالية من الفصل.','صفحة لم تكتب بعد')]}];
}
