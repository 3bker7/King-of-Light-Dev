// Honest-Text Batch — gate suite (sandbox/honest-text).
// Run: bun sandbox-tests/honest-text-test.ts
//
// Pins the Chain-4 follow-up #1 rewrites to the code they describe:
//  A. The `inheritance` B9 card teaches B29 faraid, and the abolished
//     invented weights (spouse 4 / father 3 / son 2 / daughter 1, the
//     whole asset to a chosen heir) appear NOWHERE in src/.
//  B. The `mizan` card counts SIX detectors — the same six
//     runMizanDetectors returns — and names treasury stress.
//  C. The `price_law` card states the real bands: PRICE_BANDS level1
//     [0.8, 1.25] for clinic/build, level2 [0.6, 1.6] for the bourse
//     at kingdom level 2 (outfit/shoes follow it) — no ±25% promise.
//  D. The `private_ownership` card names the LIVE wage floor (the
//     king's decree; genesis 12), not a frozen "(12 gold)".
//  E. The `kingdom_upkeep` card matches computeUpkeepDue: per-slot
//     2 gold, 1 per 10 citizens, 1 per 8 owned plots, the founding
//     ramp (month 1 free → full at month 5), private owners pay
//     their own buildings.

import { CHAIN_INTRO_CARDS } from '../repo/src/game/chains';
import { runMizanDetectors } from '../repo/src/game/mizanDetectors';
import {
  PRICE_BANDS,
  GENESIS_MINIMUM_WAGE_GOLD,
} from '../repo/src/game/constants';
import {
  UPKEEP_PER_BUILT_SLOT,
  UPKEEP_CITIZENS_PER_STEP,
  UPKEEP_LAND_PER_STEP,
  UPKEEP_FULL_RAMP_MONTH,
} from '../repo/src/game/classes';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL  ${name} ${detail}`); }
}

const card = (id: string) => {
  const c = CHAIN_INTRO_CARDS.find((x) => x.id === id);
  if (!c) throw new Error(`card ${id} missing`);
  return `${c.benefitAr}\n${c.helpAr}`;
};

// ---------- A. inheritance: B29 faraid, no invented weights ----------
{
  const t = card('inheritance');
  check('A1 card teaches faraid', t.includes('الفرائض'));
  check('A2 card names fractional AssetShares', t.includes('أنصبة كسرية'));
  check('A3 card names Bayt al-Mal', t.includes('بيت المال'));
  check('A4 card states extraction order + wasiyya third',
    t.includes('الوصية') && t.includes('الثلث') && t.includes('الديون'));
  check('A5 card states the three stages record zero today', t.includes('صفرًا'));
  check('A6 card states minor trust in silver', t.includes('أمانة') && t.includes('فضّة'));
  check('A7 card states protected residence right', t.includes('حقّ سكن'));
  const abolished = ['وزن 4', 'وزن 3', 'وزن 2', 'وزن 1', 'الوريث المختار', 'قاعدة الاختيار', 'لا تتفتت'];
  for (const phrase of abolished) {
    check(`A8 card free of abolished phrase «${phrase}»`, !t.includes(phrase));
  }
  // The whole of src/ must be free of the invented-weights teaching.
  // (Run from the sandbox root, like every suite in this project.)
  const srcRoot = join(process.cwd(), 'src');
  const files = readdirSync(srcRoot, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
  const weightPhrases = ['الزوج/الزوجة وزن', 'الابن وزن', 'الابنة وزن', 'الأب والأم وزن', 'تنتقل كاملة إلى الوريث'];
  let offenders: string[] = [];
  for (const f of files) {
    const body = readFileSync(join(srcRoot, f), 'utf8');
    for (const p of weightPhrases) if (body.includes(p)) offenders.push(`${f}:${p}`);
  }
  check('A9 no invented-weights phrase anywhere in src/', offenders.length === 0, offenders.join(' '));
}

// ---------- B. mizan: six detectors, treasury stress named ----------
{
  const t = card('mizan');
  check('B1 card counts six detectors', t.includes('الستّ'));
  check('B2 card names treasury stress', t.includes('إجهاد الخزينة'));
  check('B3 card drops the stale five-count', !t.includes('الخمس'));
  const snap = (totalMonths: number) => ({
    totalMonths,
    basketIndex: 100,
    foodBasketIndex: 100,
    assetIndex: 100,
    silverRatioPct: null,
    entities: [],
    waitingByTheme: {},
    vacantThemes: [],
    treasuryCoverMonths: 3,
    wageArrears: 0,
  }) as never;
  const reports = runMizanDetectors([snap(1), snap(2)]);
  check('B4 code really has six detectors', reports.length === 6, `got ${reports.length}`);
  check('B5 treasury_stress is among them', reports.some((r) => r.id === 'treasury_stress'));
}

// ---------- C. price_law: the real bands, per level ----------
{
  const t = card('price_law');
  check('C1 level-1 band constants are [0.8, 1.25]',
    PRICE_BANDS.level1.lo === 0.8 && PRICE_BANDS.level1.hi === 1.25);
  check('C2 level-2 band constants are [0.6, 1.6]',
    PRICE_BANDS.level2.lo === 0.6 && PRICE_BANDS.level2.hi === 1.6);
  check('C3 card states 80%–125%', t.includes('80٪') && t.includes('125٪'));
  check('C4 card states 60%–160%', t.includes('60٪') && t.includes('160٪'));
  check('C5 card no longer promises a flat quarter', !t.includes('ربع قيمتها'));
  check('C6 card now covers shoes beside the outfit', t.includes('الحذاء'));
}

// ---------- D. private_ownership: the live wage floor ----------
{
  const t = card('private_ownership');
  check('D1 genesis floor is 12', GENESIS_MINIMUM_WAGE_GOLD === 12);
  check('D2 card names the live decree floor', t.includes('الحد الأدنى الحيّ'));
  check('D3 card states genesis 12 + raise-only', t.includes('12 ذهبًا عند تكوين المملكة') && t.includes('لا يستطيع خفضه'));
  check('D4 card drops the frozen parenthetical', !t.includes('(12 ذهبًا)'));
}

// ---------- E. kingdom_upkeep: formula, ramp, payer ----------
{
  const t = card('kingdom_upkeep');
  check('E1 upkeep constants are 0.5 / 20 / 16 (silver-scale balance)',
    UPKEEP_PER_BUILT_SLOT === 0.5 && UPKEEP_CITIZENS_PER_STEP === 20 && UPKEEP_LAND_PER_STEP === 16);
  check('E2 full ramp lands at month 5', UPKEEP_FULL_RAMP_MONTH === 5);
  check('E3 card states per-slot counting', t.includes('لكل وحدة بناء'));
  check('E4 card states the founding ramp', t.includes('الشهر الأول بلا صيانة') && t.includes('الشهر الخامس'));
  check('E5 card states private owners pay their own', t.includes('يدفع صاحبه صيانته من ماله هو'));
  check('E6 card drops the treasury-pays-all claim', !t.includes('من خزينة المملكة مقابل مواد مستوردة'));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) { console.log('FAILURES:', failures.join(' | ')); process.exit(1); }
