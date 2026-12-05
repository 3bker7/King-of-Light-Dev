// NoorBrain self-check. New file, touches nothing else.
// Run: npx tsx tests/noor-brain-test.ts   (or: bun tests/noor-brain-test.ts)
// Imports use ../src directly (not ../repo/src) so the file also type-checks with no symlink.
import {
  Blackboard, InfluenceMap, ACTIONS, MAX_BIAS,
  decide, recommend, needsOf, applyCurve, prospect, learn, fade, newMemory, updateTrust, makeRng, hashInts,
  pickSpendFor, pickComplaint, rulerModeOf, actionsFor, thresholdsOf, effectiveApproval, taxApprovalPenalty, povertyLineOf, dissatisfactionLineOf, leavePressure, stepLeaveResolve, stepRulerStanding, leaveBarrier, stepConfidence, trustDrag, stepDrive, outputMultiplier, DRIVE_WEAR, DRIVE_GAIN, CONFIDENCE_RATE,
  type LeaveSignals,
  type ActionId, type ActorView, type Decision, type Memory, type Role, type WorldView,
} from '../src/ai/noor-brain/NoorBrain';
import {
  DIMS, NEUTRAL, NILE, HELLENIC, SEEDS, NO_CONDITIONS, TRAITS_BY_ID,
  makeCulture, stepCulture, view, chronicle, cultureSummary, influenceReach,
  type Conditions, type CultureState, type Contact,
} from '../src/ai/noor-brain/Culture';
import {
  CURRENTS, startEra, stepEra, effectsAt, visibleSigns, named, meanAdoption, nextCurrent, retireInto,
  resisterSqueeze, adoptionStep, eraSummary,
  type EraState, type KingdomReading,
} from '../src/ai/noor-brain/Era';
import {
  stepWorld, tradeStep, migrationStep, informationStep, impliedPrice, attractiveness, priceMultiplier,
  goldTotal, TRADE_SHARE, PAIR_OUTPUT_CAP, MIGRATION_CAP, PRICE_NUDGE_MAX,
  type KingdomSummary, type Knownness,
} from '../src/ai/noor-brain/WorldLayer';

let pass = 0, fail = 0;
const failures: string[] = [];
function check(n: string, c: boolean, d = '') { if (c) pass++; else { fail++; failures.push('FAIL ' + n + ' ' + d); } }
function near(a: number, b: number, tol = 1e-9) { return Math.abs(a - b) <= tol; }
function note(name: string, v: number | string) { console.log("  note    " + name + " = " + v); }
function section(t: string) { console.log('\n-- ' + t); }

// ------------------------------------------------------------------ helpers

const world = (over: Partial<WorldView> = {}): WorldView => ({
  month: 12, seed: 7, population: 120, unemployment: 0.2, zeroWealth: 0.2, gini: 0.45,
  approval: 0.6, priceChange: 0.01, shortage: 0.2, shortageTrend: 0, surplus: 0.1,
  businessCount: 8, businessTarget: 12,
  ruler: { gold: 900, monthlyIncome: 90, monthlyCommitments: 80, taxTakePct: 10, taxCapPct: 50 },
  rivalAttraction: 0.2, grantCandidates: 3, partnerFit: 0.3,
  ...over,
});

const actor = (over: Partial<ActorView> = {}): ActorView => ({
  id: 11, role: 'citizen', wealth: 40, income: 0, expenses: 20, mood: -20,
  traits: { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 },
  employed: false, knownness: 0.6, trust: {}, peersDoing: {}, memory: newMemory(),
  ...over,
});

const scoreOf = (d: Decision, id: ActionId) => d.ranked.find((r) => r.id === id)?.score ?? -1;

const cond = (over: Partial<Conditions> = {}): Conditions => ({ ...NO_CONDITIONS, ...over });

const kingdom = (over: Partial<KingdomSummary> = {}): KingdomSummary => ({
  id: 'a', nameEn: 'A', population: 200, capacity: 240, gold: 500,
  goodsSupply: 120, goodsNeed: 100, wage: 10, employment: 0.8, approval: 0.6,
  reputation: 55, wealth: 4000, borderCost: 0.2, culture: { dims: {} },
  ...over,
});

const reading = (over: Partial<KingdomReading> = {}): KingdomReading => ({
  id: 'a', literacy: 0.5, courts: 0.5, tradeContact: 0.5, water: 0.5, roads: 0.5, wealth: 0.5,
  culture: { dims: {} }, ...over,
});

// =========================================================== A. the brain

