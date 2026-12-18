// V3.810 — neighbour-kingdom trade text is short visual lines.
// The bourse panel joined the three neighbouring kingdoms into one
// visible line («مملكة الساحل (صيد وماء، سكانها 215) · مملكة
// السهل (زراعة وألياف، سكانها 255) · مملكة الجبل (حجر ومعدن
// وصناعة، سكانها 175)» = 19 words), and lastTradeAr joined every
// exported/imported good plus both silver totals into one 20+ word
// line (also embedded whole in the ledger row), against احمد law
// (2026-12-17): details in full under 12 words, no raw English key
// on the player's face. Each kingdom and each traded good now
// stands on its own line; amounts and meaning unchanged.
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES, createEmptyWarehouse } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  createWorldDemandState,
  neighbourKingdomLineAr,
  runWorldDemandMonth,
  sanitizeWorldDemandState,
} from '../src/game/worldDemand';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const demand = createWorldDemandState();
const oldJoined = demand.kingdoms
  .map((k) => `${k.nameAr} (${k.specialtyAr}، سكانها ${k.population})`)
  .join(' · ');
check('old joined kingdoms line really reached 12 words',
  words(oldJoined) >= 12, `${words(oldJoined)} ${oldJoined}`);

const kingdomLines = demand.kingdoms.map(neighbourKingdomLineAr);
check('each kingdom on its own short line, facts preserved',
  kingdomLines.length === 3 &&
  kingdomLines.every((l) => words(l) < 12) &&
  kingdomLines[0].includes('مملكة الساحل') &&
  kingdomLines[0].includes('صيد وماء') &&
  kingdomLines[0].includes('215') &&
  kingdomLines[2].includes('حجر ومعدن وصناعة'),
  kingdomLines.join('|'));

const warehouse = createEmptyWarehouse();
warehouse.crops = 900; warehouse.fish = 800; warehouse.wood = 500;
warehouse.stone = 500; warehouse.water = 900; warehouse.cotton = 500;
warehouse.oil = 500;
const res = runWorldDemandMonth({
  demand, warehouse, prices: { ...BASE_BUY_PRICES },
  population: 50, month: 1, treasurySilver: 0, minimumWageGold: 12,
});
const tradeLines = res.demand.lastTradeAr.split('\n');
check('real trade happened for the probe',
  res.exportSilver > 0 && res.exportUnits > 0,
  `${res.exportUnits}/${res.exportSilver}`);
check('every trade line under 12 words',
  tradeLines.every((l) => words(l) < 12), res.demand.lastTradeAr);
check('export named, silver total preserved on its own line',
  res.demand.lastTradeAr.includes('تصدير') &&
  tradeLines.some((l) => l.includes(String(res.exportSilver))),
  res.demand.lastTradeAr);
check('no raw English resource key on the face',
  !/[A-Za-z]/.test(res.demand.lastTradeAr), res.demand.lastTradeAr);

// Old saves carry the long joined sentence: hydrate rebuilds short
// lines from the stored totals instead of showing it whole.
const oldLong =
  'تصدير فائض حقيقي للممالك المجاورة: 150 سمك، 80 ماء بـ900 فضة؛ ' +
  'واستيراد ما ينقص المملكة: 40 قمح بـ300 فضة — بأسعار العالم ' +
  'الفضية ومن مخزون مملوك فعلًا.';
check('old saved sentence really reached 12 words', words(oldLong) >= 12);
const healed = sanitizeWorldDemandState({
  ...createWorldDemandState(),
  lastExportSilver: 900, lastImportSilver: 300,
  lastExportUnits: 230, lastImportUnits: 40,
  lastTradeAr: oldLong,
});
check('old saved trade text rebuilt as short lines, totals kept',
  healed.lastTradeAr.split('\n').every((l) => words(l) < 12) &&
  healed.lastTradeAr.includes('900') &&
  healed.lastTradeAr.includes('300') &&
  !healed.lastTradeAr.includes('؛'),
  healed.lastTradeAr);

const bourse = readFileSync('src/components/BoursePanel.tsx', 'utf8');
check('bourse panel renders each kingdom line separately',
  bourse.includes('neighbourKingdomLineAr') &&
  !bourse.includes(".join(' · ')"));
check('bourse panel preserves trade line breaks',
  /whitespace-pre-line[^"]*"[^>]*>\{state\.worldDemand\.lastTradeAr\}/.test(bourse) ||
  bourse.includes('whitespace-pre-line'));

const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
check('ledger row no longer embeds the whole trade text',
  !monthly.includes('صافي تجارة الشهر: ${tradeRes.demand.lastTradeAr}'));

check('version bumped for the slice', GAME_VERSION === 'V3.810', GAME_VERSION);

console.log(`v3810: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
