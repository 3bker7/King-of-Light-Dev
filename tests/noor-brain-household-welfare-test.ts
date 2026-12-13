// The household welfare reading: the headline kept, and the kinds of poverty it cannot tell apart.
//
// Run: npx tsx tests/noor-brain-household-welfare-test.ts
import { householdWelfare, welfareOf, describeWelfare, WELFARE_CATEGORIES, HouseholdPanel, HouseholdYear } from '../src/ai/noor-brain/economy/EconomyHouseholdWelfare';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

const OPTS = { landPrice: 9 };
const y = (income: number, essentials = 10, extra: Partial<HouseholdYear> = {}): HouseholdYear => ({
  income, essentials, cash: 0, land: 0, cap: 0, debt: 0, shortfall: 0, ...extra,
});
const panel = (id: number, years: HouseholdYear[]): HouseholdPanel => ({ id, years });
const repeat = (n: number, one: HouseholdYear) => Array.from({ length: n }, () => ({ ...one }));

// ── 1. The headline is kept exactly as the kingdom reports it ───────────────────────────────────────────────
{
  const r = welfareOf([panel(1, [y(5)]), panel(2, [y(20)])], OPTS);
  check('the headline counts the household below one basket', r.headline.poor === 1, `${r.headline.poor}`);
  check('and its share is over households observed', Math.abs(r.headline.share - 0.5) < 1e-12, `${r.headline.share}`);
  check('a household with no year on record is absent, not poor', welfareOf([panel(1, [])], OPTS).absent === 1);
}

// ── 2. Poverty with a record is not poverty with a bad year ─────────────────────────────────────────────────
{
  const oneBadYear = panel(1, [y(20), y(20), y(20), y(20), y(20), y(5)]);
  const fourBad = panel(2, [y(5), y(5), y(5), y(5), y(20), y(20)]);
  const a = householdWelfare(oneBadYear, OPTS);
  const b = householdWelfare(fourBad, OPTS);
  check('one bad year in six is temporary', a.category === 'temporarily_poor', a.category);
  check('four bad years in six is chronic', b.category === 'chronically_poor', b.category);
  check('the record keeps the count of poor years', b.poorYears === 4, `${b.poorYears}`);
  check('chronic is a property of the record, not of today', householdWelfare(panel(3, [y(5), y(5), y(5), y(20), y(20), y(20)]), OPTS).category === 'chronically_poor');
}

// ── 3. The household the headline cannot see ────────────────────────────────────────────────────────────────
{
  const nothing = panel(1, [y(20, 10, { cash: 2, land: 0, cap: 0, debt: 0 })]);
  const r = welfareOf([nothing], OPTS);
  const w = householdWelfare(nothing, OPTS);
  check('above one basket with no land, no capital and under a basket of coin is asset poor', w.category === 'asset_poor', w.category);
  check('and the headline never counts it', r.headline.poor === 0, `${r.headline.poor}`);
  check('the reading names it as invisible to the headline', r.invisibleAssetPoor === 1, `${r.invisibleAssetPoor}`);
  check('a little land takes it out of asset poverty', householdWelfare(panel(2, [y(20, 10, { land: 1 })]), OPTS).category === 'secure');
}

// ── 4. Below one basket with a cushion is a different problem from below one basket without one ──────────────
{
  const cushioned = householdWelfare(panel(1, [y(5, 10, { cash: 40 })]), OPTS);
  const bare = householdWelfare(panel(2, [y(5, 10, { cash: 1 })]), OPTS);
  check('five coin below a ten-coin basket with forty coin in hand is income poor, asset secure', cushioned.category === 'income_poor_asset_secure', cushioned.category);
  check('the same income with one coin in hand is temporary poverty', bare.category === 'temporarily_poor', bare.category);
  check('net worth is read in baskets', Math.abs(cushioned.lastWealthBaskets - 4) < 1e-12, `${cushioned.lastWealthBaskets}`);
  check('debt comes off the cushion', householdWelfare(panel(3, [y(5, 10, { cash: 40, debt: 35 })]), OPTS).category === 'temporarily_poor');
}

