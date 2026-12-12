// V3.100 — daily bond (احمد: players return daily for real fun,
// not fake temporary rewards, and not build-and-leave).
// Five derived views over REAL state only: shared project,
// relationship ledger, return summary, facility stewardship and
// emergent economic events. Nothing is stored, no points, no
// streak, no absence punishment: a missing record reads
// «غير منشور», never an invented reason to return.
import type { GameState } from './types';
import { deriveSupplyOffers } from './supplyContracts';

export interface DailyBond {
  sharedProjectAr: string[];
  relationsAr: string[];
  returnSummaryAr: string[];
  stewardshipAr: string[];
  emergentAr: string[];
}

const nameOf = (s: GameState, id: number) =>
  s.citizens.find((c) => c.id === id)?.name ?? 'غير معروف';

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
        `مشروع مشترك: ${nameOf(state, req.citizenId)} يطلب ${req.businessThemeId} — إجمالي ${req.planTotal ?? req.totalCost} ذهب، طلب مشاركة خزينة ${req.grantAsk ?? 0}`,
        `مراحل: تمويل ثم بناء ثم تشغيل؛ مقاعد خاصة ممتلئة ${filled} وشاغرة ${vacant} — ناس حقيقية تنتظر قرارك لا جائزة تنتهي`,
      ]
    : due.length
      ? [`مشروع مشترك قائم: ${due.length} عقد مستحق مع ${[...new Set(due.map((c) => nameOf(state, c.counterpartyCitizenId)))].join('، ')} — نتيجته تغير غدًا`]
      : ['مشروع مشترك: غير منشور — لا طلب مشروع ولا عقد قائم بعد'];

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
        `علاقة موثقة مع ${nameOf(state, id)}: مسوّاة ${r.settled}، مخلّة ${r.breached}، قائمة ${r.due}`)
    : ['سجل علاقات: غير منشور — أول عقد يبني أول علاقة موثقة'];

  // 3) Return summary: what changed, who is affected, what
  // decision matters now — from the recorded absence aggregate.
  const shielded = (state.absenceShieldUntilDay ?? 0) >= state.day;
  const returnSummaryAr = [
    shielded
      ? `ملخص عودة: درع انشقاق الغياب قائم حتى يوم ${state.absenceShieldUntilDay} — لا عقوبة غياب ولا مصادرة`
      : 'ملخص عودة: العالم يتحرك بقراراتك وناسه، بلا عقوبة غياب',
    due.length
      ? `قرار يهم الآن: ${due.length} عقد مستحق أوله مع ${nameOf(state, due[0].counterpartyCitizenId)}`
      : offers.length
        ? `قرار يهم الآن: ${offers.length} عرض اعتماد حقيقي أوله: ${offers[0].reasonAr}`
        : 'قرار يهم الآن: لا عقد ولا عرض قائم — غير منشور لا مخترع',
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
      ? `مقاعد ${ads.filter((a) => a.filledBy !== null).length}/${ads.length}`
      : 'لا مقعد معلن';
    stewardshipAr.push(
      `رعاية ${cube.themeId} عند ${nameOf(state, cube.privateOwnerId)}: مخزون ${stock}، ${seat}${stock < 10 ? ' — خطر توقف لنقص المخزون' : ''}`);
    if (stewardshipAr.length >= 5) break;
  }
  if (!stewardshipAr.length) {
    stewardshipAr.push('رعاية منشآت: غير منشور — لا منشأة خاصة قائمة بعد');
  }

  // 5) Emergent events: causes from real shortage/surplus/hunger,
  // never a random crisis manufactured to force a login.
  const emergentAr: string[] = [];
  if (state.hungerFlag || (state.lastMonthStats?.unmetFood ?? 0) > 0) {
    emergentAr.push(`حدث ناشئ: غذاء غير ملبّى ${state.lastMonthStats?.unmetFood ?? 0} — فائض عند مالك حقيقي قد ينقذ بعقد`);
  }
  for (const offer of offers.slice(0, 3)) emergentAr.push(`حدث ناشئ: ${offer.reasonAr}`);
  if (!emergentAr.length) {
    emergentAr.push('أحداث ناشئة: غير منشور — لا نقص ولا فائض ولا جوع مسجل الآن');
  }

  return { sharedProjectAr, relationsAr, returnSummaryAr, stewardshipAr, emergentAr };
}
