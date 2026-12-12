/**
 * V3.89 gradual defection (dev only, over V3.88/3149dd7).
 * Law: households judged on their own life (not the kingdom average),
 * king decisions land per household, warnings grade 1→2→3→4 with
 * Arabic reasons before anyone leaves, absence shield freezes stages
 * and exits, ready households seek the NEAREST better king by visa or
 * leave together next month, no war, children never stranded.
 * Simulation: opposing king decisions on the same household + absence.
 * Run: bun tests/v389-gradual-defection-test.ts
 */
import { createFreshGameState } from '../src/game/gameState';
import {
  assessHousehold,
  createDefectionBook,
  executeReadyDefectionExits,
  runDefectionMonth,
  sanitizeDefectionBookOnHydrate,
  type DefectionBook,
  type DefectionContext,
} from '../src/game/defection';
import { pickVisaApplicants } from '../src/game/visas';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import type { Citizen } from '../src/game/types';
import type { WorldKingdom } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const base = createFreshGameState(1_000_000);
const template = base.citizens[0];
function cit(id: number, householdId: number, patch: Partial<Citizen>): Citizen {
  return {
    ...template,
    id,
    name: `مواطن${id}`,
    householdId,
    spouseId: null,
    parentIds: null,
    birthMonth: -30,
    homeCubeId: 130,
    jobCubeId: 130,
    jobThemeId: 'farm',
    wealth: 100,
    opinionOfKing: 0,
    needHistory7: [80, 80, 80],
    cvFiled: false,
    cvFiledMonth: null,
    lastVisaMonth: null,
    illness: null,
    inCamp: false,
    deniedLandMonth: null,
    ...patch,
  } as Citizen;
}
/** The same family under two opposite kings. */
function sufferingFamily(): Citizen[] {
  return [
    cit(1, 10, { homeCubeId: null, jobCubeId: null, jobThemeId: null, wealth: 5, opinionOfKing: -80, needHistory7: [10, 15, 10], cvFiled: true, cvFiledMonth: 0 }),
    cit(2, 10, { homeCubeId: null, jobCubeId: null, jobThemeId: null, wealth: 5, opinionOfKing: -70, needHistory7: [10, 15, 10], cvFiled: true, cvFiledMonth: 0 }),
    cit(3, 10, { birthMonth: -8, homeCubeId: null, jobCubeId: null, jobThemeId: null, wealth: 0, needHistory7: [10, 10] }),
  ];
}
function thrivingFamily(): Citizen[] {
  return [
    cit(1, 10, { wealth: 300, opinionOfKing: 70, needHistory7: [95, 95, 95] }),
    cit(2, 10, { wealth: 300, opinionOfKing: 60, needHistory7: [95, 95, 95] }),
    cit(3, 10, { birthMonth: -8, wealth: 0, needHistory7: [95, 95] }),
  ];
}
const extractive: DefectionContext = {
  totalMonths: 10, satisfaction: 30, reputation: 30,
  taxPolicy: { mode: 'take', percent: 50 }, arrears: 400,
};
const inclusive: DefectionContext = {
  totalMonths: 10, satisfaction: 85, reputation: 85,
  taxPolicy: { mode: 'grant', percent: 50 }, arrears: 0,
};

// 1. Opposing decisions: same household, opposite outcomes.
{
  const bad = assessHousehold(10, sufferingFamily(), extractive);
  const good = assessHousehold(10, thrivingFamily(), inclusive);
  check('extractive king: household loyalty collapses', bad.score < 45, `score=${bad.score}`);
  check('inclusive king: same household stays loyal', good.score >= 70, `score=${good.score}`);
  check('Arabic reasons name the causes', bad.reasonsAr.length >= 2 && /[\u0600-\u06FF]/.test(bad.reasonsAr.join(' ')), bad.reasonsAr.join('|'));
  check('reasons name king decisions (tax/arrears)', bad.reasonsAr.some((r) => r.includes('اقتطاع') || r.includes('متأخرات')), bad.reasonsAr.join('|'));
}

// 2. Not the kingdom average: poor vs rich under the SAME king/context,
//    and a tax take hits the poor household harder.
{
  const poor = [cit(1, 20, { wealth: 10 }), cit(2, 20, { wealth: 10 })];
  const rich = [cit(3, 30, { wealth: 900 }), cit(4, 30, { wealth: 900 })];
  const neutral: DefectionContext = { totalMonths: 10, satisfaction: 55, reputation: 55, taxPolicy: { mode: 'none', percent: 0 }, arrears: 0 };
  const taxed: DefectionContext = { ...neutral, taxPolicy: { mode: 'take', percent: 50 } };
  const poorNeutral = assessHousehold(20, poor, neutral).score;
  const richNeutral = assessHousehold(30, rich, neutral).score;
  check('same average, different households score differently', richNeutral > poorNeutral, `${poorNeutral} vs ${richNeutral}`);
  const poorHit = poorNeutral - assessHousehold(20, poor, taxed).score;
  const richHit = richNeutral - assessHousehold(30, rich, taxed).score;
  check('tax take hits poor household harder than rich', poorHit > richHit, `${poorHit} vs ${richHit}`);
}

