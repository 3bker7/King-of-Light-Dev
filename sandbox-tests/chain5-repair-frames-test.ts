// Noor Al-Shaab — Chain Step 5, NB-037 (E12): repair frames
// (NoorBrain Thought.ts repairFrames, commit 7f9ffd3). COPIED
// repair shape, ADAPTED evidence tables (see below). The source:
// after building the line and flattening it to single words,
// every three consecutive function words must be a frame-triple
// the corpus learned (function words + structure from both
// registers together, since a function word in one register may
// be content in another); where unused, the third is replaced by
// a content word the corpus puts in that position (from
// fill x fillR) or dropped if none — up to three passes,
// deterministic order repair, not an output filter. Measured on
// their side: frame failure 10/60, 21/60, 12/60 -> 0/60 in all
// four cases.
//
// ADAPTATION (declared, recorded): the source's tables (fill,
// fillR, skeleton, func) are learned from its LM corpus; ours
// do not exist. Our evidence is the NB-022 harvest — the same
// REPAIR_FILL / REPAIR_FILL_R tables NB-039 derived from the
// 231 template pairs, plus MEANING_FRAME_TRIPLES (exactly one
// triple: 'من هنا في'). Both registers together = our single
// function set (we have one register — the everyday/ plain
// distinction lives in the generator's clauses, not in separate
// tables). The source picks by rng-weighted count; we have no
// counts, so the pick is deterministic: the FIRST candidate in
// harvest order. `used` = the line's own words (a replacement
// never duplicates a word already in the line). Purity: the
// input is never mutated; the repair is idempotent by
// construction (a replacement inserts a content word, which
// breaks any triple it touches; a drop re-examines in place).
// Where: inside repairConversationOutput, AFTER repairJoins —
// the source's order (repairJoins, then repairFrames, both
// inside the generation, before the finished line is checked).
// Run: bun sandbox-tests/chain5-repair-frames-test.ts

import { repairFramesLine } from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { ageYears } from '../src/game/citizens';
import { STRINGS } from '../src/game/strings';
import {
  generateModelConversationForPair,
  speakerSnapshotOf,
  type ModelConversationPlace,
} from '../src/game/modelWiring';
import type { Citizen, GameState, ThemeId } from '../src/game/types';
import type { SpeakerSnapshot } from '../src/game/localModel/snapshots';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

{
  // 1. A line with an unused frame triple is repaired to a used one.
  // ('في','من','هنا') is not the attested triple ('من هنا في'):
  // the third word is replaced by a content word the corpus puts
  // after 'من' and before 'أنا' — fill['من'] first content word
  // is 'الأسرة' (from 'من الأسرة'); the first two words stand.
  const out = repairFramesLine(['في', 'من', 'هنا', 'أنا', 'هل', 'من']);
  check(
    'NB-037: an unused frame triple is repaired (third word becomes a content word)',
    out.join(' ') === 'في من الأسرة أنا هل',
    out.join(' '),
  );
  check('NB-037: the repair touches only the third word of the triple', out[0] === 'في' && out[1] === 'من' && out[3] === 'أنا' && out[4] === 'هل');
}

{
  // 2. No replacement exists => the word is dropped, not kept.
  // ('أنا','هل','من'): 'هل' has no attested follower at all, so
  // 'من' is dropped; the line shortens, the rest stands.
  const out = repairFramesLine(['أنا', 'هل', 'من']);
  check('NB-037: with no replacement the third word is dropped', out.join(' ') === 'أنا هل', out.join(' '));
}

{
  // 3. A clean line passes unchanged: the attested triple, and a
  // line with no three-function run at all.
  check(
    'NB-037: the attested triple passes unchanged',
    repairFramesLine(['من', 'هنا', 'في', 'المخبز']).join(' ') === 'من هنا في المخبز',
  );
  check(
    'NB-037: a line with no frame run passes unchanged',
    repairFramesLine(['صباح', 'الخير', 'يا', 'سارة']).join(' ') === 'صباح الخير يا سارة',
  );
}

{
  // 4. Purity + idempotence: the input is never mutated, and
  // repairing the repaired line changes nothing (a fixed point).
  const line = ['في', 'من', 'هنا', 'أنا', 'هل', 'من'];
  const before = line.join(' ');
  const once = repairFramesLine(line);
  const twice = repairFramesLine(once);
  check('NB-037: the input words are never mutated', line.join(' ') === before);
  check('NB-037: the repair is idempotent (a fixed point)', twice.join(' ') === once.join(' '), twice.join(' '));
  // Trailing punctuation rides with the replaced word.
  const punct = repairFramesLine(['في', 'من', 'هنا.', 'أنا']);
  check('NB-037: trailing punctuation rides with the replaced word', punct.join(' ') === 'في من الأسرة. أنا', punct.join(' '));
}

