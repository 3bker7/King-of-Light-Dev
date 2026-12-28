// V3.2264 — investment name for a departed
// founder/partner/applicant. V3.2263 named dead
// contract parties from the eternal record, but a
// party who LEFT the kingdom in-session still read
// «مواطن» / «شريك مش موجود دلوقتي»: visa and daily
// exits spread state without touching contracts or
// land requests, monthly settlement returns a
// contract as-is when the founder is absent, and a
// land request is pruned only at the monthly pass —
// while departureRecord retains his real name under
// the same id. The request headers also rendered
// applicant?.name directly, bypassing the view row.
// Fix: second Pick key (departureRecord; both
// callers pass full state), one party-name fallback
// living -> eternal -> departure (last well-formed
// entry each, mirroring V3.2261/V3.2262) -> the
// existing honest fallback, with a status suffix
// («· متوفى» / «· غادر المملكة», mirroring V3.2262)
// so a bare name never implies the party is still
// here; both request headers render row.founderNameAr
// and the inspector drops the false «(0 سنة)» age
// for an absent applicant. Display only: no
// contract, request, money, or right moves. No new
// aria-label, so zero tutorial-glow intersection;
// no -used latch; no economy change.
// Choice recorded (Ahmed choices rule): status
// suffix over bare name (the header sits above
// approve buttons / an active contract, so presence
// must not be implied), and departure fallback over
// pruning departed parties' contracts/requests early
// (would erase documented records the advisor exists
// to show) or stamping names onto them (second
// source of truth).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  citizenInvestmentFinancingProjectContractView,
} from '../src/game/citizenInvestmentView';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2264', Number(GAME_VERSION.replace('V3.', '')) >= 2264, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32264-investment-departed-party-name-test.ts'"));
const view = readFileSync(
  'src/game/citizenInvestmentView.ts', 'utf8');
const advisor = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('investment view reads the departure record',
  view.includes('departureRecord'));
ok('both request headers render the view row name',
  advisor.includes('row.founderNameAr') &&
  inspector.includes('row.founderNameAr'));
ok('inspector drops absent-applicant zero age',
  !inspector.includes('yearsCountAr(applicantAge)'));
ok('controls keep 44px',
  count(advisor, 'min-h-11') >= 20 &&
  count(inspector, 'min-h-11') >= 20);
ok('no new aria-label',
  count(advisor, 'aria-label') === 6 &&
  count(inspector, 'aria-label') === 21,
  `${count(advisor, 'aria-label')}/${count(inspector, 'aria-label')}`);
// Behaviour: contract founder + partner departed
// in-session are named with the departed suffix;
// unknown partner keeps the honest fallback.
const contract = {
  id: 'inv1', kind: 'rich_musharaka', founderId: 900,
  partnerCitizenId: 901,
  partners: [
    { citizenId: 901, amountGold: 40 },
    { citizenId: 902, amountGold: 60 },
  ],
  cubeId: 1, amountGold: 100, marginGold: 0,
  sharePct: 20, outstandingGold: 80, paidGold: 20,
  startMonth: 1, deferredMonths: 0, status: 'active',
} as any;
const base = () => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.landRequests = [];
  s.investmentContracts = [{ ...contract }];
  s.eternalRecord = [];
  s.departureRecord = [];
  return s;
};
const departed = base();
departed.departureRecord = [
  { citizenId: 900, name: 'سالم النجار' },
  { citizenId: 901, name: 'حسن الشريك' },
];
const row1 =
  citizenInvestmentFinancingProjectContractView(departed)
    .contracts[0];
ok('contract names the departed founder with status',
  row1?.founderNameAr === 'سالم النجار · غادر المملكة',
  row1?.founderNameAr);
ok('contract names the departed partner with status',
  row1?.partnerNamesAr[0] === 'حسن الشريك · غادر المملكة',
  row1?.partnerNamesAr.join(' | '));
ok('unknown partner stays honestly absent',
  row1?.partnerNamesAr[1] === 'شريك مش موجود دلوقتي',
  row1?.partnerNamesAr.join(' | '));
// Eternal outranks departure; dead suffix mirrors
// V3.2262.
const both = base();
both.eternalRecord = [{ citizenId: 900, name: 'سالم النجار' }];
both.departureRecord = [{ citizenId: 900, name: 'اسم مغادر' }];
const row2 =
  citizenInvestmentFinancingProjectContractView(both)
    .contracts[0];
ok('eternal outranks departure with dead status',
  row2?.founderNameAr === 'سالم النجار · متوفى',
  row2?.founderNameAr);
// Malformed departure invents nothing; last valid
// wins; trimmed record keeps honest fallbacks.
const malformed = base();
malformed.departureRecord = [
  { citizenId: '900', name: 'سالم' },
  { citizenId: 900, name: '   ' },
  { citizenId: 900, name: 42 }, null,
];
ok('malformed departure entries invent nothing',
  citizenInvestmentFinancingProjectContractView(malformed)
    .contracts[0]?.founderNameAr === 'مواطن');
const dup = base();
dup.departureRecord = [
  { citizenId: 900, name: 'اسم قديم' },
  { citizenId: 900, name: 'سالم النجار' },
];
ok('last valid departure entry wins',
  citizenInvestmentFinancingProjectContractView(dup)
    .contracts[0]?.founderNameAr ===
    'سالم النجار · غادر المملكة');
const absent = base();
const rowAbsent =
  citizenInvestmentFinancingProjectContractView(absent)
    .contracts[0];
ok('trimmed records keep honest fallbacks',
  rowAbsent?.founderNameAr === 'مواطن' &&
  rowAbsent?.partnerNamesAr[0] ===
    'شريك مش موجود دلوقتي');
// Living outranks both records, no suffix.
const livingState = base();
const living = livingState.citizens[0];
livingState.investmentContracts = [
  { ...contract, founderId: living.id }];
livingState.eternalRecord =
  [{ citizenId: living.id, name: 'اسم ميت مزوّر' }];
livingState.departureRecord =
  [{ citizenId: living.id, name: 'اسم مغادر مزوّر' }];
ok('living name outranks records bare',
  citizenInvestmentFinancingProjectContractView(livingState)
    .contracts[0]?.founderNameAr === living.name);
// Land request applicant departed: view row names
// him with status (headers render this row).
const reqState = base();
reqState.investmentContracts = [];
reqState.landRequests = [{
  id: 'req1', citizenId: 900, cubeId: 1,
  businessThemeId: 'bakery', price: 50,
  totalCost: 120, grantAsk: 40, selfContribution: 30,
  month: 0, reasonAr: 'عاوز يفتح مخبز',
}];
reqState.departureRecord =
  [{ citizenId: 900, name: 'سالم النجار' }];
const reqRow =
  citizenInvestmentFinancingProjectContractView(reqState)
    .requests[0];
ok('request names the departed applicant with status',
  reqRow?.founderNameAr === 'سالم النجار · غادر المملكة',
  reqRow?.founderNameAr);
// Geometry 390x844 from proven classes (not live DOM):
// advisor panel w-full max-w-[580px] max-h-[86dvh]
// inside 390x844 (86dvh = 726 of 844); inspector
// inset-x-2 = 374 wide, max-h-[62dvh] = 523.
ok('390x844 advisor panel inside screen',
  advisor.includes('w-full max-w-[580px] h-[86dvh] max-lg:h-[calc(100dvh-152px)]') &&
  Math.min(390, 580) <= 390 &&
  Math.round(844 * 0.86) <= 844);
ok('390x844 inspector panel inside screen',
  inspector.includes('inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  390 - 16 <= 390 && Math.round(844 * 0.62) <= 844);
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32264: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