// ── 5. Hunger comes first ───────────────────────────────────────────────────────────────────────────────────
{
  const hungryRich = householdWelfare(panel(1, [y(5, 10, { cash: 100, shortfall: 0.06 })]), OPTS);
  check('a household short of its food is subsistence insecure whatever it owns', hungryRich.category === 'subsistence_insecure', hungryRich.category);
  check('the worst shortfall on record is kept', Math.abs(hungryRich.worstShortfall - 0.06) < 1e-12, `${hungryRich.worstShortfall}`);
  check('a shortfall below the engine rule is not hunger', householdWelfare(panel(2, [y(5, 10, { cash: 100, shortfall: 0.04 })]), OPTS).category === 'income_poor_asset_secure');
  const r = welfareOf([panel(1, [y(5, 10, { shortfall: 0.5 })])], OPTS);
  check('the reading counts poor and hungry separately', r.poorAndHungry === 1, `${r.poorAndHungry}`);
}

// ── 6. Precedence: one household, one category ─────────────────────────────────────────────────────────────
{
  const chronicWithCushion = householdWelfare(panel(1, [y(5, 10, { cash: 100 }), y(5, 10, { cash: 100 }), y(5, 10, { cash: 100 })]), OPTS);
  check('a chronic record outranks a cushion', chronicWithCushion.category === 'chronically_poor', chronicWithCushion.category);
  const panels = [
    panel(1, [y(5)]), panel(2, [y(20)]), panel(3, [y(20, 10, { cash: 1 })]), panel(4, [y(5, 10, { shortfall: 0.2 })]),
  ];
  const r = welfareOf(panels, OPTS);
  const total = WELFARE_CATEGORIES.reduce((s, c) => s + r.counts[c], 0);
  check('every household lands in exactly one category', total === r.m, `${total} of ${r.m}`);
  check('the shares sum to one', Math.abs(WELFARE_CATEGORIES.reduce((s, c) => s + r.shares[c], 0) - 1) < 1e-12);
}

// ── 7. The thresholds are the caller's, and the defaults are the documented ones ────────────────────────────
{
  const twoOfSix = panel(1, [y(5), y(5), y(20), y(20), y(20), y(20)]);
  const twoOfSixW = householdWelfare(twoOfSix, OPTS);
  check('two poor years of six, now above the line owning nothing, reads asset poor', twoOfSixW.category === 'asset_poor', twoOfSixW.category);
  const twoOfSixPoorNow = householdWelfare(panel(12, [y(5), y(20), y(20), y(20), y(20), y(5)]), OPTS);
  check('two poor years of six with a bad year now is temporary', twoOfSixPoorNow.category === 'temporarily_poor', twoOfSixPoorNow.category);
  check('and three of six is chronic at the default half', householdWelfare(panel(14, [y(5), y(5), y(5), y(20), y(20), y(5)]), OPTS).category === 'chronically_poor');
  check('a one-year record is never chronic', householdWelfare(panel(9, [y(5)]), OPTS).category === 'temporarily_poor');
  check('a two-year record is never chronic', householdWelfare(panel(10, [y(5), y(5)]), OPTS).category === 'temporarily_poor');
  check('a three-year record all poor is chronic', householdWelfare(panel(11, [y(5), y(5), y(5)]), OPTS).category === 'chronically_poor');
  check('and chronic if the caller asks for a third', householdWelfare(twoOfSix, { ...OPTS, chronicShare: 0.33 }).category === 'chronically_poor');
  const rich = panel(2, [y(5, 10, { cash: 40 })]);
  check('four baskets is a cushion at the default of three', householdWelfare(rich, OPTS).category === 'income_poor_asset_secure');
  check('and not a cushion if the caller asks for five', householdWelfare(rich, { ...OPTS, assetSecureBaskets: 5 }).category === 'temporarily_poor');
  check('two baskets of coin is not a cushion at the default', householdWelfare(panel(13, [y(5, 10, { cash: 20 })]), OPTS).category === 'temporarily_poor');
  check('hunger follows the engine rule unless the caller changes it', householdWelfare(panel(3, [y(5, 10, { cash: 100, shortfall: 0.02 })]), { ...OPTS, subsistenceShortfall: 0.01 }).category === 'subsistence_insecure');
}

// ── 8. Plain lines for a person reading the result ─────────────────────────────────────────────────────────
{
  const r = welfareOf([panel(1, [y(5)]), panel(2, [y(20)]), panel(3, [y(20, 10, { cash: 1 })])], OPTS);
  const lines = describeWelfare(r, 'seed 5');
  check('the first line is the headline', lines[0].startsWith('seed 5: 3 households, 33.3% below one basket this year'), lines[0]);
  check('an empty category is left out rather than printed as zero', !lines.some((l) => l.includes('subsistence_insecure')), JSON.stringify(lines));
  check('the invisible households are named', lines.some((l) => l.includes('not poor but owning nothing: 2')), JSON.stringify(lines));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
