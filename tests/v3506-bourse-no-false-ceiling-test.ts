// V3.506 — bourse scarcity ceiling was displayed/reported as
// applied while rollover clamped only at anti-forgery sanity
// (base x20, min 400; owner open-bourse law: no per-resource cap).
// Honest fix: no ceiling claim anywhere player-facing; cover still
// scales the move. Price may pass 2x base under real net demand.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { rolloverBoursePrices } from '../src/game/economy';
import { BASE_BUY_PRICES, createEmptyTradeVolumes } from '../src/game/constants';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.506', Number(GAME_VERSION.replace('V3.', '')) >= 506, GAME_VERSION);

const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
const story = readFileSync('src/game/marketStory.ts', 'utf8');
ok('panel shows no scarcity ceiling', !panel.includes('ceilingLabel'));
ok('story claims no applied ceiling', !story.includes('سقف السعر المطبق'));

// Negative control: crops base 5, price already 11 (>2x), strong net
// demand, zero cover — price still rises past the old declared cap.
const prices = { ...BASE_BUY_PRICES, crops: 11 };
const bought = { ...createEmptyTradeVolumes(), crops: 300 };
const r = rolloverBoursePrices(prices, bought, createEmptyTradeVolumes(), 2, () => 0.5, { crops: 0 });
ok('price passes 2x base under demand', r.prices.crops > 11, String(r.prices.crops));
console.log(fails ? `${fails} FAIL` : 'v3506 ok');
process.exit(fails ? 1 : 0);