section('A. decision model');
{
  const w = world();
  const a = actor({ id: 21 });
  const d1 = decide({ actor: a, world: w });
  const d2 = decide({ actor: a, world: w });
  check('same input, same decision', d1.action === d2.action && near(d1.score, d2.score), d1.action + ' vs ' + d2.action);
  check('every action belongs to its role', actionsFor('citizen').every((x) => x.role === 'citizen') && ACTIONS.length === 32, String(ACTIONS.length));

  const bb = new Blackboard();
  bb.post('shortage', 0.5, 10, 'test');
  check('blackboard knownness decays to zero', near(bb.knownness('shortage', 10), 1) && near(bb.knownness('shortage', 16), 0) && bb.knownness('missing', 10) === 0);

  const map = new InfluenceMap(6, 6);
  map.stamp('demand', 4, 1, 3, 1);
  const best = map.best({ demand: 1 });
  check('influence map finds the stamped cell', best?.cell === map.idx(4, 1), String(best?.cell));

  check('losses weigh more than gains', prospect(0.5, 0.5) < 0.5 && prospect(0.9, 0.2) > 0.5 && prospect(0.6, 0.4) < 0.5);
  check('logistic curve is pinned at 0 and 1', near(applyCurve({ kind: 'logistic', mid: 0.4, steep: 9 }, 0), 0, 1e-9) && near(applyCurve({ kind: 'logistic', mid: 0.4, steep: 9 }, 1), 1, 1e-9));

  const rich = needsOf(actor({ wealth: 1000, expenses: 20 }));
  const poor = needsOf(actor({ wealth: 0, expenses: 20 }));
  check('need for security falls with a cushion', poor.security > rich.security, poor.security + ' / ' + rich.security);

  const thrifty = needsOf(actor({ culture: { dims: { thrift: 0.95 } } }));
  const spendy = needsOf(actor({ culture: { dims: { thrift: 0.05 } } }));
  check('a saving culture feels safer with the same money', thrifty.security < spendy.security, thrifty.security + ' / ' + spendy.security);
}

// ====================================================== B. the ruler guard

section('B. the player is never played');
{
  const w = world();
  const player = actor({ id: 0, role: 'ruler', rulerMode: 'player', wealth: 900 });
  const caretaker = actor({ id: 0, role: 'ruler', rulerMode: 'caretaker', wealth: 900 });
  const npc = actor({ id: 0, role: 'ruler', rulerMode: 'npc', wealth: 900 });
  const implicit = actor({ id: 0, role: 'ruler', wealth: 900 });

  const dp = decide({ actor: player, world: w });
  check('a player ruler is blocked by code', dp.applicable === false && dp.guard === 'player_ruler', String(dp.guard));
  check('a blocked ruler decision does nothing', dp.action === 'r_hold' && dp.score === 0 && dp.ranked.length === 0);
  const dc = decide({ actor: caretaker, world: w });
  check('a caretaker is blocked too (offline is survival, not growth)', dc.applicable === false && dc.guard === 'caretaker');
  const dn = decide({ actor: npc, world: w });
  check('an NPC ruler decides', dn.applicable === true && dn.guard === undefined);
  check('an absent rulerMode means npc', rulerModeOf(implicit) === 'npc' && decide({ actor: implicit, world: w }).applicable);

  const recs = recommend({ actor: player, world: w }, 3);
  check('the player gets advice instead', recs.length === 3 && recs.every((r) => r.advisory === true));
  check('advice is ranked', recs[0].score >= recs[1].score && recs[1].score >= recs[2].score);
  check('advice carries reasons', recs[0].reasons.length === 3 && recs[0].reasons[0].startsWith('+'));
  check('advice and the NPC choice agree', recs[0].action === decide({ actor: npc, world: w }).action, recs[0].action + ' / ' + decide({ actor: npc, world: w }).action);
  check('only a ruler gets advice', recommend({ actor: actor(), world: w }).length === 0);
}

// =============================================== C. subjects feel the ruler

section('C. the tax bite reaches the street');
{
  const calm = decide({ actor: actor({ id: 31, leaveResolve: 1 }), world: world({ rulerTaxDelta: 0 }) });
  const squeezed = decide({ actor: actor({ id: 31, leaveResolve: 1 }), world: world({ rulerTaxDelta: 0.12 }) });
  check('a tax rise makes petitioning more attractive', scoreOf(squeezed, 'c_petition') > scoreOf(calm, 'c_petition'),
    scoreOf(calm, 'c_petition').toFixed(3) + ' -> ' + scoreOf(squeezed, 'c_petition').toFixed(3));
  check('a tax rise makes leaving more attractive', scoreOf(squeezed, 'c_defect') > scoreOf(calm, 'c_defect'));

  const cultural = actor({ id: 32, culture: { dims: {}, spends: { education: 0, gold_jewelry: 1, food_gatherings: 0, housing: 0, leisure_cafe: 0, religious_giving: 0, travel_goods: 0 }, angers: { tax_surprise: 1 } } });
  const rng = makeRng(5);
  check('money goes where this culture puts it', pickSpendFor(cultural, rng) === 'gold_jewelry');
  const complaint = pickComplaint(cultural, world({ grievances: { tax_surprise: 0.9, price_gouging: 0.4 } }));
  check('a complaint names what angers them most', complaint === 'tax_surprise', String(complaint));
  check('no culture, no invented spend', pickSpendFor(actor(), rng) === undefined);
}

// ========================================================== D. grown culture