// 3. Gradual stages: 1→2→3→4 over four months, warnings each month,
//    nobody leaves before ready + one month, then whole family exits.
{
  let book: DefectionBook | undefined = undefined;
  const family = sufferingFamily();
  const stages: number[] = [];
  let sawArabicWarning = false;
  for (let m = 10; m <= 13; m++) {
    const res = runDefectionMonth(book, family, { ...extractive, totalMonths: m }, false);
    book = res.book;
    stages.push(book.households[10]?.stage ?? 0);
    if (res.lines.some((l) => /تحذير|تذمّر|جاهزة للانشقاق/.test(l.textAr))) sawArabicWarning = true;
    const early = executeReadyDefectionExits(book, family, { ...extractive, totalMonths: m }, false);
    check(`no exit at stage ${stages[stages.length - 1]} (month ${m})`, early.departed.length === 0);
  }
  check('stages climb one per month 1,2,3,4', stages.join(',') === '1,2,3,4', stages.join(','));
  check('graded Arabic warnings issued', sawArabicWarning);
  const exit = executeReadyDefectionExits(book, family, { ...extractive, totalMonths: 14 }, false);
  check('ready household leaves together incl. child', exit.departed.length === 3 && exit.remaining.length === 0);
  check('departure logged with Arabic destination', exit.book.departures.length === 1 && /خروج/.test(exit.book.departures[0].destinationAr));
  check('reputation pays for a defection', exit.reputationDelta === -2);
}

// 4. Recovery: fixing conditions lowers the stage, no departure.
{
  let book: DefectionBook | undefined = undefined;
  for (let m = 10; m <= 11; m++) {
    book = runDefectionMonth(book, sufferingFamily(), { ...extractive, totalMonths: m }, false).book;
  }
  check('stage 2 before recovery', book!.households[10]?.stage === 2);
  const healed = runDefectionMonth(book, thrivingFamily(), { ...inclusive, totalMonths: 12 }, false);
  check('inclusive recovery drops stage to 0', !healed.book.households[10], JSON.stringify(healed.book.households));
}

// 5. Absence shield: stages freeze, exits blocked, report on return.
{
  let book: DefectionBook | undefined = undefined;
  for (let m = 10; m <= 13; m++) {
    book = runDefectionMonth(book, sufferingFamily(), { ...extractive, totalMonths: m }, false).book;
  }
  check('ready before absence', book!.households[10]?.stage === 4);
  for (let m = 14; m <= 16; m++) {
    const res = runDefectionMonth(book, sufferingFamily(), { ...extractive, totalMonths: m }, true);
    book = res.book;
    check(`shield month ${m}: stage frozen at 4`, book.households[10]?.stage === 4 && res.shielded);
    const exit = executeReadyDefectionExits(book, sufferingFamily(), { ...extractive, totalMonths: m }, true);
    check(`shield month ${m}: no exit while king away`, exit.departed.length === 0);
  }
  check('shielded months counted', book!.shieldedMonths === 3, `${book!.shieldedMonths}`);
  const back = runDefectionMonth(book, sufferingFamily(), { ...extractive, totalMonths: 17 }, false);
  check('return report names the absence shield', back.lines.some((l) => l.textAr.includes('درع الغياب')), back.lines.map((l) => l.textAr).join('|'));
}

// 6. Visa: only ready households, to the NEAREST better king.
{
  const readyAdult = cit(1, 10, { wealth: 200 });
  const calmAdult = cit(2, 20, { wealth: 200 });
  const book = createDefectionBook();
  book.households[10] = { stage: 4, score: 20, reasonsAr: ['غذاء الأسرة ضعيف'], readySinceMonth: 9, lastMonth: 10 };
  book.lastMonth = 10;
  const state = {
    citizens: [readyAdult, calmAdult], totalMonths: 10, satisfaction: 10,
    reputation: 40, borderOpen: true, kingdomPath: base.kingdomPath, defection: book,
  };
  const near: WorldKingdom = { uid: 'near', nameAr: 'القريبة', wx: 1, wy: 0, reputation: 65 } as WorldKingdom;
  const far: WorldKingdom = { uid: 'far', nameAr: 'البعيدة', wx: 5, wy: 0, reputation: 99 } as WorldKingdom;
  const picks = pickVisaApplicants(state as never, [far, near], { wx: 0, wy: 0 }, 'me');
  check('ready household seeks nearest better king', picks.length === 1 && picks[0].toUid === 'near', JSON.stringify(picks));
  check('non-ready household not sent by kingdom average', picks.every((p) => p.citizenId === 1));
  check('visa reason is the Arabic defection reason', picks[0]?.reasonAr.includes('انشقاق تدريجي') ?? false, picks[0]?.reasonAr);
  const worse: WorldKingdom = { uid: 'worse', nameAr: 'الأسوأ', wx: 1, wy: 0, reputation: 50 } as WorldKingdom;
  check('no better king = no visa (exit path instead)', pickVisaApplicants(state as never, [worse], { wx: 0, wy: 0 }, 'me').length === 0);
}

