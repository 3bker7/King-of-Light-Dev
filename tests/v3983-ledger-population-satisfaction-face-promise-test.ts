// V3.983 — gold-ledger scope + population/satisfaction press
// claims re-verified by execution. The gold ledger is the
// treasury book only (balance/totals/recent exclude
// non-treasury movements), never a unified book of all
// kingdom money — the top-bar gold chip must declare the
// treasury scope beside its number. Population/satisfaction
// presses only route to the place, never repair — the
// satisfaction chip must not promise a «place of solution»
// the press itself does not deliver.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { transferGold } from '../src/game/goldLedger';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { populationDashboard, satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Ledger by execution: treasury move counted; a logged
// non-treasury move never enters balance, totals or recent.
const base: any = {
  ...fresh,
  gold: 100,
  treasurySilver: 50,
  citizenWealth: 999,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 777, silver: 0 },
  peoplesBank: { ...fresh.peoplesBank, gold: 555, silver: 0 },
  ledger: [],
};
const treasuryMove = transferGold(base, {
  from: 'treasury', to: 'palace', amount: 5, kind: 'build',
  labelAr: 'بناء اختبار',
} as never);
const withNonTreasury = transferGold(treasuryMove.state as never, {
  from: 'palace', to: 'bank', amount: 10, kind: 'trade',
  labelAr: 'تحويل اختبار', logNonTreasury: true,
} as never);
const ledger = goldLedgerMovementBalanceReasonView(withNonTreasury.state as never);
check('ledger balance is treasury only by execution',
  ledger.treasurySilverNow === 9550, String(ledger.treasurySilverNow));
check('ledger totals exclude non-treasury movement by execution',
  ledger.inSilver === 0 && ledger.outSilver === 500 &&
  ledger.netSilver === -500,
  `${ledger.inSilver}/${ledger.outSilver}/${ledger.netSilver}`);
check('ledger recent rows are treasury rows only',
  ledger.recentAr.length === 1 &&
  ledger.recentAr[0].labelAr.includes('خزينة المملكة'),
  JSON.stringify(ledger.recentAr));
const ledgerText = ledger.linesAr.join('\n');
check('ledger declares treasury-only, not all kingdom money',
  ledgerText.includes('ده رصيد الخزينة بس.') &&
  ledgerText.includes('مش كل فلوس المملكة.') &&
  ledgerText.includes('حركات غير الخزينة مش محسوبة هنا.') &&
  ledgerText.includes('كل حساب لوحده تمامًا.'), ledgerText);
check('ledger lines under 12 words',
  ledger.linesAr.every((l) => words(l) < 12),
  ledger.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Face defect 1: the top-bar gold chip shows treasury gold
// only, so its label must declare that scope beside the
// number — never bare «الذهب» readable as all kingdom gold.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
check('gold chip declares treasury scope beside its number',
  topBar.includes('aria-label="ذهب الخزينة — اضغط لسجلها"') &&
  topBar.includes('title="ذهب الخزينة بس"'));
check('no bare gold chip label remains',
  !topBar.includes('aria-label="الذهب — اضغط لسجل الوارد والصادر"'));

// Population/satisfaction presses route only: every advice
// card and reason carries a route target, and the panel
// press labels declare routing, never repair.
const dashboard = populationDashboard(fresh);
check('population advice cards all carry a route target',
  dashboard.stats.filter((s) => s.adviceAr).every((s) => Boolean(s.fix)),
  JSON.stringify(dashboard.stats));
const reasons = satisfactionReasons({ ...fresh, arrears: 12 });
check('satisfaction reasons all carry a route target',
  reasons.length > 0 && reasons.every((r) => Boolean(r.fix)),
  JSON.stringify(reasons.map((r) => r.id)));
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('population/satisfaction press labels promise no repair',
  !panel.includes('اضغط للإصلاح') && !panel.includes('اضغط عشان تصلح') &&
  (panel.match(/اضغط يوديك لمكانها/g) ?? []).length >= 2);

// Face defect 2: the satisfaction chip press only opens the
// reasons panel (routing), so it must not promise reaching
// the «place of solution» itself.
check('satisfaction chip declares cause and route, not solution place',
  topBar.includes('aria-label="الرضا — اضغط للسبب وطريقه"'));
check('no satisfaction solution-place promise remains',
  !topBar.includes('اضغط للسبب ومكان الحل'));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.983', !!ver && Number(ver[1]) >= 983,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