section('D. culture is grown, not worn');
{
  const s0 = makeCulture(NILE, 'k1', 0);
  check('a seed becomes a living state', s0.traits.length > 0 && s0.history.length === 0 && s0.monthsLived === 0);
  check('the seed is only a starting point', DIMS.every((d) => s0.dims[d] === SEEDS.nile.dims[d]) && Object.keys(SEEDS).length === 4);

  const neutral = makeCulture(NEUTRAL, 'k0', 0);
  const nv = view(neutral);
  check('a neutral culture leans nowhere', DIMS.every((d) => near(nv.dims[d], 0.5, 1e-9)));

  // one kingdom, two histories: same seed, different conditions, same rng seed
  let hard = makeCulture(NILE, 'hard', 0);
  let easy = makeCulture(NILE, 'easy', 0);
  for (let m = 1; m <= 120; m++) {
    hard = stepCulture(hard, { month: m, cond: cond({ hardship: 1, prosperity: 0, stability: 0.1, taxBurden: 0.9, promisesKept: 0.1 }), rng: makeRng(hashInts(m, 1)) });
    easy = stepCulture(easy, { month: m, cond: cond({ hardship: 0, prosperity: 1, stability: 1, taxBurden: 0.05, promisesKept: 1 }), rng: makeRng(hashInts(m, 1)) });
  }
  check('ten hard years make people save harder', hard.dims.thrift > easy.dims.thrift + 0.05, hard.dims.thrift.toFixed(3) + ' vs ' + easy.dims.thrift.toFixed(3));
  check('ten broken years cost trust', easy.dims.generalizedTrust > hard.dims.generalizedTrust + 0.05);
  check('the same ten years are told as a history', hard.history.length >= 3 && chronicle(hard, 3).length === 3);
  check('one month can never rebrand a culture', Math.abs(hard.dims.powerDistance - s0.dims.powerDistance) < 0.9);
  check('the summary is readable', cultureSummary(hard).includes('Nile'));

  // a trait held up by an institution dies when the institution goes
  let dying = makeCulture(SEEDS.gulf, 'g1', 0);
  const hadWaqf = dying.traits.some((t) => t.id === 'waqf_charity');
  for (let m = 1; m <= 150; m++) dying = stepCulture(dying, { month: m, cond: cond({ institutions: { waqf: 0, market: 0.2 } }), rng: makeRng(hashInts(m, 2)) });
  check('a disposition dies with the institution behind it', hadWaqf && !dying.traits.some((t) => t.id === 'waqf_charity'));
  check('a dead trait leaves a trace, not a scar', (dying.residue.waqf_charity ?? 0) > 0 && (dying.residue.waqf_charity ?? 0) < 0.5);
  check('its death is written down', dying.history.some((h) => h.kind === 'trait_died' && h.traitId === 'waqf_charity'));

  // and a new one can be born from conditions nobody chose
  let born = makeCulture(NILE, 'k2', 0);
  for (let m = 1; m <= 60; m++) born = stepCulture(born, { month: m, cond: cond({ institutions: { records: 1 }, tradeContact: 1, prosperity: 0.7 }), rng: makeRng(hashInts(m, 3)) });
  check('a useful new habit takes hold on its own', born.traits.some((t) => t.id === 'written_ledger'));
  check('its birth is written down', born.history.some((h) => h.kind === 'trait_born' && h.traitId === 'written_ledger'));

  // the ruler's imprint fades instead of branding
  let pressed = makeCulture(NILE, 'k3', 0);
  for (let m = 1; m <= 24; m++) pressed = stepCulture(pressed, { month: m, cond: cond({ taxBurden: 1, promisesKept: 0.2 }), rng: makeRng(hashInts(m, 4)) });
  const low = pressed.dims.generalizedTrust;
  for (let m = 25; m <= 84; m++) pressed = stepCulture(pressed, { month: m, cond: cond({ taxBurden: 0.1, promisesKept: 1, stability: 1 }), rng: makeRng(hashInts(m, 4)) });
  check('a hard ruler leaves a mark', low < s0.dims.generalizedTrust, low.toFixed(3) + ' vs ' + s0.dims.generalizedTrust.toFixed(3));
  check('and the mark fades when he changes', pressed.dims.generalizedTrust > low + 0.01, low.toFixed(3) + ' -> ' + pressed.dims.generalizedTrust.toFixed(3));
  check('the history says a ruler did it', pressed.history.some((h) => h.source === 'ruler'));

  // contact: admiration pulls you toward a neighbour, contempt pushes you away
  const them = { ...view(makeCulture(HELLENIC, 'x', 0)), dims: Object.fromEntries(DIMS.map((d) => [d, 0.95])) } as ReturnType<typeof view>;
  const admire: Contact = { view: them, reach: 1, reputation: 95, exposure: 1 };
  const despise: Contact = { view: them, reach: 1, reputation: 5, exposure: 1 };
  let pulled = makeCulture(NILE, 'k4', 0);
  let pushed = makeCulture(NILE, 'k4', 0);
  for (let m = 1; m <= 24; m++) {
    pulled = stepCulture(pulled, { month: m, cond: cond(), rng: makeRng(hashInts(m, 5)), contacts: [admire] });
    pushed = stepCulture(pushed, { month: m, cond: cond(), rng: makeRng(hashInts(m, 5)), contacts: [despise] });
  }
  check('an admired neighbour is copied', pulled.dims.generalizedTrust > pushed.dims.generalizedTrust + 0.01,
    pulled.dims.generalizedTrust.toFixed(3) + ' vs ' + pushed.dims.generalizedTrust.toFixed(3));
  check('reach needs both reputation and wealth', influenceReach(95, 100000, 100000) > influenceReach(95, 0, 100000) && influenceReach(95, 100000, 100000) > influenceReach(5, 100000, 100000));
  check('the trait library is defined for every seeded trait', Object.values(SEEDS).every((sd) => Object.keys(sd.traits).every((t) => TRAITS_BY_ID[t])));
}

