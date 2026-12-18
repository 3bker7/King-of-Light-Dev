// V3.820 — People's Bank last-trade line. Every monthly buy/sell was
// joined into one visible line; five trades already reach 15 words,
// breaking احمد's 2026-12-17 under-12-words law.
import { createFreshGameState } from '../src/game/gameState';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../src/game/constants';
import { processBankMonth, sanitizePeoplesBankOnHydrate } from '../src/game/bank';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const s = createFreshGameState();
const prices: Record<string, number> = {};
for (const res of TRADED_RESOURCES) prices[res] = (BASE_BUY_PRICES[res] ?? 10) * 0.5;
const out = processBankMonth({
  cubes: s.cubes,
  gold: s.gold,
  palaceOfPeople: { ...s.palaceOfPeople, gold: 100000 },
  bankTrust: s.bankTrust,
  bankLoans: [],
  peoplesBank: { gold: 100000, silver: 0, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
  prices,
  dailyBought: {},
  dailySold: {},
  totalMonths: s.totalMonths,
  day: s.day,
  lastBankNetWorthWarnMonth: -99,
  isOffline: false,
});
const text = out.peoplesBank.lastTradeAr ?? '';
const lines = text.split('\n').filter(Boolean);
check('bank traded at least five goods', lines.length >= 5, text);
check('each trade own line', lines.every((l) => /^(اشترى|باع) /.test(l)), text);
check('every line under 12 words', lines.every((l) => words(l) < 12), text);
check('no comma-joined trades', !text.includes('،'), text);

// Old saves: joined line rebuilt into separate lines on hydrate.
const old = sanitizePeoplesBankOnHydrate({
  gold: 5000, portfolio: {}, totalTrades: 5, lastTradeMonth: 6,
  lastTradeAr: 'اشترى 100 سمك، اشترى 100 قمح، اشترى 100 خشب، اشترى 100 حجر، اشترى 100 حديد',
});
const oldLines = (old.lastTradeAr ?? '').split('\n').filter(Boolean);
check('old joined save rebuilt per trade', oldLines.length === 5, old.lastTradeAr ?? '');
check('old lines under 12 words', oldLines.every((l) => words(l) < 12), old.lastTradeAr ?? '');

// No-trade honesty preserved.
const none = sanitizePeoplesBankOnHydrate({
  gold: 0, portfolio: {}, totalTrades: 0, lastTradeMonth: null,
  lastTradeAr: 'لم يتداول هذا الشهر',
});
check('no-trade line untouched', none.lastTradeAr === 'لم يتداول هذا الشهر');

check('version V3.820', GAME_VERSION === 'V3.820', GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
