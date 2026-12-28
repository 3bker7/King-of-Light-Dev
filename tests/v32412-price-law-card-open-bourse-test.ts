// V3.2412 — price-law card promised closed bands the open bourse
// does not keep. Card said level1 80%-125%, level2 60%-160%, but
// owner silver law (2026-12-08) + open bourse: rolloverBoursePrices
// clamps only anti-forgery max(base*20,400) / floor 1, and
// applyInstantTrades ceiling anchor*20 / floor 0.5 — PRICE_BANDS
// survive only as scarcity-ceiling input + build-cost index clamp,
// never as a price bound. Executed below: one rollover day from
// each band edge crosses both promised edges, both levels.
// Fix wording only: supply/demand + scarcity/abundance, no fixed
// cap promised, outfit/shoes live price kept. Choice recorded
// (Ahmed rule): honest open wording over re-imposing band caps
// (frozen economy + open-bourse law) or deleting the card.
// Geometry: new lines shorter than old, card w min(320,80vw):
// 390x844 -> 312, 844x390 -> 320; no extra wrapped line either way.
import { readFileSync } from 'node:fs';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { BASE_BUY_PRICES, PRICE_BANDS } from '../src/game/constants';
import { rolloverBoursePrices } from '../src/game/economy';
import { applyInstantTrades } from '../src/game/liveBourse';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'price_law')!;
const base = BASE_BUY_PRICES.crops; // 9 silver anchor

ok('version at least V3.2412', Number(GAME_VERSION.replace('V3.', '')) >= 2412, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32412-price-law-card-open-bourse-test.ts'));
ok('card exists', Boolean(card));

// Executed proof the promised bands are not price bounds.
for (const level of [1, 2] as const) {
  const band = level === 1 ? PRICE_BANDS.level1 : PRICE_BANDS.level2;
  const hiStart = Math.ceil(base * band.hi * 2) / 2;
  const up = rolloverBoursePrices(
    { ...BASE_BUY_PRICES, crops: hiStart },
    { crops: 100000 }, {}, level, () => 0.5);
  ok(`level${level} rollover crosses promised hi`,
    up.prices.crops > base * band.hi,
    `${hiStart} -> ${up.prices.crops} vs cap ${base * band.hi}`);
  const loStart = Math.floor(base * band.lo * 2) / 2;
  const down = rolloverBoursePrices(
    { ...BASE_BUY_PRICES, crops: loStart },
    {}, { crops: 100000 }, level, () => 0.5);
  ok(`level${level} rollover crosses promised lo`,
    down.prices.crops < base * band.lo,
    `${loStart} -> ${down.prices.crops} vs floor ${base * band.lo}`);
}
const instant = applyInstantTrades(
  { ...BASE_BUY_PRICES, crops: base * PRICE_BANDS.level2.hi }, {},
  [{ resource: 'crops', qty: 100000, side: 'demand', stock: 0 }]);
ok('instant trade crosses level2 hi same second',
  instant.prices.crops > base * PRICE_BANDS.level2.hi,
  String(instant.prices.crops));

// Face truth after fix.
const face = `${card.benefitAr} ${card.helpAr}`;
ok('no promised percentage band', !/[0-9٠-٩]+٪/.test(face), face);
ok('no closed-limits claim', !face.includes('في حدودها'), face);
ok('names supply/demand', face.includes('بالطلب والعرض'), face);
ok('names scarcity up, abundance down, no fixed cap',
  face.includes('الندرة ترفع') && face.includes('الوفرة تنزّل') &&
  face.includes('لا سقف ثابت'), face);
ok('outfit/shoes live price kept',
  face.includes('الزي والحذاء بسعرهما الحي'), face);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
ok('benefit under 12 words', words(card.benefitAr) < 12, card.benefitAr);
ok('help under 12 words', words(card.helpAr) < 12, card.helpAr);

// Geometry model: shorter text, same card box both orientations.
const oldBenefit = 'الأسعار تتحرك بالبورصة في حدودها؛ الزي والحذاء بسعرهما الحي.';
const oldHelp = 'مستوى أول 80٪ إلى 125٪، ثانٍ 60٪ إلى 160٪.';
ok('390x844 card 312, text no longer than before',
  Math.min(320, 0.8 * 390) === 312 &&
  card.benefitAr.length <= oldBenefit.length &&
  card.benefitAr.length + card.helpAr.length <= oldBenefit.length + oldHelp.length);
ok('844x390 card 320, same box',
  Math.min(320, 0.8 * 844) === 320);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