// ================================================================ E. the era

section('E. the world moves on');
{
  let era = startEra(CURRENTS[0].id, 0);
  const advanced = reading({ id: 'rich', literacy: 0.95, courts: 0.9, tradeContact: 0.9, wealth: 0.8 });
  const backward = reading({ id: 'poor', literacy: 0.05, courts: 0.05, tradeContact: 0.05, wealth: 0.1 });
  for (let m = 1; m <= 36; m++) {
    era = stepEra(era, { month: m, seed: 11, kingdoms: [advanced, backward], contacts: { rich: 0, poor: 0 } });
  }
  const a = era.adoption.rich ?? 0;
  const b = era.adoption.poor ?? 0;
  check('a new practice spreads unevenly', a > b + 0.05 && b >= 0, a.toFixed(3) + ' vs ' + b.toFixed(3));
  check('early adopters are ahead, not everyone at once', a < 1 && a > 0.05);
  check('it is felt before it is named', named(era) === (era.visibility >= 0.35), String(era.visibility.toFixed(2)));
  check('the world can describe the change in plain words', eraSummary(era).includes('visible'));

  const half = effectsAt(CURRENTS[0].id, 0.5);
  const full = effectsAt(CURRENTS[0].id, 1);
  check('effects are read at that kingdom adoption', near(half.prices, full.prices / 2) && half.taxBase < full.taxBase);
  check('nothing happens at adoption zero', effectsAt(CURRENTS[0].id, 0).prices === 0);
  check('signs appear in order as it spreads', visibleSigns(CURRENTS[0].id, 0).length === 0 && visibleSigns(CURRENTS[0].id, 0.5).length > 0 && visibleSigns(CURRENTS[0].id, 1).length === CURRENTS[0].signs.length);

  const sq = resisterSqueeze(0.8, 0.1);
  check('a resister is squeezed by the world price', sq.priceGap > 0 && sq.wageGap < 0);
  check('the first current has a ruler side and a fear', CURRENTS.every((c) => c.rulerOptions.length >= 2 && c.fears.length >= 1));
  check('the currents are not modern technology', CURRENTS.every((c) => !/computer|internet|steam|electric|engine|factory/i.test(c.nameEn + c.what)));

  let old = era;
  for (let m = 37; m <= 130; m++) old = stepEra(old, { month: m, seed: 11, kingdoms: [advanced, backward], contacts: { rich: 0.6, poor: 0.3 } });
  const next = nextCurrent(old);
  check('the world can only move on once the last one is old and widespread', next === undefined || (old.age >= 60 && meanAdoption(old) >= 0.6));
  if (next) {
    const after = retireInto(old, next, 131);
    check('a retired current is spent and adoption restarts', after.spent.includes(old.currentId) && Object.keys(after.adoption).length === 0 && after.currentId === next.id);
  }
  check('adoption cannot run past 1', adoptionStep(0.99, 1, 0, 1, () => 0.5) <= 1);
  check('no fit, no adoption', adoptionStep(0, 0, 1, 0, () => 0.9) === 0);
}

// ============================================================== F. the world