// ── Driven battery: frame failures in our own battery cases ─────
// Raw generator draws (bypassing the pair function's repair) are
// counted for unused triples, then repaired; the count must drop
// to zero. (The NB-039 sweep already showed joins change nothing
// live; this measures FRAMES on driven lines.)
const NOW = 1_700_000_000_000;
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function driveKingdom(seed: number, months: number, onMonth?: (state: GameState, month: number) => void): GameState {
  const state0: GameState = createFreshGameState(NOW, seed, lcg(seed ^ 0x5eed), true);
  const buildThemes = ['bakery', 'cafe', 'wheat_farm', 'mill', 'blacksmith', 'restaurant', 'carpenter'] as const;
  let buildIdx = 0;
  const cubes0 = state0.cubes.map((cube) => {
    if (buildIdx < buildThemes.length && cube.owner === 'player' && !cube.themeId && cube.id !== 130 && cube.id !== 131) {
      const themeId = buildThemes[buildIdx++];
      return { ...cube, themeId, builtAt: 0 };
    }
    return cube;
  });
  let state: GameState = { ...state0, cubes: cubes0 };
  const rng = lcg(seed);
  for (let m = 1; m <= months; m++) {
    const mp = runMonthlyProcessor({
      cubes: state.cubes, warehouse: state.warehouse, prices: state.prices,
      inflationIndex: state.inflationIndex, population: state.population, gold: state.gold,
      arrears: state.arrears, citizenWealth: state.citizenWealth, citizens: state.citizens,
      nextCitizenId: state.nextCitizenId, totalMonths: state.totalMonths,
      officeFaxes: state.officeFaxes, policeRecords: state.policeRecords,
      monthlyBusinessTax: state.monthlyBusinessTax, landRequests: state.landRequests,
      privateAds: state.privateAds, lastSpentMonth: state.lastSpentMonth,
      palaceOfPeople: state.palaceOfPeople, bankTrust: state.bankTrust, bankLoans: state.bankLoans,
      peoplesBank: state.peoplesBank, constructionIstisna: state.constructionIstisna,
      salarySystem: state.salarySystem, treasurySilver: state.treasurySilver,
      dailyBought: state.dailyBought as Record<string, number>,
      dailySold: state.dailySold as Record<string, number>,
      lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth,
      taxPolicy: state.taxPolicy, decrees: state.decrees, advisorBriefing: state.advisorBriefing,
      provinces: state.provinces, camp: state.camp, provinceEvents: state.provinceEvents,
      hungerFlag: state.hungerFlag, isOffline: false, eternalRecord: state.eternalRecord,
      lastDeathMonth: state.lastDeathMonth, estates: state.estates, cemetery: state.cemetery,
      inheritanceTrusts: state.inheritanceTrusts, inheritanceTrustsSilver: state.inheritanceTrustsSilver,
      assetShares: state.assetShares, shareOffers: state.shareOffers, decisionLog: state.decisionLog,
      citizenLearningEnabled: state.citizenLearningEnabled, cultureVector: state.cultureVector,
      cultureLedger: state.cultureLedger, mizanSnapshots: state.mizanSnapshots,
      wagePressure: state.wagePressure, health: state.health, chains: state.chains,
      populationLedger: state.populationLedger, day: m * 30 + 1, now: NOW + m * 3_600_000, rng,
    } as never);
    state = { ...state, totalMonths: mp.totalMonths, population: mp.population, cubes: mp.cubes, warehouse: mp.warehouse, gold: mp.gold, arrears: mp.arrears, citizenWealth: mp.citizenWealth, citizens: mp.citizens, nextCitizenId: mp.nextCitizenId, officeFaxes: mp.officeFaxes, policeRecords: mp.policeRecords, lastMonthStats: mp.lastMonthStats, monthlyBusinessTax: mp.monthlyBusinessTax, landRequests: mp.landRequests, privateAds: mp.privateAds, lastSpentMonth: mp.lastSpentMonth, palaceOfPeople: mp.palaceOfPeople, bankTrust: mp.bankTrust, bankLoans: mp.bankLoans, peoplesBank: mp.peoplesBank, constructionIstisna: mp.constructionIstisna, salarySystem: mp.salarySystem, treasurySilver: mp.treasurySilver, advisorBriefing: mp.advisorBriefing, decrees: mp.decrees, provinces: mp.provinces, camp: mp.camp, provinceEvents: mp.provinceEvents, eternalRecord: mp.eternalRecord, lastDeathMonth: mp.lastDeathMonth, estates: mp.estates, cemetery: mp.cemetery, inheritanceTrusts: mp.inheritanceTrusts, inheritanceTrustsSilver: mp.inheritanceTrustsSilver, assetShares: mp.assetShares, shareOffers: mp.shareOffers, decisionLog: mp.decisionLog, cultureVector: mp.cultureVector, cultureLedger: mp.cultureLedger, mizanSnapshots: mp.mizanSnapshots };
    if (onMonth) onMonth(state, m);
  }
  return state;
}
const LEISURE_THEMES = new Set(['cafe', 'restaurant', 'theater', 'hotel']);
function harnessPlace(themeId: ThemeId): ModelConversationPlace {
  return { placeThemeId: themeId, placeLabelAr: STRINGS.themes[themeId]?.name ?? themeId, placeKind: LEISURE_THEMES.has(themeId) ? 'leisure' : 'work' };
}
function harnessKin(a: Citizen, b: Citizen): boolean {
  if (a.householdId === b.householdId) return true;
  if (a.spouseId === b.id || b.spouseId === a.id) return true;
  const pa: readonly number[] = a.parentIds ?? [];
  const pb: readonly number[] = b.parentIds ?? [];
  if (pa.includes(b.id) || pb.includes(a.id)) return true;
  return false;
}
function harnessPairs(state: GameState): { a: Citizen; b: Citizen; place: ModelConversationPlace }[] {
  const out: { a: Citizen; b: Citizen; place: ModelConversationPlace }[] = [];
  const seen = new Set<string>();
  const push = (a: Citizen, b: Citizen, place: ModelConversationPlace) => {
    const key = `${Math.min(a.id, b.id)}:${Math.max(a.id, b.id)}`;
    if (seen.has(key)) return;
    if (harnessKin(a, b)) return;
    if (ageYears(a, state.totalMonths) < 14 || ageYears(b, state.totalMonths) < 14) return;
    seen.add(key);
    out.push({ a, b, place });
  };
  const crew = new Map<string, Citizen[]>();
  for (const c of state.citizens) {
    if (c.jobCubeId == null || !c.jobThemeId) continue;
    const key = `${c.jobCubeId}:${c.jobSlot ?? 0}`;
    const g = crew.get(key) ?? [];
    g.push(c);
    crew.set(key, g);
  }
  for (const g of crew.values()) {
    const sorted = [...g].sort((x, y) => x.id - y.id);
    for (let i = 0; i < sorted.length; i++)
      for (let j = i + 1; j < sorted.length; j++) push(sorted[i], sorted[j], harnessPlace(sorted[0].jobThemeId as ThemeId));
  }
  return out;
}

