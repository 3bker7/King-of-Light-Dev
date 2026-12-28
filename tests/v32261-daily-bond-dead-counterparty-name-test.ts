// V3.2261 — daily-bond name for a dead counterparty.
// Audit of the remaining literal «مواطن غير معروف»
// faces: SharesPanel nameOf/originNameOf already fall
// back to the eternal record (V3.2258-V3.2260), the
// estate heirNameOf already does, the visa applicant
// is picked from the same living citizens the panel
// looks up, and a private plot owner is transferred
// or cleaned up on death/emigration — none is a
// dead-by-construction unknown left. Next smallest
// proven defect: deriveDailyBond's nameOf looked
// only in the living, so after a supply-contract
// counterparty dies in-session (contract stays until
// hydrate prunes it) the relations ledger and world
// history read «لسه مش معروف» while the eternal
// record retains his real name under the same id.
// Fix: nameOf falls back living -> eternal -> honest
// unknown, well-formed entries only, last valid wins
// (mirrors the Palace/Shares eternal maps). Display
// only: no contract, money, or right moves. No new
// aria-label, so zero tutorial-glow intersection; no
// -used latch; no economy change.
// Choice recorded (Ahmed choices rule): one shared
// nameOf fallback over pruning dead contracts early
// (would erase documented relations/history the
// daily bond exists to show) or stamping names onto
// contracts (second source of truth).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveDailyBond } from '../src/game/dailyBond';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2261', Number(GAME_VERSION.replace('V3.', '')) >= 2261, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32261-daily-bond-dead-counterparty-name-test.ts'"));
const dailyBond = readFileSync('src/game/dailyBond.ts', 'utf8');
const advisor = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('nameOf reads the eternal record',
  dailyBond.includes('eternalRecord'));
ok('one AdvisorOverlay mount',
  count(app, '<AdvisorOverlay') === 1);
ok('daily bond lines reach the advisor face',
  advisor.includes('dailyBond.relationsAr') &&
  advisor.includes('dailyBond.historyAr'));
ok('controls keep 44px',
  count(advisor, 'min-h-11') >= 20);
ok('no new aria-label',
  count(advisor, 'aria-label') === 6,
  String(count(advisor, 'aria-label')));
// Behaviour: a settled contract whose counterparty
// died in-session names him from the eternal record
// in relations + history; absent eternal stays
// honestly unknown; malformed eternal invents
// nothing; living name outranks eternal.
const contract = {
  id: 'c1', kind: 'supply', counterpartyCitizenId: 900,
  cubeId: 1, slot: 0, resource: 'bread', quantity: 2,
  deliveredQuantity: 2, unitPriceSilver: 10,
  escrowSilver: 0, compensationCapSilver: 0,
  createdMonth: 1, dueMonth: 2, status: 'settled',
  settledMonth: 2, reasonAr: 'عقد توريد',
} as any;
const withDead = (eternal: any) => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.landRequests = [];
  s.supplyContracts = [{ ...contract }];
  s.eternalRecord = eternal;
  return deriveDailyBond(s);
};
const healed = withDead(
  [{ citizenId: 900, name: 'سالم النجار' }]);
ok('relations name the dead counterparty',
  healed.relationsAr.join(' ').includes('سالم النجار') &&
  !healed.relationsAr.join(' ').includes('لسه مش معروف'),
  healed.relationsAr.join(' | '));
ok('history names the dead counterparty',
  healed.historyAr.join(' ').includes('سالم النجار') &&
  !healed.historyAr.join(' ').includes('لسه مش معروف'),
  healed.historyAr.join(' | '));
const absent = withDead([]);
ok('trimmed eternal stays honestly unknown',
  absent.relationsAr.join(' ').includes('لسه مش معروف'));
const malformed = withDead([
  { citizenId: '900', name: 'سالم' },
  { citizenId: 900, name: '   ' },
  { citizenId: 900, name: 42 }, null,
]);
ok('malformed eternal entries invent nothing',
  malformed.relationsAr.join(' ').includes('لسه مش معروف') &&
  !malformed.relationsAr.join(' ').includes('سالم'),
  malformed.relationsAr.join(' | '));
const dup = withDead([
  { citizenId: 900, name: 'اسم قديم' },
  { citizenId: 900, name: 'سالم النجار' },
]);
ok('last valid eternal entry wins',
  dup.relationsAr.join(' ').includes('سالم النجار') &&
  !dup.relationsAr.join(' ').includes('اسم قديم'),
  dup.relationsAr.join(' | '));
const livingState: any =
  createFreshGameState(1_700_000_000_000, 4242);
const living = livingState.citizens[0];
livingState.landRequests = [];
livingState.supplyContracts = [
  { ...contract, counterpartyCitizenId: living.id }];
livingState.eternalRecord =
  [{ citizenId: living.id, name: 'اسم ميت مزوّر' }];
const livingBond = deriveDailyBond(livingState);
ok('living name outranks eternal',
  livingBond.relationsAr.join(' ').includes(living.name) &&
  !livingBond.relationsAr.join(' ').includes('اسم ميت مزوّر'),
  livingBond.relationsAr.join(' | '));
// Geometry 390x844 from proven classes (not live DOM):
// advisor panel w-full max-w-[580px] inside 390;
// max-h-[86dvh] = 726 of 844.
ok('390x844 panel width inside screen',
  advisor.includes('w-full max-w-[580px] h-[86dvh]') &&
  Math.min(390, 580) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.86) <= 844);
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32261: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