section('F. kingdoms are separate and connected');
{
  const rich = kingdom({ id: 'a', goodsSupply: 200, goodsNeed: 100, gold: 900, wage: 14, approval: 0.8, employment: 0.9, reputation: 80 });
  const poor = kingdom({ id: 'b', goodsSupply: 60, goodsNeed: 140, gold: 900, wage: 6, approval: 0.35, employment: 0.5, reputation: 30 });
  const known: Knownness = { a: { b: 1 }, b: { a: 1 } };
  const wealthTotal = (ks: readonly KingdomSummary[]) => ks.reduce((t, k) => t + k.gold + k.wealth, 0);
  const before = goldTotal([rich, poor]);
  const wealthBefore = wealthTotal([rich, poor]);
  const res = stepWorld([rich, poor], known);
  check('gold is conserved across the world', near(wealthTotal(res.kingdoms), wealthBefore, 1e-6), wealthTotal(res.kingdoms) + ' vs ' + wealthBefore);
  check('nothing is minted by trade alone', near(goldTotal(tradeStep([rich, poor], known).kingdoms), before, 1e-6));
  check('a surplus meets a deficit', res.trades.length > 0 && res.trades[0].from === 'a' && res.trades[0].to === 'b');
  check('both sides gain or the trade does not happen', res.trades.every((t) => t.gainSeller >= 0 && t.gainBuyer >= 0 && t.gainSeller + t.gainBuyer > 0));
  check('the price sits between the two kingdoms', res.trades.every((t) => t.price >= Math.min(impliedPrice(rich), impliedPrice(poor)) && t.price <= Math.max(impliedPrice(rich), impliedPrice(poor))));
  check('trade is capped by the smaller side', res.trades.every((t) => t.goods <= PAIR_OUTPUT_CAP * Math.min(rich.goodsSupply, poor.goodsNeed) + 1e-9));
  check('spoilage follows the border', res.trades.every((t) => t.delivered <= t.goods));

  const blind = tradeStep([rich, poor], {});
  check('nobody trades with a place they know nothing about', blind.trades.length === 0);

  // symmetry: swap the two kingdoms and the same trade comes back
  const swapped = stepWorld([{ ...poor, id: 'a' }, { ...rich, id: 'b' }], known);
  check('the world does not favour anyone', near(res.trades[0].goods, swapped.trades[0].goods, 1e-9), res.trades[0].goods.toFixed(3) + ' vs ' + swapped.trades[0].goods.toFixed(3));

  // migration: people move toward the better-run place, but not all at once
  const mig = migrationStep([rich, poor], known);
  const moved = mig.moves.reduce((s, m) => s + m.people, 0);
  check('people move toward the better ruler', mig.moves.length > 0 && mig.moves[0].to === 'a');
  check('a kingdom cannot empty itself in one month', moved <= 0.005 * (rich.population + poor.population) + 1e-9, String(moved));
  const popBefore = rich.population + poor.population;
  check('nobody appears or disappears', near(mig.kingdoms.reduce((s, k) => s + k.population, 0), popBefore, 1e-6));
  check('crowding slows arrival', attractiveness(kingdom({ population: 240, capacity: 240 }), 10) < attractiveness(kingdom({ population: 100, capacity: 240 }), 10));
  check('a poor place looks better the less you know of it', attractiveness(poor, 10) < attractiveness(rich, 10));

  // news
  const grew = informationStep([rich, poor], { a: { b: 0.2 }, b: { a: 0.2 } }, res.trades, res.moves);
  check('news travels with trade and people', (grew.b?.a ?? 0) > 0.2);
  const faded = informationStep([rich, poor], { a: { b: 0.9 }, b: { a: 0.9 } }, [], []);
  check('and fades when contact stops', (faded.a?.b ?? 0) < 0.9);
  const barelyKnown = stepWorld([rich, poor], { a: { b: 0.15 }, b: { a: 0.15 } });
  check('a distant kingdom is judged near neutral', (barelyKnown.reputationSeen.b ?? 0) > 50 && (barelyKnown.reputationSeen.b ?? 0) < 79, String(barelyKnown.reputationSeen.b));
  check('the world reports a rival pull for every kingdom', Object.keys(res.rivalAttraction).length === 2 && (res.rivalAttraction.b ?? 0) > (res.rivalAttraction.a ?? 0));

  const mult = priceMultiplier(poor, 1);
  check('the world may bend a local price but not set it', Math.abs(mult - 1) <= PRICE_NUDGE_MAX + 1e-9);
}

// =============================================================== G. memory

section('G. learning, capped');
{
  let m: Memory = newMemory();
  for (let i = 0; i < 40; i++) m = learn(m, 'c_save', 1, i);
  check('a good outcome tilts the next choice', (m.bias.c_save ?? 0) > 0 && (m.bias.c_save ?? 0) <= MAX_BIAS + 1e-9);
  const faded = fade(fade(fade(m)));
  check('the tilt fades', (faded.bias.c_save ?? 0) < (m.bias.c_save ?? 0));
  const rng = makeRng(3);
  let t = 0;
  for (let i = 0; i < 5; i++) t = updateTrust(t, true, rng);
  check('cooperation builds trust', t > 0.5);
  let u = 0.9;
  for (let i = 0; i < 3; i++) u = updateTrust(u, false, makeRng(9));
  check('a defection costs more than a kindness earns', u < 0.9);
}

// ============================================================ H. thresholds

