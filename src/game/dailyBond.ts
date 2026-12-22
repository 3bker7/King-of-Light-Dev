// V3.101 — daily bond + district council + world history (احمد: players return daily for real fun,
// not fake temporary rewards, and not build-and-leave).
// Five derived views over REAL state only: shared project,
// relationship ledger, return summary, facility stewardship and
// emergent economic events. Nothing is stored, no points, no
// streak, no absence punishment: a missing record reads
// «غير منشور», never an invented reason to return.
import type { GameState } from './types';
import { deriveSupplyOffers } from './supplyContracts';
import { STRINGS } from './strings';
import { deriveIngobiaElection, deriveLoreChapters } from './ingobiaLore';
import {
  citizensCountAr, contractsCountAr, countedNounAr, countedVerbAr,
  offersCountAr, seatsCountAr, seatsObjectCountAr, unitsCountAr,
} from './countNounAr';

// V3.1708 — due-contract phrase agrees with its count:
// 1 عقد مستحق, 2 عقدان مستحقان, 3-10 عقود مستحقة,
// 11-99 عقدًا مستحقًا. Display only.
const dueContractsAr = (n: number): string =>
  `${n} ${countedNounAr(n, {
    one: 'عقد مستحق', two: 'عقدان مستحقان',
    few: 'عقود مستحقة', many: 'عقدًا مستحقًا',
  })}`;

export interface DailyBond {
  sharedProjectAr: string[];
  relationsAr: string[];
  returnSummaryAr: string[];
  stewardshipAr: string[];
  emergentAr: string[];
  councilAr: string[];
  historyAr: string[];
  loreAr: string[];
  electionAr: string[];
}

// V3.2261: a documented counterparty may die
// in-session while his contract stays until hydrate
// prunes it; the eternal record retains his real
// name under the same id, so fall back living ->
// eternal (last well-formed entry, mirroring the
// Palace/Shares eternal maps) -> honest unknown.
const nameOf = (s: GameState, id: number): string => {
  const living = s.citizens.find((c) => c.id === id)?.name;
  if (living) return living;
  const eternal = Array.isArray(s.eternalRecord)
    ? s.eternalRecord : [];
  for (let i = eternal.length - 1; i >= 0; i--) {
    const rec = eternal[i] as
      { citizenId?: unknown; name?: unknown } | null;
    if (rec && rec.citizenId === id &&
      typeof rec.name === 'string' && rec.name.trim()) {
      return rec.name;
    }
  }
  return 'لسه مش معروف';
};

// V3.825 — building names on the player's face read Arabic from
// STRINGS.themes; an unknown theme is declared, never the raw key.
const themeNameAr = (themeId: string) =>
  (STRINGS.themes as Record<string, { name: string } | undefined>)[themeId]?.name
  ?? 'مبنى غير معروف';