// 7. Monthly loop integration: book born, warnings in advisor briefing.
{
  const s = createFreshGameState(1_000_000);
  const citizens = s.citizens.map((c) => ({
    ...c, opinionOfKing: -90, needHistory7: [0, 0, 0], wealth: 0,
    homeCubeId: null, jobCubeId: null, jobThemeId: null,
  })) as Citizen[];
  const mp = runMonthlyProcessor({
    cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
    inflationIndex: s.inflationIndex, population: citizens.length,
    gold: s.gold, arrears: 500, salarySystem: s.salarySystem,
    kingsCoin: s.kingsCoin, level: s.level, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold, kingdomPath: s.kingdomPath,
    borderOpen: true, citizenWealth: 0, citizens,
    nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes, policeRecords: s.policeRecords,
    monthlyBusinessTax: 0, landRequests: s.landRequests, privateAds: s.privateAds,
    lastSpentMonth: s.lastSpentMonth, lastMonthStats: s.lastMonthStats,
    palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust,
    bankLoans: s.bankLoans, peoplesBank: s.peoplesBank,
    constructionIstisna: s.constructionIstisna,
    taxPolicy: { mode: 'take', percent: 50 }, decrees: s.decrees,
    advisorBriefing: null, provinces: s.provinces, camp: s.camp,
    provinceEvents: s.provinceEvents, hungerFlag: true, isOffline: false,
    eternalRecord: s.eternalRecord, departureRecord: s.departureRecord,
    estates: s.estates, cemetery: s.cemetery,
    inheritanceTrusts: s.inheritanceTrusts,
    inheritanceTrustsSilver: s.inheritanceTrustsSilver,
    assetShares: s.assetShares, shareOffers: s.shareOffers,
    decisionLog: s.decisionLog, cultureVector: s.cultureVector,
    cultureLedger: s.cultureLedger, mizanSnapshots: s.mizanSnapshots,
    wagePressure: s.wagePressure, health: s.health, chains: s.chains,
    populationLedger: s.populationLedger, day: 31,
    satisfaction: 20, reputation: 25, absenceShield: false,
  });
  check('monthly loop creates defection book', !!mp.defection && mp.summary.defection.warnedHouseholds > 0,
    JSON.stringify(mp.summary.defection));
  check('advisor briefing carries graded Arabic warning',
    (mp.advisorBriefing?.lines ?? []).some((l) => /تذمّر|تحذير انشقاق|جاهزة للانشقاق/.test(l.textAr)),
    (mp.advisorBriefing?.lines ?? []).map((l) => l.textAr).join('|').slice(0, 300));
  check('first month nobody defects (gradual)', mp.summary.defection.departedCitizens === 0);
}

// 8. Save/absence integration: offline months shielded, book persists;
//    caretaker (shield off) months are not frozen.
{
  const s = createFreshGameState(1_000_000);
  const citizens = s.citizens.map((c, i) => ({
    ...c, householdId: i < 2 ? 777 : c.householdId,
    opinionOfKing: -90, needHistory7: [0, 0, 0], wealth: 0,
    homeCubeId: null, jobCubeId: null, jobThemeId: null,
  })) as Citizen[];
  const book = createDefectionBook();
  book.households[777] = { stage: 4, score: 15, reasonsAr: ['غذاء الأسرة ضعيف'], readySinceMonth: 0, lastMonth: 0 };
  book.lastMonth = 0;
  const state = { ...s, citizens, population: citizens.length, citizenWealth: 0, satisfaction: 20, reputation: 25, taxPolicy: { mode: 'take' as const, percent: 50 }, arrears: 500, defection: book };
  const saved = serializeGameState(state as never, 1_000_000);
  check('book serialized into save', !!saved.defection?.households[777]);
  const away = simulateOfflineProgress(saved, 1_000_000 + 216_000_000);
  check('absence shield: no defection departure offline',
    (away.restored.defection?.departures.length ?? 0) === 0,
    JSON.stringify(away.restored.defection?.departures));
  check('absence shield: shielded months recorded',
    (away.restored.defection?.shieldedMonths ?? 0) >= 1,
    `${away.restored.defection?.shieldedMonths}`);
  const caretaker = simulateOfflineProgress(saved, 1_000_000 + 216_000_000, { absenceShield: false, legacySimulation: true });
  check('caretaker kingdom not shielded (exit executes)',
    (caretaker.restored.defection?.departures.length ?? 0) >= 1,
    JSON.stringify(caretaker.restored.defection));
}

// 9. Hydrate hardening: forged book clamped.
{
  const forged = sanitizeDefectionBookOnHydrate({
    households: { 5: { stage: 99, score: -500, reasonsAr: ['x', 7], readySinceMonth: 3, lastMonth: 3 } },
    lastMonth: 3, shieldedMonths: -2, departures: 'nope',
  });
  check('forged stage/score clamped', forged.households[5].stage === 4 && forged.households[5].score === 0);
  check('forged shield/departures sanitized', forged.shieldedMonths === 0 && forged.departures.length === 0);
}

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