section('H. thresholds, not only gradients');
{
  const w = world({ approval: 0.6 });
  const poor = actor({ id: 41, wealth: 0, expenses: 20 });
  const ok = actor({ id: 42, wealth: 200, expenses: 20 });
  check('the poverty line is one month of expenses', thresholdsOf(poor, w).belowPoverty && !thresholdsOf(ok, w).belowPoverty);
  const poorDecision = decide({ actor: poor, world: w });
  const okDecision = decide({ actor: ok, world: w });
  const has = (d: Decision, id: ActionId) => d.ranked.some((r) => r.id === id);
  check('below the line, saving all but stops', scoreOf(poorDecision, 'c_save') < 0.5 * scoreOf(okDecision, 'c_save'), scoreOf(poorDecision, 'c_save').toFixed(3) + ' vs ' + scoreOf(okDecision, 'c_save').toFixed(3));
  check('below the line, an evening out all but stops', scoreOf(poorDecision, 'c_leisure') < 0.5 * scoreOf(okDecision, 'c_leisure') || !has(poorDecision, 'c_leisure'));
  check('below the line, any work at any wage pulls harder', scoreOf(poorDecision, 'c_seek_work') > scoreOf(okDecision, 'c_seek_work'),
    scoreOf(poorDecision, 'c_seek_work').toFixed(3) + ' vs ' + scoreOf(okDecision, 'c_seek_work').toFixed(3));

  const sour = world({ approval: 0.2 });
  const fine = world({ approval: 0.6 });
  const a1 = actor({ id: 43, mood: -60 });
  const past = decide({ actor: a1, world: sour });
  const near = decide({ actor: a1, world: fine });
  check('past the dissatisfaction line, a grumble becomes a demand', scoreOf(past, 'c_petition') > scoreOf(near, 'c_petition'),
    scoreOf(past, 'c_petition').toFixed(3) + ' vs ' + scoreOf(near, 'c_petition').toFixed(3));
  check('the line is a step, not a slope', thresholdsOf(a1, sour).pastDissatisfaction && !thresholdsOf(a1, fine).pastDissatisfaction);
}

// ============================================================== I. presence

section("I. the ruler's presence is a good");
{
  const start = { trust: 0.2, satisfaction: 0.5, reputation: 40 };
  let governed = start;
  let absent = start;
  for (let m = 0; m < 12; m++) {
    governed = stepRulerStanding(governed, 0.9);
    absent = stepRulerStanding(absent, 0.05);
  }
  check('a year of governing earns trust', governed.trust > start.trust + 0.08, governed.trust.toFixed(3));
  check('a year of absence costs trust', absent.trust < start.trust - 0.08, absent.trust.toFixed(3));
  check('presence lifts satisfaction and reputation too', governed.satisfaction > start.satisfaction && governed.reputation > start.reputation);
  check('absence lowers all three', absent.satisfaction < start.satisfaction && absent.reputation < start.reputation);
  const flat = stepRulerStanding(start, 0.35);
  check('being half-there changes nothing', near(flat.trust, start.trust, 1e-9) && near(flat.reputation, start.reputation, 1e-9));
  const lowGain = stepRulerStanding({ trust: 0.2, satisfaction: 0.5, reputation: 40 }, 0.9).trust - 0.2;
  const highGain = stepRulerStanding({ trust: 0.9, satisfaction: 0.5, reputation: 40 }, 0.9).trust - 0.9;
  check('trust is easier to lose than to earn at the top', highGain < lowGain, highGain.toFixed(4) + ' vs ' + lowGain.toFixed(4));
}

// ============================================================== J. leaving

section('J. leaving is bounded, informed and reversible');
{
  const signals = (over: Partial<LeaveSignals> = {}): LeaveSignals => ({
    satisfaction: 0.6, rulerTrust: 0.6, knownElsewhere: 0.7, wealth: 100, expenses: 20, homeAttachment: 0.3,
    belowPoverty: false, pastDissatisfaction: false, ...over,
  });
  check('trust moves people more than satisfaction', leavePressure(signals({ rulerTrust: 0.1, satisfaction: 0.9 })) > leavePressure(signals({ rulerTrust: 0.9, satisfaction: 0.1 })));
  check('the poorest want out first and can afford it last', leavePressure(signals({ wealth: 0 })) < leavePressure(signals({ wealth: 500 })),
    leavePressure(signals({ wealth: 0 })).toFixed(3) + ' vs ' + leavePressure(signals({ wealth: 500 })).toFixed(3));
  check('the uninformed leave last', leavePressure(signals({ knownElsewhere: 0 })) < leavePressure(signals({ knownElsewhere: 1 })));

  // one terrible month cannot empty a kingdom
  let one = 0;
  one = stepLeaveResolve(one, signals({ rulerTrust: 0, satisfaction: 0, knownElsewhere: 1, wealth: 500 }));
  check('one bad month is not a departure', one < leaveBarrier(500, 20), one.toFixed(3));
  const oneDecision = decide({ actor: actor({ id: 51, wealth: 500, leaveResolve: one }), world: world({ approval: 0, rulerTrust: 0, knownElsewhere: 1 }) });
  check('and the move is not even a candidate', !oneDecision.ranked.some((r) => r.id === 'c_defect'));

  // a sustained collapse is
  let sustained = 0;
  let months = 0;
  while (sustained < leaveBarrier(500, 20) && months < 60) {
    sustained = stepLeaveResolve(sustained, signals({ rulerTrust: 0.05, satisfaction: 0.1, knownElsewhere: 1, wealth: 500 }));
    months++;
  }
  check('a sustained collapse does reach a decision', sustained >= leaveBarrier(500, 20), 'after ' + months + ' months');
  note('months of sustained collapse to reach the decision', months);

  // a kingdom that is merely unhappy never accumulates enough to leave, however long it lasts
  let mild = 0;
  for (let i = 0; i < 120; i++) mild = stepLeaveResolve(mild, signals({ rulerTrust: 0.5, satisfaction: 0.6 }));
  check('ten unhappy years are not a departure', mild < leaveBarrier(500, 20), mild.toFixed(3));
  // and when the pressure eases, the resolve it was holding drains away with it
  const eased = stepLeaveResolve(sustained, signals({ rulerTrust: 0.5, satisfaction: 0.6 }));
  check('resolve cannot exceed what the present supports', eased < sustained, sustained.toFixed(3) + ' -> ' + eased.toFixed(3));

  // and it is reversible
  let recovered = sustained;
  let back = 0;
  while (recovered >= leaveBarrier(500, 20) && back < 60) {
    recovered = stepLeaveResolve(recovered, signals({ rulerTrust: 0.9, satisfaction: 0.9 }));
    back++;
  }
  check('when the ruler earns trust back, the intent fades', recovered < leaveBarrier(500, 20), 'after ' + back + ' months');
  note('months for the intent to fall back below the barrier', back);
}
// ====================================== K. nothing absorbs an effect (design law)

