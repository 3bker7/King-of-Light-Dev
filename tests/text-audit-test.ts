// Noor Al-Shaab — Mega-audit Tier 5 (TEXT & NAMES T1–T8) harness.
// Run: bun tests/text-audit-test.ts
//
// Proves, against the REAL modules, that the 36 audit text defects
// stay fixed:
//  - no developer/technical text in any player-facing string value
//    (Firebase instructions, WebGL, raw enum fallbacks, epoch days)
//  - no stale claims (500-gold start, satisfaction "capped at 50",
//    "coming soon" systems, invented ticker causes)
//  - one canonical name per thing across registry + citizen speech
//    (سوق المدينة, بئر البترول, صائغ المجوهرات, خضروات, مخزن المدينة)
//  - labels that match the computed value (food 45%, variety rule,
//    world day = a real day)
//  - auth errors mapped to plain Arabic, never raw SDK text
//  - monotony: working/break/prayer speech and citizen why-lines and
//    advisor lines vary by real state, not by dice
//  - anchor: fresh-kingdom satisfaction EXACTLY 85
import { readFileSync } from 'node:fs';
import { STRINGS, nameOrFallbackAr } from '../repo/src/game/strings';
import { createFreshGameState } from '../repo/src/game/gameState';
import { advisorBriefing } from '../repo/src/game/advisor';
import { explainCitizenDrive } from '../repo/src/game/decisions';
import { playerAuthErrorAr } from '../repo/src/net/worldAuth';
import {
  PACKAGES_INTRO_CARD,
  POSSESSIONS_INTRO_CARD,
  SKINS_STORE_INTRO_CARD,
} from '../repo/src/game/themePackages';
import {
  THEME_ARRIVED_TEXT,
  THEME_ARRIVED_TEXT_2,
  THEME_GOING_TEXT,
  PRAYING_VARIANTS,
  formatAgentSpeechVariant,
  formatBreakSpeechVariant,
} from '../repo/src/world3d/peopleAgents';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
  } else {
    fail++;
    failures.push(detail ? `${name} (${detail})` : name);
  }
}

/** Recursively collect every string value in a player-facing table. */
function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    out.push(value);
  } else if (typeof value === 'function') {
    // Template functions are exercised separately where they matter.
  } else if (Array.isArray(value)) {
    for (const v of value) collectStrings(v, out);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectStrings(v, out);
  }
}

const playerStrings: string[] = [];
collectStrings(STRINGS, playerStrings);
collectStrings(THEME_GOING_TEXT, playerStrings);
collectStrings(THEME_ARRIVED_TEXT, playerStrings);
collectStrings(THEME_ARRIVED_TEXT_2, playerStrings);
collectStrings(PRAYING_VARIANTS, playerStrings);
collectStrings(PACKAGES_INTRO_CARD, playerStrings);
collectStrings(SKINS_STORE_INTRO_CARD, playerStrings);
collectStrings(POSSESSIONS_INTRO_CARD, playerStrings);

// ---------- Banned developer / stale / divergent tokens ----------
const BANNED: Array<[string, string]> = [
  ['Firebase', 'B1/B2 developer brand in player text'],
  ['FIRESTORE', 'B1 developer file in player text'],
  ['WebGL', 'B7 developer term'],
  ['أسكنات', 'C11 misspelled transliteration'],
  ['السوق الكبير', 'C3 divergent market name'],
  ['محاصيل', 'C1 divergent crops name'],
  ['قهوة', 'C5 nonexistent product'],
  ['البوت', 'B3 developer jargon in the bank fax'],
  ['محاكاة الغياب', 'B8 machinery word in the away modal'],
  ['القصر الملكي', 'C9 invented third palace name'],
  ['رايح يشتغل', 'C10 lone dialect line'],
  ['محل الصياغة', 'C4 divergent jeweler name'],
  ['النفط', 'C2 divergent oil name'],
  ['يوم عالم', 'D5 unexplained world-day unit'],
  ['خزنة المملكة', 'C6 losing treasury spelling'],
  ['المستودع', 'C7 warehouse name collision'],
  ['قريباً', 'A2 "coming soon" promise'],
  ['نظام النزلاء الكامل قادم', 'A1 "coming soon" promise'],
  ['مسقوف عند 50', 'stale arrears claim (Tier 2 S3 removed the cap)'],
  ['بسبب قلة المعروض', 'D3 invented ticker cause'],
  ['بسبب وفرة المعروض', 'D3 invented ticker cause'],
  ['بـ 500 ذهب', 'stale starting gold (Tier 4 set 1,500)'],
  ['مركز لوجستي', 'A3 nonexistent warehouse aura'],
];
for (const [token, why] of BANNED) {
  const hit = playerStrings.find((s) => s.includes(token));
  check(`BANNED: no player string contains «${token}»`, hit === undefined, `${why}: ${hit ?? ''}`);
}

