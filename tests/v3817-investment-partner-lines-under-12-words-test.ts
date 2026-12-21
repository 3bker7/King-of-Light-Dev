// V3.817 — citizen-syndicate partners in the investment contract card.
// pickPartnerSyndicate has no partner cap; joining six two-word names
// into one visible line reached 14 words, breaking احمد's
// 2026-12-17 under-12-words law.
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const s: any = createFreshGameState(3);
const names = [
  'سامي المغربي', 'نور الخباز', 'فارس الخطيب',
  'بدر الملاح', 'ليلى السيناوي', 'عمر النوبي',
];
const citizens = s.citizens.map((c: any, i: number) =>
  i >= 1 && i <= 6 ? { ...c, name: names[i - 1] } : c);
const contract = {
  id: 'contract-v3817',
  kind: 'rich_musharaka',
  founderId: citizens[0].id,
  partnerCitizenId: citizens[1].id,
  partners: citizens.slice(1, 7).map((c: any) => ({
    citizenId: c.id, amountGold: 10,
  })),
  cubeId: 0,
  amountGold: 60,
  marginGold: 0,
  sharePct: 20,
  startMonth: s.totalMonths,
  paidGold: 0,
  outstandingGold: 60,
  deferredMonths: 0,
  status: 'active',
};
const state = {
  ...s, citizens, landRequests: [], investmentContracts: [contract],
} as GameState;
const row = citizenInvestmentFinancingProjectContractView(state).contracts[0];

check('all six partners preserved',
  JSON.stringify(row.partnerNamesAr) === JSON.stringify(names),
  JSON.stringify(row.partnerNamesAr));
check('partner count is its own short line',
  row.linesAr.includes('عدد الشركاء: 6 شركاء'), row.linesAr.join(' | '));
check('every partner name is its own line',
  names.every((n) => row.linesAr.includes(n)), row.linesAr.join(' | '));
check('no joined partner-names line remains',
  !row.linesAr.some((l) => l.includes(names[0]) && l.includes(names[1])),
  row.linesAr.join(' | '));
check('every contract line under 12 words',
  row.linesAr.every((l) => words(l) < 12), row.linesAr.join(' | '));

// A departed partner is declared, never invented, on its own line too.
const goneState = {
  ...state,
  investmentContracts: [{
    ...contract,
    partners: [
      ...contract.partners,
      { citizenId: 999999, amountGold: 10 },
    ],
  }],
} as GameState;
const goneRow =
  citizenInvestmentFinancingProjectContractView(goneState).contracts[0];
check('missing partner declared on its own short line',
  goneRow.linesAr.includes('شريك مش موجود دلوقتي') &&
    goneRow.linesAr.every((l) => words(l) < 12),
  goneRow.linesAr.join(' | '));

check('version is V3.817', GAME_VERSION === 'V3.817', GAME_VERSION);
console.log(`\n==== V3.817 INVESTMENT PARTNER LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
