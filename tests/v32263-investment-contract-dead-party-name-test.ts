// V3.2263 — investment contract name for a dead
// founder/partner. contractRow looked only in the
// living and InvestmentState's Pick excluded
// eternalRecord, so after a founder or syndicate
// partner dies in-session (monthly settlement
// returns the contract as-is when the founder is
// absent; hydrate alone prunes it) the advisor face
// read «مواطن» / «شريك مش موجود دلوقتي» while the
// eternal record retains his real name under the
// same id. Fix: one Pick key (eternalRecord; both
// callers already pass full state) and contract
// names fall back living -> eternal (last
// well-formed entry, mirroring V3.2261 dailyBond)
// -> the existing honest fallback. Land requests
// stay living-only: a request's survival past its
// requester's death is unproven. Display only: no
// contract, money, or right moves. No new
// aria-label, so zero tutorial-glow intersection;
// no -used latch; no economy change.
// Choice recorded (Ahmed choices rule): eternal
// fallback over pruning dead parties' contracts
// early (would erase documented contracts the
// advisor exists to show) or stamping names onto
// contracts (second source of truth).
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
ok('version at least V3.2263', Number(GAME_VERSION.replace('V3.', '')) >= 2263, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32263-investment-contract-dead-party-name-test.ts'"));
const view = readFileSync(
  'src/game/citizenInvestmentView.ts', 'utf8');
const advisor = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('contract view reads the eternal record',
  view.includes('eternalRecord'));
ok('both callers pass full state',
  advisor.includes(
    'citizenInvestmentFinancingProjectContractView(state)') &&
  inspector.includes(
    'citizenInvestmentFinancingProjectContractView(state)'));
ok('contract face reaches the advisor',
  advisor.includes('contract.founderNameAr'));
ok('controls keep 44px',
  count(advisor, 'min-h-11') >= 20 &&
  count(inspector, 'min-h-11') >= 20);
ok('no new aria-label',
  count(advisor, 'aria-label') === 6 &&
  count(inspector, 'aria-label') === 21,
  `${count(advisor, 'aria-label')}/${count(inspector, 'aria-label')}`);
// Behaviour: a rich_musharaka contract whose founder
// and one partner died in-session names both from
// the eternal record; absent eternal keeps the
// honest fallbacks; malformed eternal invents
// nothing; last valid wins; living outranks it.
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
const withDead = (eternal: any) => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.landRequests = [];
  s.investmentContracts = [{ ...contract }];
  s.eternalRecord = eternal;
  return citizenInvestmentFinancingProjectContractView(s)
    .contracts[0];
};
const healed = withDead([
  { citizenId: 900, name: 'سالم النجار' },
  { citizenId: 901, name: 'حسن الشريك' },
]);
ok('contract names the dead founder',
  healed?.founderNameAr === 'سالم النجار · متوفى',
  healed?.founderNameAr);
ok('contract names the dead partner',
  healed?.partnerNamesAr[0] === 'حسن الشريك · متوفى',
  healed?.partnerNamesAr.join(' | '));
ok('unknown partner stays honestly absent',
  healed?.partnerNamesAr[1] === 'شريك مش موجود دلوقتي',
  healed?.partnerNamesAr.join(' | '));
const absent = withDead([]);
ok('trimmed eternal keeps honest fallbacks',
  absent?.founderNameAr === 'مواطن' &&
  absent?.partnerNamesAr[0] === 'شريك مش موجود دلوقتي',
  `${absent?.founderNameAr} | ${absent?.partnerNamesAr.join(' | ')}`);
const malformed = withDead([
  { citizenId: '900', name: 'سالم' },
  { citizenId: 900, name: '   ' },
  { citizenId: 900, name: 42 }, null,
]);
ok('malformed eternal entries invent nothing',
  malformed?.founderNameAr === 'مواطن',
  malformed?.founderNameAr);
const dup = withDead([
  { citizenId: 900, name: 'اسم قديم' },
  { citizenId: 900, name: 'سالم النجار' },
]);
ok('last valid eternal entry wins',
  dup?.founderNameAr === 'سالم النجار · متوفى',
  dup?.founderNameAr);
const livingState: any =
  createFreshGameState(1_700_000_000_000, 4242);
const living = livingState.citizens[0];
livingState.landRequests = [];
livingState.investmentContracts = [
  { ...contract, founderId: living.id }];
livingState.eternalRecord =
  [{ citizenId: living.id, name: 'اسم ميت مزوّر' }];
const livingRow =
  citizenInvestmentFinancingProjectContractView(livingState)
    .contracts[0];
ok('living name outranks eternal',
  livingRow?.founderNameAr === living.name,
  livingRow?.founderNameAr);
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
console.log(`v32263: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
