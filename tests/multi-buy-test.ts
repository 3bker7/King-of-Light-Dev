// Multi-buy (owner directive 2026-12-05 20:44): a toggleable multi-buy
// mode whose confirmation lives at the TOP of the screen. The confirm
// path is a SEQUENTIAL per-plot purchase through the exact single-buy
// economy machinery (planConstructionFunding + applyConstructionFunding,
// land never istisna'-financed): plots are validated and funded one by
// one in order; a plot that became invalid or unaffordable at its turn
// is skipped and REPORTED (which + why) — never a silent partial, never
// minted gold, conservation exact. The all-or-nothing BUY_CUBES_BULK
// (shadow personas) is a different path and stays untouched.
import {
  createFreshGameState,
  gameReducer,
} from '../repo/src/game/gameState';
import {
  BULK_BUY_MAX_CUBES,
  getCubePurchasePrice,
  isPurchasableNeutralCube,
  summarizeBulkSelection,
  validateBulkCubePurchase,
} from '../repo/src/game/production';
import type { GameState } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const worldGold = (s: GameState) =>
  s.gold + (s.treasurySilver ?? 0) / 100 +
  s.citizens.reduce((a, c) => a + (c.wealth || 0), 0) +
  (s.palaceOfPeople?.gold ?? 0) + (s.palaceOfPeople?.silver ?? 0) / 100 +
  (s.peoplesBank?.gold ?? 0) + (s.peoplesBank?.silver ?? 0) / 100;

function base(over: Partial<GameState> = {}): GameState {
  const s = createFreshGameState(42);
  return { ...s, ...over };
}

const ownedCount = (s: GameState) =>
  s.cubes.filter((c) => c.owner === 'player').length;

function chainedIds(s: GameState, n: number): number[] {
  const working = s.cubes.map((c) => ({ ...c }));
  const ids: number[] = [];
  while (ids.length < n) {
    const next = working.find(
      (c) =>
        c.owner === 'neutral' &&
        c.themeId !== 'sea' &&
        isPurchasableNeutralCube(working, c)
    );
    if (!next) break;
    ids.push(next.id);
    working[next.id] = { ...next, owner: 'player' as const };
  }
  return ids;
}

const toastText = (s: GameState) => s.toasts.map((t) => t.message).join(' | ');

// ── 0. Anchor smoke: genesis satisfaction is exactly 85 ────────────
{
  const s = base();
  check('anchor: genesis satisfaction exactly 85', s.satisfaction === 85, `sat=${s.satisfaction}`);
}

// ── 1. Selection summary: honest totals from the single-buy prices ──
{
  const s = base();
  // 106 (40) and 107 (45) are genesis-purchasable; 94 (45) chains via 106.
  const sum = summarizeBulkSelection(s.cubes, [106, 107, 94]);
  check('summary: all three buyable in sequence', sum.buyableIds.join(',') === '106,107,94', JSON.stringify(sum.buyableIds));
  check('summary: blocked list empty', sum.blockedIds.length === 0);
  const expected =
    getCubePurchasePrice(s.cubes, s.cubes[106]) +
    getCubePurchasePrice(s.cubes, s.cubes[107]) +
    getCubePurchasePrice(s.cubes, s.cubes[94]);
  check('summary: total == sum of single-buy prices', sum.totalPrice === expected, `${sum.totalPrice} vs ${expected}`);
  check(
    'summary: total == all-or-nothing validator total',
    sum.totalPrice === validateBulkCubePurchase(s.cubes, [106, 107, 94]).totalPrice
  );
  check('summary: pure — no cube mutated', s.cubes[106].owner === 'neutral' && s.cubes[94].owner === 'neutral');

  const lonely = summarizeBulkSelection(s.cubes, [94]);
  check('summary: unchained plot is blocked, priced 0', lonely.buyableIds.length === 0 && lonely.blockedIds.join(',') === '94' && lonely.totalPrice === 0);

  const dup = summarizeBulkSelection(s.cubes, [106, 106, 128]);
  check('summary: duplicates counted once', dup.selectedCount === 2 && dup.totalPrice === 80, JSON.stringify(dup));
}

// ── 2. Sequential confirm: everything bought, conservation exact ────
{
  const s = base();
  const before = worldGold(s);
  const ownedBefore = ownedCount(s);
  const next = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: [106, 107, 94] });
  check('buy-all: all three plots owned', [106, 107, 94].every((id) => next.cubes[id].owner === 'player'));
  check('buy-all: owned count +3', ownedCount(next) === ownedBefore + 3);
  check('buy-all: world gold conserved exactly', worldGold(next) === before, `${before} -> ${worldGold(next)}`);
  check(
    'buy-all: success toast reports count and total',
    next.toasts.some((t) => t.tone === 'success' && t.message.includes('3') && t.message.includes('96.25')),
    toastText(next)
  );
  check('buy-all: no warning toast', !next.toasts.some((t) => t.tone === 'warning'), toastText(next));
}

