// V3.313 — King's Coin funding / reserve / spending honesty: the
// player view is derived from the same constants and state the
// engine reads. Wage levy split, conditional surplus, zero fee
// stream today, treasury-funded goal coins, reserve-backed
// conversion priority, and the construction-only half-cost spend
// cap are declared plainly. No numbers or coin logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  createKingsCoinState,
  kingsCoinFundingView,
  splitLevy,
  spendCoins,
  convertOwed,
  SALARY_SHARE_PCT,
  MISSION_SHARE_PCT,
  SPEND_CAP_PCT,
} from '../src/game/kingsCoin';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

// Locked: no levy, no spend; goal coins wait for unlock.
const locked = kingsCoinFundingView({ ...createKingsCoinState(), coinCents: 100, reserveSilver: 1000 });
ok(locked.unlocked === false, 'locked state declared');
ok(locked.linesAr.join(' ').includes('لسه مقفولة'), 'locked declared plainly');
ok(locked.linesAr.join(' ').includes('صرفها يستنى فتح العملة'), 'goal coins wait for unlock');

// Unlocked funding sources, exactly as the engine runs them.
const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  coinCents: 200,
  reserveSilver: 2000,
  salaryFundSilver: 500,
  missionFundSilver: 900,
  milestoneSilver: 400,
  deductionRatePct: 4,
  salaryOwedCents: 50,
  missionQueue: [{ id: 'kc-pay-1', coinsCents: 100, lockedPriceSilver: 900, milestone: false, labelAr: 'مهمة' }],
};
const view = kingsCoinFundingView(coin);
const text = view.linesAr.join(' ');
ok(view.coverageFull === true, 'full coverage computed from reserve');
ok(view.freeMissionSilver === 500, 'free mission part excludes milestone earmark');
ok(view.owedCents === 150, 'owed salary + queued mission counted');
ok(text.includes('خصم آلي 4٪ من الأجر اللي اتدفع فعلًا'), 'levy on actually-paid wages declared');
ok(text.includes(`${SALARY_SHARE_PCT}٪ لصندوق الراتب و${MISSION_SHARE_PCT}٪ لصندوق المهام`), '75/25 split declared');
ok(text.includes('غطاها عدّى 9 شهور') && text.includes('2٪ من الزيادة'), 'conditional surplus declared');
ok(text.includes('رسوم السوق والبورصة لصندوق المهام صفر دلوقتي'), 'zero fee stream declared, not invented income');
ok(text.includes('عملات جوائز الأهداف منحة من اللعبة') && text.includes('من غير خصم من الخزينة'), 'goal coins are a grant, no treasury deduction');
ok(text.includes('المستحق اللي الصندوق مش مكفيه بيستنى'), 'unfunded owed waits, never minted');
ok(text.includes('بسعر يوم قبولها'), 'mission locked price declared');
ok(text.includes(`بحد أقصى ${SPEND_CAP_PCT}٪ من الكلفة`), 'half-cost spend cap declared');
ok(text.includes('مش وسيلة دفع في السوق أو البورصة دلوقتي'), 'market/bourse spend limit declared');
ok(text.includes('ولا بتتحول لذهب في إيدك'), 'no cash-out declared');

// Under-covered: new mission offers stop until coverage recovers.
const weak = kingsCoinFundingView({ ...coin, reserveSilver: 500 });
ok(weak.coverageFull === false, 'under-coverage computed');
ok(weak.linesAr.join(' ').includes('عروض مهام جديدة واقفة'), 'offer stop declared');

// Engine facts the view describes are unchanged.
const split = splitLevy(1000);
ok(split.salary === 750 && split.mission === 250, 'levy split really 75/25');
const spend = spendCoins(coin, 'construction', 20000);
ok(spend.coinsUsedCents === 200 && spend.goldOutSilver === 2000, 'spend bounded by balance and reserve');
ok(spend.coin.coinCents === 0 && spend.coin.reserveSilver === 0, 'coins burn, reserve pays');
const capped = spendCoins({ ...coin, coinCents: 10000, reserveSilver: 100000 }, 'construction', 10000);
ok(capped.goldOutSilver === 5000, 'spend really capped at half the cost');
ok(spendCoins(coin, 'diamond', 10000).refused === true, 'diamond spend really refused');
const converted = convertOwed(coin);
ok(converted.summary.salaryPaidCents === 50, 'salary converts before mission queue');
ok(converted.coin.reserveSilver > coin.reserveSilver, 'conversion moves fund silver into reserve');

// The one view is what the player actually reads.
const palace = readFileSync(new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url), 'utf8');
ok(palace.includes('kingsCoinFundingView(state.kingsCoin).linesAr'), 'palace card reads the one view');
ok(palace.includes('عملة الملك — تمويل واحتياطي وصرف'), 'card titled funding/reserve/spending');
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
ok(dock.includes('حتى نصف كلفة البناء أو الأرض مع مبناها'), 'build button declares the cap');
const gameState = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
ok((gameState.match(/spendCoins\(/g) ?? []).length === 2 && !gameState.includes("spendCoins(state.kingsCoin, 'market'") && !gameState.includes("spendCoins(state.kingsCoin, 'bourse'"), 'only construction spend paths are wired');
const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
ok(chains.includes('رسوم السوق والبورصة لصندوق المهام صفر دلوقتي'), 'advisor card declares zero fee stream');
ok(chains.includes('عملات جوائز الأهداف منحة من اللعبة') && !chains.includes('بتموّلها الخزينة'), 'advisor card declares grant, no treasury funding');

console.log(`v3309 kings coin funding reserve spend: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