export function deriveDailyBond(state: GameState): DailyBond {
  const contracts = state.supplyContracts ?? [];
  const due = contracts.filter((c) => c.status === 'promised' || c.status === 'delivered');
  const offers = deriveSupplyOffers(state);

  // 1) Shared project: a real pending citizen project, with its
  // named founder, real financing gap and the vacant/filled seats
  // that make other people part of it. Stages: finance -> build
  // -> operate; absence only delays a stage, never confiscates.
  const req = state.landRequests[0];
  const vacant = state.privateAds.filter((a) => a.filledBy === null).length;
  const filled = state.privateAds.length - vacant;
  const sharedProjectAr = req
    ? [
        `مشروع مشترك: ${nameOf(state, req.citizenId)} يطلب ${themeNameAr(req.businessThemeId)}\nإجمالي ${req.planTotal ?? req.totalCost} ذهب، طلب مشاركة خزينة ${req.grantAsk ?? 0} ذهب`,
        // V3.2058 — seat adjectives agree with their own count:
        // ممتلئ/شاغر 1 and 11, ممتلئان/شاغران 2, ممتلئة/شاغرة 0/3+.
        `مراحل: تمويل ثم بناء ثم تشغيل؛\nمقاعد خاصة ${countedVerbAr(filled, 'ممتلئ', 'ممتلئان', 'ممتلئة')} ${seatsCountAr(filled)} و${countedVerbAr(vacant, 'شاغر', 'شاغران', 'شاغرة')} ${seatsCountAr(vacant)} — ناس حقيقية\nتنتظر قرارك لا جائزة تنتهي`,
      ]
    : due.length
      ? [[
          'مشروع مشترك قائم:',
          `${dueContractsAr(due.length)} مع:`,
          // V3.825 — each counterparty name its own short visual line
          // (احمد 2026-12-17: details in full must not reach 12 words).
          ...[...new Set(due.map((c) => nameOf(state, c.counterpartyCitizenId)))],
          'نتيجته تغير غدًا',
        ].join('\n')]
      : ['مشروع مشترك: لسه مفيش — لا طلب مشروع ولا\nعقد قائم بعد'];

  // 2) Relationship ledger: documented dealings per named person.
  const byPerson = new Map<number, { settled: number; breached: number; due: number }>();
  for (const c of contracts) {
    const row = byPerson.get(c.counterpartyCitizenId) ?? { settled: 0, breached: 0, due: 0 };
    if (c.status === 'settled') row.settled++;
    else if (c.status === 'breached') row.breached++;
    else row.due++;
    byPerson.set(c.counterpartyCitizenId, row);
  }
  const relationsAr = byPerson.size
    ? [...byPerson.entries()].slice(0, 6).map(([id, r]) =>
        // V3.2059 — relation adjectives agree with their own count:
        // مسوّى/مخلّ/قائم 1 and 11, dual 2, feminine 0/3+.
        `علاقة موثقة مع ${nameOf(state, id)}:\n${countedVerbAr(r.settled, 'مسوّى', 'مسوّيان', 'مسوّاة')} ${contractsCountAr(r.settled)}، ${countedVerbAr(r.breached, 'مخلّ', 'مخلّان', 'مخلّة')} ${contractsCountAr(r.breached)}، ${countedVerbAr(r.due, 'قائم', 'قائمان', 'قائمة')} ${contractsCountAr(r.due)}`)
    : ['سجل علاقات: لسه مفيش — أول عقد يبني أول علاقة موثقة'];

  // 3) Return summary: what changed, who is affected, what
  // decision matters now — from the recorded absence aggregate.
  const shielded = (state.absenceShieldUntilDay ?? 0) >= state.day;
  const returnSummaryAr = [
    shielded
      ? `ملخص عودة: درع انشقاق الغياب قائم حتى يوم ${state.absenceShieldUntilDay}\n— لا عقوبة غياب ولا مصادرة،\nبس ما بيمنعش الوفيات والمرض والجوع`
      : 'ملخص عودة: العالم يتحرك بقراراتك وناسه، بلا عقوبة غياب',
    due.length
      ? `قرار يهم الآن: ${dueContractsAr(due.length)} أوله مع ${nameOf(state, due[0].counterpartyCitizenId)}`
      : offers.length
        ? `قرار يهم الآن: ${offersCountAr(offers.length)} للاعتماد الحقيقي، أول عرض: ${offers[0].reasonAr}`
        : 'قرار يهم الآن: لا عقد ولا عرض قائم — لسه مفيش',
  ];

  // 4) Stewardship: private facilities, their real stock and
  // seats; risk named, ownership never taken for absence.
  const stewardshipAr: string[] = [];
  for (const cube of state.cubes) {
    if (typeof cube.privateOwnerId !== 'number' || !cube.themeId) continue;
    const store = state.chains.stores[`${cube.id}:0`];
    const stock = store
      ? Object.values(store).reduce((a, v) => a + Math.max(0, Math.floor(v ?? 0)), 0)
      : 0;
    const ads = state.privateAds.filter((a) => a.cubeId === cube.id);
    const seat = ads.length
      ? `مقاعد ${seatsCountAr(ads.filter((a) => a.filledBy !== null).length)} من ${seatsObjectCountAr(ads.length)}`
      : 'لا مقعد معلن';
    stewardshipAr.push(
      `رعاية ${themeNameAr(cube.themeId)} عند ${nameOf(state, cube.privateOwnerId)}:\nمخزون ${unitsCountAr(stock)}، ${seat}${stock < 10 ? '\n— خطر توقف لنقص المخزون' : ''}`);
    if (stewardshipAr.length >= 5) break;
  }
  if (!stewardshipAr.length) {
    stewardshipAr.push('رعاية منشآت: لسه مفيش — لا منشأة خاصة قائمة بعد');
  }

  // 5) Emergent events: causes from real shortage/surplus/hunger,
  // never a random crisis manufactured to force a login.
  const emergentAr: string[] = [];
  if (state.hungerFlag || (state.lastMonthStats?.unmetFood ?? 0) > 0) {
    emergentAr.push(`حدث ناشئ: غذاء غير ملبّى الشهر الماضي ${citizensCountAr(state.lastMonthStats?.unmetFood ?? 0)} — فائض عند\nمالك حقيقي قد ينقذ بعقد`);
  }
  for (const offer of offers.slice(0, 3)) emergentAr.push(`حدث ناشئ: ${offer.reasonAr}`);
  if (!emergentAr.length) {
    emergentAr.push('أحداث ناشئة: لسه مفيش — لا نقص ولا فائض\nولا جوع مسجل الآن');
  }

  // 6) District council: public decisions are the recorded decrees
  // with projected vs actual effect; no invented votes/members.
  // V3.846: title, label, projection and actual each on their own
  // short visual line (احمد 2026-12-17: details in full must not
  // reach 12 words); long recorded text is chunked, never dropped.
  const shortLinesAr = (text: string): string[] =>
    text.split('\n').flatMap((segment) => {
      const words = segment.trim().split(/\s+/).filter(Boolean);
      if (!words.length) return [];
      const chunks: string[] = [];
      for (let i = 0; i < words.length; i += 8) {
        chunks.push(words.slice(i, i + 8).join(' '));
      }
      return chunks;
    });
  const councilAr = state.decrees.length
    ? state.decrees.slice(-3).flatMap((d) => [
        `مجلس حي — قرار شهر ${d.month + 1}:`,
        ...shortLinesAr(d.labelAr),
        'المتوقع:',
        ...shortLinesAr(d.projectedAr),
        'الفعلي:',
        ...shortLinesAr(d.actualAr ?? 'لسه ما حصلش'),
      ])
    : ['مجلس حي: لسه مفيش — لا قرار عام مسجل\nبعد، ولا أصوات مخترعة'];
  // 7) World history: only recorded market story + settled/breached
  // contracts, objective events with cause; absence never erases it.
  const historyAr: string[] = [];
  for (const e of state.marketStory.slice(-3)) historyAr.push(`تاريخ عالم يوم ${e.day}: ${e.textAr}`);
  for (const c of contracts.filter((x) => x.status === 'settled' || x.status === 'breached').slice(-3)) {
    historyAr.push(`تاريخ عالم: عقد مع ${nameOf(state, c.counterpartyCitizenId)} ${c.status === 'settled' ? 'سُوّي' : 'أُخلّ به'} — ${c.reasonAr}`);
  }
  if (!historyAr.length) historyAr.push('تاريخ عالم: لسه مفيش — لا حدث مسجل بعد');
  const ingobia = deriveIngobiaElection(state);
  return { sharedProjectAr, relationsAr, returnSummaryAr, stewardshipAr, emergentAr, councilAr, historyAr, loreAr: [...ingobia.loreAr, ...deriveLoreChapters(state).flatMap(ch=>[`${ch.titleAr} — ${ch.lockAr}${ch.locked?'':`، ${ch.pages.length} صفحات`}`,...ch.pages.map((pg,i)=>`صفحة ${i+1}: ${pg.textAr} [صورة: ${pg.captionAr}]`)])], electionAr: ingobia.electionAr };
}
