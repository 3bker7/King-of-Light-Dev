// V3.918 — gold ledger scope pin: the ledger is the TREASURY book,
// not a unified book of all kingdom money. Non-treasury transfers are
// recorded only when the caller opts in (logNonTreasury), and the face
// declares that scope plainly. Claim disproven by execution; no
// economy numbers changed.
import { readFileSync } from 'node:fs';
import { transferGold } from '../src/game/goldLedger';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(Number(GAME_VERSION.split('.')[1]) >= 918, `version stamped V3.918 (${GAME_VERSION})`);

const base = {
  gold: 100, treasurySilver: 0, citizenWealth: 500,
  palaceOfPeople: { gold: 300, silver: 0 },
  peoplesBank: { gold: 700, silver: 0 },
  ledger: [] as never[], day: 5, citizens: [] as never[],
};

// Execution: palace -> bank (non-treasury) moves money, records nothing
// by default, and records only with explicit opt-in.
const silent = transferGold(structuredClone(base), {
  from: 'palace', to: 'bank', amount: 10, kind: 'trade',
  labelAr: 'تحويل اختبار',
} as never);
ok(silent.ok && silent.moved === 10, 'non-treasury transfer moves money', silent);
ok((silent.state.ledger as unknown[]).length === 0,
  'non-treasury transfer unrecorded by default', silent.state.ledger);

const logged = transferGold(structuredClone(base), {
  from: 'palace', to: 'bank', amount: 10, kind: 'trade',
  labelAr: 'تحويل اختبار', logNonTreasury: true,
} as never);
ok(logged.ok && (logged.state.ledger as unknown[]).length === 1,
  'non-treasury transfer recorded only on opt-in', logged.state.ledger);

// Execution: treasury movement is always recorded and counted.
const treasuryMove = transferGold(structuredClone(base), {
  from: 'treasury', to: 'palace', amount: 5, kind: 'build',
  labelAr: 'بناء اختبار',
} as never);
ok(treasuryMove.ok && (treasuryMove.state.ledger as unknown[]).length === 1,
  'treasury transfer always recorded', treasuryMove.state.ledger);

// Face: scope declared, no unified-book promise.
const view = goldLedgerMovementBalanceReasonView(base as never);
const text = view.linesAr.join(' ');
ok(text.includes('ده رصيد الخزينة بس.'), 'face: treasury balance only');
ok(text.includes('مش كل فلوس المملكة.'), 'face: not all kingdom money');
ok(text.includes('حركات غير الخزينة مش محسوبة هنا.'),
  'face: non-treasury movements not counted here');
ok(text.includes('كل حساب لوحده تمامًا.'), 'face: each account separate');
ok(!text.includes('دفتر موحد') && !text.includes('كل الحركات'),
  'face: no unified-book promise');

// Wiring: both panels render this one view.
for (const f of ['HudDetailsPanel.tsx', 'Inspector.tsx']) {
  const src = readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
  ok(src.includes('goldLedgerMovementBalanceReasonView(state)'),
    `${f} renders the scoped ledger view`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3918 gold ledger scope pin: all ok');