section('K. small causes reach their outcomes');
{
  const base = world({ approval: 0.5, rulerTaxDelta: 0 });
  const eff = (d: number) => effectiveApproval({ ...base, rulerTaxDelta: d });
  check('0.01 of tax moves approval', eff(0.01) < eff(0), eff(0).toFixed(4) + ' -> ' + eff(0.01).toFixed(4));
  check('a tax cut gives approval back', eff(-0.05) > eff(0));
  check('the same tax bites harder where cost of living is high', taxApprovalPenalty({ ...base, rulerTaxDelta: 0.1, livingShare: 0.85 }) > taxApprovalPenalty({ ...base, rulerTaxDelta: 0.1, livingShare: 0.5 }));
  check('no double counting when the game already carries it', taxApprovalPenalty({ ...base, rulerTaxDelta: 0.1, approvalIncludesTax: true }) === 0);
  note('approval penalty for a 15-point rise at default cost of living', taxApprovalPenalty({ ...base, rulerTaxDelta: 0.15 }).toFixed(4));
  const a = actor({ id: 61, wealth: 40, expenses: 12 });
  const petition = (d: number) => scoreOf(decide({ actor: a, world: world({ approval: 0.45, rulerTaxDelta: d }) }), 'c_petition');
  check('a small tax rise raises the pull to petition', petition(0.02) > petition(0), petition(0).toFixed(4) + ' -> ' + petition(0.02).toFixed(4));
  check('the pull grows with each step of the rise', petition(0.1) > petition(0.05) && petition(0.05) > petition(0.02));
  // lines are derived
  check('the poverty line rises with the kingdom median income', povertyLineOf(a, world({ medianIncome: 60 })) > povertyLineOf(a, world({ medianIncome: 10 })));
  check('the poverty line rises with the cost of living', povertyLineOf(actor({ expenses: 30 }), world()) > povertyLineOf(actor({ expenses: 10 }), world()));
  check('the dissatisfaction line follows what the kingdom is used to', dissatisfactionLineOf(world({ approvalNorm: 0.8 })) > dissatisfactionLineOf(world({ approvalNorm: 0.4 })));
  const near = thresholdsOf(a, world({ approval: 0.36 })).dissatisfactionDegree;
  const nearer = thresholdsOf(a, world({ approval: 0.35 })).dissatisfactionDegree;
  check('the line is smooth: a hair either side is nearly the same', Math.abs(near - nearer) < 0.2);
  // presence: continuous, no dead zone
  const mid = stepRulerStanding({ trust: 0.5, satisfaction: 0.5, reputation: 50 }, 0.42);
  check('a half-present ruler gains a little, not nothing', mid.trust > 0.5);
  const low = stepRulerStanding({ trust: 0.5, satisfaction: 0.5, reputation: 50 }, 0.28);
  check('a half-absent ruler loses a little, not nothing', low.trust < 0.5);
}

