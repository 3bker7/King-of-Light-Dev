// V3.1001 — population/satisfaction press + bank loan/world
// bourse claims re-verified by execution. Population and
// satisfaction presses only route to the place, never repair
// the cause — the satisfaction panel title must not promise
// a «حل» the press itself does not deliver. The qard hasan
// is paid from People's Palace gold (bank gold does not
// move), and the world bourse is the last saved world price
// only — the world newsletter must not announce live world
// bourse movements or world-market trades beside it: movers
// come from the saved price, and yesterday's volume is the
// player market's. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { populationDashboard, satisfactionReasons } from '../src/game/hudDetails';
import {
  executeTakeLoan, isEligibleCollateralCube,
} from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { SHARED_BOURSE_CLIENT_WRITES_CLOSED } from '../src/net/auditSecurity';
import { buildNewsletterLines } from '../src/net/worldNewsletter';
import { TRADED_RESOURCES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Population/satisfaction presses route only by execution:
// every advice card and every reason carries a route target.
const dash = populationDashboard(fresh);
check('population advice cards all carry a route target',
  dash.stats.filter((s: any) => s.adviceAr).every((s: any) => !!s.fix),
  JSON.stringify(dash.stats.map((s: any) => [s.id, !!s.adviceAr, !!s.fix])));
const reasons = satisfactionReasons(fresh);
check('satisfaction reasons all carry a route target',
  reasons.length > 0 && reasons.every((r: any) => !!r.fix),
  JSON.stringify(reasons.map((r: any) => [r.id, !!r.fix])));
const hudPanel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('press labels declare routing to the place',
  hudPanel.includes('اضغط يوديك لمكانها') &&
  hudPanel.includes('اضغط السبب عشان تروح لمكانها.'));

// Face defect 1: the satisfaction panel title promised a
// «حل» although pressing only routes; it must declare the
// route, with the old search words kept in the search keys.
check('satisfaction title declares route, not repair',
  hudPanel.includes('الرضا والهجرة — سبب وطريق'));
check('no repair-promise satisfaction title remains',
  !hudPanel.includes('الرضا والهجرة — سبب وحل'));
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
check('search keys keep old words plus literal new title',
  search.includes('الرضا والهجرة — سبب وحل') &&
  search.includes('الرضا والهجرة — سبب وطريق'));

// Loan by execution: palace pays, bank gold still.
const elig = fresh.cubes.filter((c: any) =>
  isEligibleCollateralCube(fresh.cubes, c, null, fresh.camp?.cubeId ?? null));
const collSum = elig.reduce(
  (a: number, c: any) => a + getCubePurchasePrice(fresh.cubes, c), 0);
const principal = Math.min(500, collSum);
const loanRes = executeTakeLoan(fresh, {
  principal, termMonths: 6, collateralCubeIds: elig.map((c: any) => c.id),
});
check('loan succeeds by execution', loanRes.success, loanRes.errorAr ?? '');
check('palace paid the principal, bank gold did not move',
  loanRes.state.palaceOfPeople.gold === fresh.palaceOfPeople.gold - principal &&
  loanRes.state.peoplesBank.gold === fresh.peoplesBank.gold &&
  loanRes.state.gold === fresh.gold + principal);
const bankView = bankRequestSourceRepaymentView(loanRes.state);
check('bank view declares palace source, not the bank',
  bankView.linesAr.includes('القرض من القصر، مش البنك'),
  bankView.linesAr.join(' | '));

// World bourse by execution: writes closed, last saved
// price only, no world volume, price does not move.
check('world bourse client writes closed by execution',
  SHARED_BOURSE_CLIENT_WRITES_CLOSED === true);
const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('مش بتسجل حجمًا عالميًا.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));

// Face defect 2: newsletter lines built by execution from
// saved aggregates must name the saved price for movers and
// the player market for yesterday's volume, never live
// world-bourse movements or world-market trades.
const prices: any = {};
const previousPrices: any = {};
for (const key of TRADED_RESOURCES) {
  prices[key] = 100;
  previousPrices[key] = 100;
}
prices[TRADED_RESOURCES[0]] = 200;
const lines = buildNewsletterLines({
  worldBourse: { prices, previousPrices, inflationIndex: 100 },
  yesterdayMarketStats: {
    totalVolume: 42,
    largestSaleAmountSilver: 500,
    largestSaleSellerNameAr: 'مملكة اختبار',
  } as never,
});
const joined = lines.join('\n');
check('newsletter movers declare the saved world price',
  joined.includes('أبرز تحركات آخر سعر عالم محفوظ:'),
  joined);
check('no live world-bourse movers title remains',
  !joined.includes('أبرز تحركات بورصة العالم'));
check('newsletter volume names the player market',
  joined.includes('تداولات سوق اللاعبين بالأمس: 42 وحدة'),
  joined);
check('no world-market trades promise remains',
  !joined.includes('تداولات السوق العالمي'));
check('newsletter lines under 12 words per segment',
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12)),
  lines.join(' | '));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1001', !!ver && Number(ver[1]) >= 1001,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