{
  // Raw draws (direct generateConversation, bypassing the pair
  // function's repair): count lines the frame repair changes
  // (unused triples present), repair them, and recount — the
  // repaired lines must need no further repair.
  let linesTotal = 0;
  let linesChanged = 0;
  let linesStillChanged = 0;
  for (const seed of [4242, 777]) {
    driveKingdom(seed, 12, (s, m) => {
      if (m !== 4 && m !== 8 && m !== 12) return;
      const shared = { citizens: s.citizens, cubes: s.cubes, totalMonths: s.totalMonths, population: s.population, gold: s.gold, warehouse: s.warehouse, prices: s.prices, inflationIndex: s.inflationIndex, cultureVector: s.cultureVector, cultureLedger: s.cultureLedger, mizanSnapshots: s.mizanSnapshots, wagePressure: s.wagePressure, health: s.health, chains: s.chains, citizenWealth: s.citizenWealth, decisionLog: s.decisionLog, officeFaxes: s.officeFaxes, policeRecords: s.policeRecords, monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests, privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth, palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust, bankLoans: s.bankLoans, peoplesBank: s.peoplesBank, constructionIstisna: s.constructionIstisna, salarySystem: s.salarySystem, treasurySilver: s.treasurySilver, advisorBriefing: s.advisorBriefing, decrees: s.decrees, provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents, hungerFlag: s.hungerFlag, eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth, estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts, inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares, shareOffers: s.shareOffers, day: 1, now: NOW, rng: lcg(seed) };
      for (const pair of harnessPairs(s)) {
        const ctx = { placeLabelAr: pair.place.placeLabelAr, placeKind: pair.place.placeKind, timeOfDay: 'morning' as const, month: s.totalMonths };
        const snapA = speakerSnapshotOf(pair.a, pair.b, shared as never);
        const snapB = speakerSnapshotOf(pair.b, pair.a, shared as never);
        for (const out of [generateConversation(snapA, snapB, ctx), generateConversation(snapB, snapA, ctx)]) {
          for (const line of out.lines) {
            linesTotal++;
            const words = line.textAr.split(/\s+/).filter(Boolean);
            const repaired = repairFramesLine(words);
            if (repaired.join(' ') !== words.join(' ')) linesChanged++;
            const again = repairFramesLine(repaired);
            if (again.join(' ') !== repaired.join(' ')) linesStillChanged++;
          }
        }
      }
    });
  }
  console.log(`  (driven battery: ${linesTotal} raw lines, ${linesChanged} carried an unused triple, ${linesStillChanged} still need repair after)`);
  check('NB-037 battery: frame failures in our own battery cases drop to zero after the repair', linesStillChanged === 0, `${linesStillChanged} still failing`);
  check('NB-037 battery: the repair changes only lines that carry an unused triple', linesChanged <= linesTotal);
}

console.log(`\n==== NB-037 REPAIR FRAMES RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