// B1: the rendered Firebase setup instructions are gone from the
// overlay source; the developer note lives in a comment only.
const overlaySrc = readFileSync(
  new URL('../repo/src/components/SharedWorldOverlay.tsx', import.meta.url),
  'utf8'
);
const overlayFlat = overlaySrc.replace(/\s+/g, ' ');
check(
  'B1: overlay no longer renders setup instructions to players',
  !overlayFlat.includes('إعدادات Firebase في ملف') &&
    overlayFlat.includes('العالم المشترك غير مفعّل في هذه النسخة بعد')
);

// ---------- Canonical names (C1–C11, T5) ----------
check('C3: registry names the grand market سوق المدينة', STRINGS.themes.grand_market.name === 'سوق المدينة');
check(
  'C3: citizen speech uses سوق المدينة both ways',
  THEME_GOING_TEXT.grand_market.includes('سوق المدينة') &&
    THEME_ARRIVED_TEXT.grand_market.includes('سوق المدينة')
);
check(
  'C2: oil is البترول in registry, resource and speech',
  STRINGS.themes.oil_well.name === 'بئر بترول' &&
    STRINGS.resources.oil === 'البترول' &&
    THEME_GOING_TEXT.oil_well.includes('بترول') &&
    THEME_ARRIVED_TEXT.oil_well.includes('بترول')
);
check(
  'C4: jeweler speech uses the registry profession',
  THEME_GOING_TEXT.jeweler.includes('صائغ المجوهرات') &&
    THEME_ARRIVED_TEXT.jeweler.includes('صائغ المجوهرات')
);
check(
  'C5: café speech serves drinks, not coffee',
  THEME_ARRIVED_TEXT.cafe.includes('المشروبات')
);
check('C10: hotel going line is formal and role-free', THEME_GOING_TEXT.hotel === 'في طريقه إلى الفندق');
check(
  'C7: warehouse building renamed مخزن المدينة in registry + speech',
  STRINGS.themes.warehouse_bldg.name === 'مخزن المدينة' &&
    THEME_GOING_TEXT.warehouse_bldg.includes('مخزن المدينة')
);
check(
  'C1: café chain text says الخضروات',
  STRINGS.themes.cafe.summary.includes('خضروات')
);

// ---------- Truthful labels (D1–D5, D7, T8) ----------
check('D1: food label carries its real 45% weight', STRINGS.people.needsFood.includes('45%'));
check(
  'D2: variety label no longer claims "two types"',
  !STRINGS.people.entertainmentVariety.includes('نوعان')
);
check(
  'A4: bourse subtitles are mode-aware',
  STRINGS.bourse.subtitle.includes('يوم لعبة') &&
    STRINGS.bourse.subtitleWorld.includes('يوم حقيقي')
);
check(
  'D4: subtitle no longer states a flat 70% sell price',
  !STRINGS.bourse.subtitle.includes('الأساسي 70%') &&
    !STRINGS.bourse.subtitleWorld.includes('الأساسي 70%')
);
check(
  'D3: ticker templates assert no invented supply cause',
  !STRINGS.bourse.tickerUp('fish', 5).includes('بسبب') &&
    !STRINGS.bourse.tickerDown('fish', 5).includes('بسبب')
);
check(
  'D7: mosque summary bounds its +30 inside the entertainment cap',
  STRINGS.themes.mosque.summary.includes('ضمن حدّ الترفيه')
);
check(
  'A3: warehouse summary states its real storage effect',
  STRINGS.themes.warehouse_bldg.summary.includes('سعة تخزين')
);
check(
  'A5: clinic + school summaries name their current systems',
  STRINGS.themes.clinic.summary.includes('رسوم علاج') &&
    STRINGS.themes.school.summary.includes('تعلّم الأطفال')
);
check(
  'A1: hotel summary carries no "coming" promise',
  !STRINGS.themes.hotel.summary.includes('قادم')
);
check(
  'A2: level-3 modal describes shipped systems',
  !STRINGS.modals.level3Body.includes('سيظهر') &&
    STRINGS.modals.level3Body.includes('تأشيرات')
);

// ---------- B9: the one name fallback ----------
check(
  'B9: fallback returns the real name when present',
  nameOrFallbackAr('مخبز', 'theme') === 'مخبز'
);
check(
  'B9: fallback is a neutral Arabic word, never the raw id',
  nameOrFallbackAr(undefined, 'theme') === 'مبنى' &&
    nameOrFallbackAr(undefined, 'objective') === 'هدف' &&
    nameOrFallbackAr(undefined, 'resource') === 'مورد'
);