// ── 3. Gold runs out mid-batch: valid prefix bought, rest reported ──
{
  // Treasury holds exactly the price of 106 (40); palace purse emptied
  // so the construction valve has no room — later plots cannot fund.
  const s = base({ gold: 40, palaceOfPeople: { ...base().palaceOfPeople, gold: 0 } });
  const before = worldGold(s);
  const next = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: [106, 107, 128] });
  check('partial: first plot bought', next.cubes[106].owner === 'player');
  check('partial: unaffordable plots NOT bought', next.cubes[107].owner === 'neutral' && next.cubes[128].owner === 'neutral');
  check('partial: treasury spent exactly the one price', next.gold === 0, `gold=${next.gold}`);
  check('partial: world gold conserved exactly', worldGold(next) === before, `${before} -> ${worldGold(next)}`);
  const warn = next.toasts.find((t) => t.tone === 'warning');
  check('partial: a warning reports the skips', !!warn, toastText(next));
  check(
    'partial: warning names a skipped plot by coordinates',
    !!warn && (warn.message.includes('(8 ، 11)') || warn.message.includes('(10 ، 8)')),
    warn?.message ?? ''
  );
  check(
    'partial: warning states the funding reason',
    !!warn && warn.message.includes('ذهب'),
    warn?.message ?? ''
  );
}

// ── 4. A plot became invalid: skipped honestly, the rest still buy ──
{
  const s0 = base();
  const sea = {
    ...s0,
    cubes: s0.cubes.map((c) => (c.id === 107 ? { ...c, themeId: 'sea' as const } : c)),
  };
  const before = worldGold(sea);
  const next = gameReducer(sea, { type: 'BUY_CUBES_MULTI', cubeIds: [107, 106, 94] });
  check('invalid: sea plot not bought', next.cubes[107].owner === 'neutral');
  check('invalid: later valid plots still bought in order', next.cubes[106].owner === 'player' && next.cubes[94].owner === 'player');
  check('invalid: world gold conserved exactly', worldGold(next) === before, `${before} -> ${worldGold(next)}`);
  const warn = next.toasts.find((t) => t.tone === 'warning');
  check('invalid: warning names the sea plot (8 ، 11)', !!warn && warn.message.includes('(8 ، 11)'), warn?.message ?? toastText(next));
}

// ── 5. Dedupe: a repeated plot is bought and charged once ───────────
{
  const s = base();
  const next = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: [106, 106, 128] });
  check('dedupe: exactly two plots bought', [106, 128].every((id) => next.cubes[id].owner === 'player') && ownedCount(next) === ownedCount(s) + 2);
  check(
    'dedupe: charged once per plot (total 80 in the report)',
    next.toasts.some((t) => t.tone === 'success' && t.message.includes('80')),
    toastText(next)
  );
}

// ── 6. Empty / malformed / over-cap: nothing bought, nothing minted ─
{
  const s = base();
  const same = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: [] });
  check('empty: state returned unchanged', same === s);

  const bad = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: [99999] });
  check('malformed: nothing bought', ownedCount(bad) === ownedCount(s));
  check('malformed: gold untouched', bad.gold === s.gold && worldGold(bad) === worldGold(s));
  check('malformed: a warning explains', bad.toasts.some((t) => t.tone === 'warning'), toastText(bad));

  const ids21 = chainedIds(s, BULK_BUY_MAX_CUBES + 1);
  check('cap setup: 21 chained plots exist', ids21.length === BULK_BUY_MAX_CUBES + 1, `n=${ids21.length}`);
  const capped = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: ids21 });
  check('cap: over-cap batch refused whole', ownedCount(capped) === ownedCount(s) && capped.gold === s.gold);
  check('cap: warning names the maximum', capped.toasts.some((t) => t.tone === 'warning' && t.message.includes(String(BULK_BUY_MAX_CUBES))), toastText(capped));
}

// ── 7. Single-buy path untouched by the new action ──────────────────
{
  const s = base();
  const one = gameReducer(s, { type: 'BUY_CUBE', cubeId: 106 });
  check('single-buy still works exactly as before', one.cubes[106].owner === 'player' && one.gold === s.gold - 40, `gold=${one.gold}`);
}

console.log(`\nmulti-buy-test: ${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' · '));
  process.exit(1);
}
