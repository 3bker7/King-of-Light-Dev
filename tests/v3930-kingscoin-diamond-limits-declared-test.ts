// V3.930 — King's Coin + diamonds limits claims.
// Execution: coin spending is construction / land-with-building only
// at the callers, capped at SPEND_CAP_PCT of cost, diamond/decoration
// refused, coins burn and lifetime counters move. Face already
// declares the spend path/cap and no market/bourse payment; defects
// fixed: lifetime issued/burned counters existed in state but were
// never shown, and the absence of an independent coin movement
// ledger was undeclared. Diamonds: grant balance only, face already
// declares no spend/transfer/purchase — pinned, no change.
import {
  createKingsCoinState, spendCoins, kingsCoinFundingView,
  kingsCoinLines, SPEND_CAP_PCT,
} from '../src/game/kingsCoin';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((s) => wordCount(s) < 12));

// Execution 1: spend cap + refusals + burn + lifetime counters.
const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  coinCents: 10000, // 100 coins
  reserveSilver: 100000,
  priceSilver: 1000, // 10 gold per coin
  lifetimeIssuedCents: 12345,
  lifetimeBurnedCents: 678,
};
const spend = spendCoins(coin, 'construction', 10000); // 100 gold cost
const capSilver = (SPEND_CAP_PCT * 10000) / 100;
ok(!spend.refused && spend.goldOutSilver <= capSilver,
  `construction spend capped at ${SPEND_CAP_PCT}% of cost`, spend);
ok(spend.coin.coinCents === coin.coinCents - spend.coinsUsedCents,
  'spent coins burn from balance', spend.coin.coinCents);
ok(spend.coin.lifetimeBurnedCents ===
  coin.lifetimeBurnedCents + spend.coinsUsedCents,
  'lifetime burned counter moves with spend',
  spend.coin.lifetimeBurnedCents);
for (const cat of ['diamond', 'decoration'] as const) {
  const refused = spendCoins(coin, cat, 10000);
  ok(refused.refused && refused.coinsUsedCents === 0,
    `${cat} spend refused`, refused);
}

// Face 1: funding view declares path/cap/no-market + no ledger.
const funding = kingsCoinFundingView(coin);
ok(funding.linesAr.some((l) =>
  l.includes('الصرف بالبناء أو الأرض مع مبناها') &&
  l.includes(`${SPEND_CAP_PCT}٪`)),
  'face declares construction/land spend with cap', funding.linesAr);
ok(funding.linesAr.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي.'),
  'face declares no market/bourse payment', funding.linesAr);
ok(funding.linesAr.includes('مفيش دفتر حركات مستقل للعملة دلوقتي.'),
  'face declares no independent coin movement ledger', funding.linesAr);
ok(segmentsUnder12(funding.linesAr), 'funding lines under 12 words',
  funding.linesAr.filter((l) => !segmentsUnder12([l])));

// Face 2: lifetime issued/burned counters are shown with real values.
const lines = kingsCoinLines(coin);
const issued = lines.find((l) => l.labelAr === 'إجمالي ما صدر من العملة');
const burned = lines.find((l) => l.labelAr === 'إجمالي ما اتحرق بالصرف');
ok(!!issued && issued.valueAr.includes('123.45'),
  'lifetime issued shown with real counter', lines);
ok(!!burned && burned.valueAr.includes('6.78'),
  'lifetime burned shown with real counter', lines);

// Execution/face 3: diamonds grant-only, declared, nothing to spend.
const diamonds = diamondBalanceView(5);
const diamondText = diamonds.linesAr.join('\n');
ok(diamondText.includes('مش عملة قابلة للصرف دلوقتي'),
  'diamond face declares not spendable', diamonds.linesAr);
ok(diamondText.includes('مفيش صرف للماس دلوقتي أصلًا'),
  'diamond face declares no spend path', diamonds.linesAr);
ok(diamondText.includes('ومفيش شراء ماس بفلوس'),
  'diamond face declares no purchase/transfer', diamonds.linesAr);
ok(segmentsUnder12(diamonds.linesAr), 'diamond lines under 12 words',
  diamonds.linesAr.filter((l) => !segmentsUnder12([l])));

ok(Number(GAME_VERSION.split('.')[1]) >= 930, `version stamped >=V3.930 (${GAME_VERSION})`);

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3930 kingscoin/diamond limits declarations: all ok');
