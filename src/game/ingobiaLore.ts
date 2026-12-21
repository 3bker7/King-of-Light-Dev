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
import {
  adultsCountAr, adultsObjectCountAr, countedVerbAr, noblesCountAr, shopsCountAr, votersCountAr, votesCountAr, votesObjectCountAr,
} from './countNounAr';
import { playerLevelFromState } from './personalGoals';
import { workingCitizenIds } from './workerCounts';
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
  // V3.654: activity's work bonus reads working seats only — a
  // degraded/demolished/repurposed/phantom job record is not work.
  const working = workingCitizenIds(state.cubes, state.citizens, state.totalMonths);
  const scored = adults.map((c) => {
    const practice = Object.values(c.skills ?? {})
      .reduce((a, v) => a + Math.max(0, Math.floor(v ?? 0)), 0);
    const activity = practice + (working.has(c.id) ? 6 : 0)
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
    ? 'ثورة النبلاء: غير منشور بعد.\nلا نبلاء مسجلين بالمملكة.'
    : `ثورة النبلاء: ${noblesCountAr(nobles)}.\nرأيهم بالملك أقل من -20: ${adultsCountAr(unhappy)} من ${adultsObjectCountAr(adults.length)}.\nالخطر يُقرأ من الناس، لا يُخترع.`;
  const loreAr = [
    'لور إنجوبيا: كان يحكمها إمبراطور واحد 18 سنة فقط، ثم يختبر أبناءه 3 سنين لكل ابن من الأكبر إلى الأصغر، والشعب يختار الأكثر نشاطًا وثقة.',
    'ثم أصاب الإمبراطور العقم فلم يرزق بولي عهد، وفي الوقت نفسه قامت ثورات داخلية من النبلاء… والقصة مستمرة بقراراتك وناس مملكتك.',
  ];
  const electionAr = candidates.length
    ? [
        `انتخابات إنجوبيا: ${votersCountAr(adults.length)}.`,
        'مرشحون بالنشاط والثقة الحقيقيين.',
        ...candidates.map((c) =>
          `${c.name}: نشاط ${c.activity} · ثقة ${Math.round(c.trust * 10) / 10} · ${votesCountAr(c.votes)}`),
        ...(winner
          ? [`الأقرب لاختيار الشعب: ${winner.name}.`,
             `أصواته ${votesCountAr(winner.votes)} من ${votesObjectCountAr(adults.length)}.`,
             'نتيجة حية تتغير بفعل الناس.']
          : ['انتخابات: غير منشور بعد.',
             'لا أصوات مسجلة بعد.']),
        revoltRiskAr,
        successionCalendarGate(null).verdictAr,
      ]
    : ['انتخابات إنجوبيا: غير منشور بعد.',
       'لا مرشح نشط مسجل بعد.',
       revoltRiskAr,
       successionCalendarGate(null).verdictAr];
  return { loreAr, electionAr, candidates, winner, nobles, revoltRiskAr };
}

/** B-146../احمد canon: emperor reigns 18 years, each child tested
 *  3 years eldest to youngest, people choose activity+trust.
 *  6 children fill 18 exactly with no transition time; 7 need 21.
 *  Overflow / no-heir / reject-all are UNRESOLVED gates for احمد —
 *  the game stops and declares, never invents a solution, never
 *  extends the reign, never grants nobles extra votes or veto. */
export function successionCalendarGate(children: number | null): {
  status: 'fits' | 'exact_no_transition' | 'overflow_unresolved' | 'no_heir_unresolved' | 'unpublished';
  yearsNeeded: number | null; verdictAr: string;
} {
  if (children === null || !Number.isFinite(children)) {
    return { status: 'unpublished', yearsNeeded: null,
      verdictAr: 'تقويم الخلافة: الأبناء غير منشورين.\nالحكم 18 سنة، الاختبار 3/ابن.\nمن الأكبر للأصغر، الشعب يختار.' };
  }
  const n = Math.max(0, Math.trunc(children));
  if (n === 0) return { status: 'no_heir_unresolved', yearsNeeded: 0,
    verdictAr: 'لا ولي عهد بعد.\nبوابة بانتظار قرار احمد.\nلا يُخترع وريث أو وصي.' };
  const years = n * 3;
  if (years > 18) return { status: 'overflow_unresolved', yearsNeeded: years,
    verdictAr: `${n} أبناء يحتاجون ${years} سنة.\nالحكم 18 فقط.\nبوابة بانتظار قرار احمد.` };
  if (years === 18) return { status: 'exact_no_transition', yearsNeeded: 18,
    verdictAr: '6 أبناء × 3 = 18 بالضبط.\nبلا زمن انتقال منفصل.\nبانتظار قرار احمد.' };
  return { status: 'fits', yearsNeeded: years,
    verdictAr: `${n} أبناء × 3 = ${years} سنة.\nمن 18 سنة حكم.\nالشعب يختار نشاطًا وثقة.` };
}

export interface LorePage { textAr: string; image: string; captionAr: string; imagePromptAr: string }
export interface LoreChapter { level: number; titleAr: string; pages: LorePage[]; locked: boolean; lockAr: string }
// احمد corrected structure 2026-12-12: chapter 1 part 1 only on
// new-account registration; chapter 1 part 2 at player level 2;
// chapter 3 (monopoly) at level 3; level 4 follow-up later.
// Locked chapters never leak their text — required level named.
const IMG='/textures/terrain-patterns.jpg';
export function deriveLoreChapters(state: GameState): LoreChapter[] {
  const shops=state.cubes.filter(c=>c.themeId==='shop'||c.secondThemeId==='shop');
  const privateShops=shops.filter(c=>typeof c.privateOwnerId==='number').length;
  // V3.2042: private label agrees on two axes — adjective by
  // private count (11 keeps «الخاصة», non-human plural), pronoun
  // by total count («منه/منهما/منها»).
  const privateLabelAr=`${privateShops===1?'الخاص':privateShops===2?'الخاصان':'الخاصة'} ${shops.length===1?'منه':shops.length===2?'منهما':'منها'}`;
  const rumor=state.marketStory.at(-1)?.textAr ?? 'غير منشور — لا إشاعة سوق مسجلة بعد';
  // V3.885: one unified level — reading the XP level alone left
  // chapter part 2 «locked (your level 1)» in the advisor for a
  // kingdom-level-2 player whose bar/entry story already opened it.
  const playerLevel=playerLevelFromState(state);
  const page=(textAr:string,captionAr:string):LorePage=>({textAr,image:IMG,captionAr,imagePromptAr:`صورة قوية من عصور إنجوبيا نفسها: ${captionAr}، بلا لوجو وبلا علامة AI`});
  const all: Array<Omit<LoreChapter,'locked'|'lockAr'>>=[
   {level:1,titleAr:'الفصل 1 — الجزء 1: إمبراطور الثمانية عشر عامًا (حساب جديد)',pages:[
    page('قامت إنجوبيا على عهد واضح: إمبراطور واحد يحكم 18 سنة فقط.','أرض إنجوبيا الأولى'),
    page('لا يورث الحكم بالدم وحده؛ الكفاءة هي الباب.','باب القصر'),
    page('يختبر الإمبراطور أبناءه واحدًا واحدًا من الأكبر إلى الأصغر.','اختبار الأبناء'),
    page('لكل ابن 3 سنين كاملة يظهر فيها نشاطه وثقة الناس به.','ثلاث سنين لكل مرشح'),
    page('ثم يختار الشعب الأكثر نشاطًا وثقة من المرشحين.','اختيار الشعب'),
    page('لكن الإمبراطور أصابه العقم، فلم يرزق بولي عهد.','العرش بلا وريث'),
    page('وفي الوقت نفسه قامت ثورات داخلية من النبلاء… والقصة مستمرة.','ثورة النبلاء')]},
   {level:2,titleAr:'الفصل 1 — الجزء 2: لا وريث (المستوى 2)',pages:[
    page('مرت السنين ولم يولد وريث للعرش.','سنين بلا وريث'),
    page('النبلاء يتحركون في الظل ويقسمون الولاءات.','تحرك النبلاء'),
    page('الشعب يسأل: من يحكم بعد الإمبراطور؟','سؤال الشعب'),
    page('العهد القديم يقول: الاختبار ثم اختيار الشعب.','العهد القديم'),
    page('لكن لا أبناء يختبرون هذه المرة.','لا مرشحين'),
    page('صار النشاط والثقة طريق كل مواطن إلى القيادة.','طريق المواطن'),
    page('ومملكتك نفسها صارت جزءًا من الاختبار.','مملكتك في الاختبار')]},
   {level:3,titleAr:'الفصل 3: إشاعات واحتكار (المستوى 3)',pages:[
    page(`النبلاء نشروا إشاعات أن أسعار الموارد سترتفع. المسجل في سوقك: ${rumor}`,'إشاعة السوق'),
    page('خاف الناس فاشتروا كل المنتجات بكل ثروتهم، فوقعوا في الفخ.','شراء الخوف'),
    page(`انتهز النبلاء الفرصة واحتكروا السلع بحجة نفادها.\n${countedVerbAr(shops.length, 'محل مملكتك', 'محلا مملكتك', 'محلات مملكتك')}: ${shopsCountAr(shops.length)}،\n${privateLabelAr}: ${shopsCountAr(privateShops)}.`,'احتكار السلع'),
    page('اشتكى النبلاء للملك أنهم لا يقدرون على السيطرة على المنتجات.','شكوى النبلاء'),
    page('واشتكى الشعب إلى الملك من الغلاء والندرة.','شكوى الشعب'),
    page('قدرات الملك لم تعد سليمة، فاضطر لطلب مساعدة النبلاء.','الملك يستعين بالنبلاء'),
    page('فزاد الاحتكار، وعجز الملك والشعب عن المقاومة… يكمل في المستوى التالي.','زيادة الاحتكار')]}];
  return all.map(ch=>{
    const locked=playerLevel<ch.level;
    return {...ch,locked,pages:locked?[]:ch.pages,
      lockAr:locked?`مقفل — يفتح عند المستوى ${ch.level} (مستواك ${playerLevel})`:`مفتوح — مستوى ${ch.level}`};
  });
}