section('L. low trust is a cost on commitment; presence is a stock');
{
  const exp = actionsFor('business').find((a) => a.id === 'b_expand')!;
  const hold = actionsFor('business').find((a) => a.id === 'b_hold')!;
  const w1 = world({ rulerTrust: 1 });
  const w0 = world({ rulerTrust: 0 });
  check('no trust signal, no drag (satisfaction already carries that path)', trustDrag(world({ rulerTrust: undefined, confidence: undefined }), exp) === 0);
  check('the drag grows as trust falls, and a 0.01 change registers', trustDrag(world({ rulerTrust: 0.49 }), exp) > trustDrag(world({ rulerTrust: 0.5 }), exp), trustDrag(world({ rulerTrust: 0.49 }), exp).toFixed(5) + ' vs ' + trustDrag(world({ rulerTrust: 0.5 }), exp).toFixed(5));
  check('a binding action drags more than a no-op', trustDrag(w0, exp) > 0 && trustDrag(w0, hold) === 0);
  check('leaving is never dragged by distrust (exit, not commitment)', trustDrag(w0, ACTIONS.find((a) => a.id === 'c_defect')!) === 0);
  check('the ruler is never dragged by distrust of himself', trustDrag(w0, { role: 'ruler', commit: 4, horizon: 12 }) === 0 && trustDrag(w1, exp) === 0);
  // not double counted: the dragged options read no approval, so approval cannot reach them through a second path
  const dragged = ACTIONS.filter((a) => a.role !== 'ruler' && a.commit > 0 && a.id !== 'c_defect');
  const mp = new InfluenceMap(6, 6);
  for (let i = 0; i < 6; i++) mp.stamp('demand', i, 3, 1, 1);
  mp.diffuse('demand', 1);
  const a1 = actor({ role: 'business', wealth: 2000, income: 300, expenses: 100, margin: 0.2, backlog: 0.6, traits: { generosity: 0, sociability: 0, ambition: 0.5, honesty: 0, piety: 0 } });
  const lowA = decide({ actor: a1, world: world({ approval: 0.1, rulerTrust: 0.5 }), map: mp }).ranked.find((r) => r.id === 'b_expand');
  const highA = decide({ actor: a1, world: world({ approval: 0.9, rulerTrust: 0.5 }), map: mp }).ranked.find((r) => r.id === 'b_expand');
  check('approval alone does not move expanding a business (no second path)', !!lowA && !!highA && lowA.score > 0 && Math.abs(lowA.score - highA.score) < 1e-9, lowA?.score.toFixed(3) + ' vs ' + highA?.score.toFixed(3));
  void dragged;
  const lowT = decide({ actor: a1, world: world({ approval: 0.5, rulerTrust: 0.05 }), map: mp }).ranked.find((r) => r.id === 'b_expand');
  const highT = decide({ actor: a1, world: world({ approval: 0.5, rulerTrust: 0.95 }), map: mp }).ranked.find((r) => r.id === 'b_expand');
  check('trust alone does move it, and the reason is named', !!lowT && !!highT && lowT.score < highT.score && lowT.why.some((x) => x.name === 'low_trust_drag'), lowT?.score.toFixed(3) + ' vs ' + highT?.score.toFixed(3));
  // confidence: falls faster than it rises, never absorbs a small change
  const down = 0.8 - stepConfidence(0.8, 0.2);
  const up = stepConfidence(0.2, 0.8) - 0.2;
  check('confidence falls faster than it climbs', down > up, down.toFixed(3) + ' vs ' + up.toFixed(3));
  check('the ratio is the loss aversion already in the model', Math.abs(down / up - 2.25) < 1e-9);
  check('a 0.01 trust move changes confidence', stepConfidence(0.5, 0.51) > 0.5 && stepConfidence(0.5, 0.49) < 0.5);
  void CONFIDENCE_RATE;
  // presence as a stock
  check('the wear rate is derived: 14 months of absence undo 24 of governing', (() => { let d = 0.5; for (let i = 0; i < 24; i++) d = stepDrive(d, 0.9); let m = 0; while (d > 0.5) { d = stepDrive(d, 0.05); m++; } return m === 14; })(), 'wear ' + DRIVE_WEAR.toFixed(4) + ' from gain ' + DRIVE_GAIN);
  check('output multiplier: 1.0 ordinary, 2.0 at the top, under 1 when absent', outputMultiplier(0.5) === 1 && outputMultiplier(1) === 2 && outputMultiplier(0.3) < 1);
  let gone = 0.5;
  for (let i = 0; i < 240; i++) gone = stepDrive(gone, 0.0);
  check('absence runs every month and the stock collapses toward nothing, never negative', gone > 0 && gone < 0.01, gone.toExponential(2));
  check('a small absence still subtracts', stepDrive(0.5, 0.34) < 0.5);
  let peak = 0.5; for (let i = 0; i < 24; i++) peak = stepDrive(peak, 0.9);
  let wk = peak; for (let i = 0; i < 24; i++) wk = stepDrive(wk, 0.0);
  check('a returning king finds the kingdom weaker than he left it', wk < peak, peak.toFixed(3) + ' -> ' + wk.toFixed(3));
  let back = 0; while (wk < peak - 0.005 && back < 600) { wk = stepDrive(wk, 0.9); back++; }
  check('and earning it back takes longer than losing it did', back > 24, back + ' months to recover 24 away');
  const st = stepRulerStanding({ trust: 0.5, satisfaction: 0.5, reputation: 50, drive: 0.5 }, 0.0);
  check('morale moves by exactly what drive moved (one cause, one path)', Math.abs((st.satisfaction - 0.5) - ((st.drive ?? 0.5) - 0.5)) < 1e-12);
}

// ------------------------------------------------------------------ result

console.log('');
for (const f of failures) console.log(f);
console.log('RESULT: ' + pass + ' passed, ' + fail + ' failed');
if (fail > 0) process.exitCode = 1;