// ---------- B2: auth errors are player Arabic ----------
const sdkError = new Error('Firebase: Error (auth/wrong-password).');
const mapped = playerAuthErrorAr(sdkError, 'احتياطي');
check(
  'B2: SDK error maps to Arabic with no plumbing showing',
  mapped.includes('بيانات الدخول غير صحيحة') &&
    !mapped.includes('Firebase') &&
    !mapped.includes('auth/')
);
check(
  'B2: config-off error maps to the not-enabled sentence',
  playerAuthErrorAr(new Error('العالم المشترك غير مُفعّل في هذه النسخة'), 'x').includes(
    'غير مفعّل في هذه النسخة بعد'
  )
);
check(
  'B2: unknown errors fall back to the caller sentence',
  playerAuthErrorAr(new Error('something odd'), 'تعذر تسجيل الدخول') === 'تعذر تسجيل الدخول'
);

// ---------- E2: world speech variation ----------
const workingLines = new Set<string>();
for (let id = 1; id <= 24; id++) {
  workingLines.add(formatAgentSpeechVariant('working', id, 7, 'bakery'));
}
check(
  'E2: workers at the same bakery no longer share one line',
  workingLines.size >= 2,
  `distinct=${workingLines.size}`
);
check(
  'E2: every working variant is one of the truthful set',
  [...workingLines].every(
    (l) =>
      l === THEME_ARRIVED_TEXT.bakery ||
      l === THEME_ARRIVED_TEXT_2.bakery ||
      l === 'يمارس عمله عند المخبز'
  )
);
const breakLines = new Set<string>();
for (let id = 1; id <= 24; id++) {
  breakLines.add(formatBreakSpeechVariant('cafe', id, 7));
}
check('E2: break speech varies per citizen', breakLines.size >= 2, `distinct=${breakLines.size}`);
check(
  'E2: prayer has three distinct truthful variants',
  new Set(PRAYING_VARIANTS).size === 3
);

// ---------- E1: why-lines vary by real state ----------
{
  const s = createFreshGameState(1_000_000);
  check('ANCHOR: fresh satisfaction is exactly 85', s.satisfaction === 85, `got ${s.satisfaction}`);
  const base = s.citizens.find((c) => c.jobCubeId === null) ?? s.citizens[0];
  const broke = { ...base, jobCubeId: null, jobThemeId: null, wealth: 5 };
  const saved = { ...base, jobCubeId: null, jobThemeId: null, wealth: 900 };
  const stateSlice = {
    citizens: s.citizens,
    cubes: s.cubes,
    warehouse: s.warehouse,
    population: s.population,
    totalMonths: s.totalMonths,
    eternalRecord: s.eternalRecord,
  };
  const brokeLine = explainCitizenDrive(broke, stateSlice);
  const savedLine = explainCitizenDrive(saved, stateSlice);
  check(
    'E1: a broke jobless citizen reads differently from one with savings',
    brokeLine.topFactor === 'work' &&
      savedLine.topFactor === 'work' &&
      brokeLine.lineAr !== savedLine.lineAr,
    `broke="${brokeLine.lineAr}" saved="${savedLine.lineAr}"`
  );
  const farmCube = s.cubes.find((c) => c.owner === 'player' && c.themeId !== null);
  let tenureDiffers = false;
  if (farmCube) {
    for (const c of s.citizens) {
      const newHand = {
        ...c,
        jobCubeId: farmCube.id,
        jobThemeId: farmCube.themeId,
        jobSinceMonth: s.totalMonths,
      };
      const veteran = { ...newHand, jobSinceMonth: s.totalMonths - 12 };
      const newLine = explainCitizenDrive(newHand, stateSlice);
      const vetLine = explainCitizenDrive(veteran, stateSlice);
      if (
        newLine.topFactor === 'work' &&
        vetLine.topFactor === 'work' &&
        newLine.lineAr !== vetLine.lineAr
      ) {
        tenureDiffers = true;
        break;
      }
    }
  }
  check(
    'E1: job tenure changes the employed why-line',
    tenureDiffers,
    'no citizen showed a tenure-driven work line'
  );
}

// ---------- E4 + stale: advisor arrears line ----------
{
  const s1 = createFreshGameState(2_000_000);
  s1.arrears = 100;
  const s2 = createFreshGameState(2_000_000);
  s2.arrears = 900;
  const line1 = advisorBriefing(s1).lines.find((l) => l.textAr.includes('متأخرات'));
  const line2 = advisorBriefing(s2).lines.find((l) => l.textAr.includes('متأخرات'));
  check(
    'E4/stale: arrears line exists, drops the dead cap-50 claim, varies by arrears band',
    !!line1 &&
      !!line2 &&
      !line1.textAr.includes('مسقوف عند 50') &&
      line1.textAr !== line2.textAr,
    `small="${line1?.textAr}" large="${line2?.textAr}"`
  );
}

console.log(`\n==== TEXT AUDIT (TIER 5) RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) {
  console.log('failures:', failures.join(' | '));
  process.exit(1);
}
