// Noor Al-Shaab — Admin Console + Promo Codes + Two-Mode Toggle +
// Administration-Only Market Block verification harness (katib 9b).
// Run: bun tests/dev-console-test.ts
// Failing-first: on pristine 38814c2 every import below is absent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../repo/src/game/gameState';
import {
  isDeveloperActive,
  isDeveloperMarketBlocked,
  isLevelGateOpen,
  sanitizeDeveloperMode,
  DEV_MARKET_BLOCK_REASON_AR,
} from '../repo/src/game/developerMode';
import { isProTier } from '../repo/src/game/timeSpeed';
import {
  applyRecordedGrant,
  checkPromoEligibility,
  isSubscriptionProLive,
  isTemporaryGrantLive,
  normalizePromoCode,
  resolveSkinPriceDiamonds,
  sanitizePricingConfig,
  searchKingdomRows,
  type AdminGrant,
  type PromoCode,
} from '../repo/src/game/adminConsole';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const DEV = { uid: 'dev-uid', email: 'a7med3bker@gmail.com', displayName: null };
const OTHER = { uid: 'other-uid', email: 'player@gmail.com', displayName: null };
const NOW = 1_800_000_000_000;

// 1. Non-developer: NO console/toggle anywhere (client gate + source).
{
  check('gate: non-dev is never developer-active (dev mode)', !isDeveloperActive(OTHER, 'developer'));
  check('gate: non-dev is never developer-active (player mode)', !isDeveloperActive(OTHER, 'player'));
  check('gate: guest is never developer-active', !isDeveloperActive(null, 'developer'));
  check('gate: non-dev level gate stays shut at level 1', !isLevelGateOpen(2, 1, OTHER, 'developer'));
  check('gate: non-dev gets no PRO from the seam', isProTier(OTHER, 'developer') === false);
  const topBar = readFileSync(new URL('../repo/src/components/TopBar.tsx', import.meta.url), 'utf8');
  check('gate: toggle renders only behind the identity check', topBar.includes('isDevIdentity &&') && topBar.includes('DEVELOPER_MODE_LABELS_AR'));
  const app = readFileSync(new URL('../repo/src/App.tsx', import.meta.url), 'utf8');
  check('gate: console renders only when developer mode is active', app.includes('adminConsoleOpen && isDeveloperModeActive'));
  const net = readFileSync(new URL('../repo/src/net/adminConsole.ts', import.meta.url), 'utf8');
  check('gate: every admin net path re-checks the developer identity', (net.match(/requireDeveloper\(actor\)/g) ?? []).length >= 5);
  // Item 2 rebuild (owner 2026-12-07: dashboard must LISTEN to the DB):
  // listeners exist only inside the two subscribe functions, bounded
  // and cleaned up by their returned unsubscribe.
  check('gate: listeners only inside subscribe functions', net.includes('subscribeOwnAdminState') && net.includes('subscribeAdminDashboard') && net.includes('for (const u of unsubs) u()'));
  const rules = readFileSync(new URL('../repo/FIRESTORE_RULES.md', import.meta.url), 'utf8');
  check('rules: §15 admin payload staged', rules.includes('§15. ADMIN CONSOLE') && rules.includes('adminSubscriptions') && rules.includes('adminLog') && rules.includes('claims'));
}

// 2. Two-mode toggle: «لاعب عادي» = exactly a normal player (premise
// update 2026-12-06 15:06: the bourse is uncapped for everyone now, so
// NO volume-cap assertion exists anywhere in this suite — the toggle
// governs gates / PRO locks / prices / console visibility only).
{
  check('mode: sanitize keeps player, defaults developer', sanitizeDeveloperMode('player') === 'player' && sanitizeDeveloperMode('x') === 'developer');
  check('mode: dev account + developer mode = active', isDeveloperActive(DEV, 'developer'));
  check('mode: dev account + player mode = NOT active', !isDeveloperActive(DEV, 'player'));
  check('mode: player mode closes the level gate at level 1', !isLevelGateOpen(2, 1, DEV, 'player'));
  check('mode: player mode keeps the level gate open at level 2 (as any player)', isLevelGateOpen(2, 2, DEV, 'player'));
  check('mode: player mode removes PRO from the seam', isProTier(DEV, 'player') === false);
  check('mode: developer mode restores PRO from the seam', isProTier(DEV, 'developer') === true);
  check('mode: no daily-cap predicate exists (bourse abolished 15:06 — nothing left to lift)', !readFileSync(new URL('../repo/src/game/developerMode.ts', import.meta.url), 'utf8').includes('export function isDailyCapLifted'));
  check('mode: a real subscription PRO survives player mode (as any player)', isProTier({ email: OTHER.email, proActive: true }, 'player') === true);
}

// 3. Market block (14:54): the developer ACCOUNT cannot trade, BOTH modes.
{
  check('market: dev account blocked in developer mode', isDeveloperMarketBlocked(DEV));
  check('market: block is identity-only (mode-independent by construction)', isDeveloperMarketBlocked({ email: DEV.email }));
  check('market: normal account is NOT blocked', !isDeveloperMarketBlocked(OTHER));
  check('market: guest is NOT blocked', !isDeveloperMarketBlocked(null));
  check('market: honest reason text', DEV_MARKET_BLOCK_REASON_AR === 'حساب المطوّر — الإدارة فقط');
  const app = readFileSync(new URL('../repo/src/App.tsx', import.meta.url), 'utf8');
  check('market: bourse handler refuses the dev account', app.includes('devMarketBlocked') && app.includes('DEV_MARKET_BLOCK_REASON_AR'));
  check('market: list + buy handlers refuse the dev account', (app.match(/devMarketBlocked/g) ?? []).length >= 4);
}

// 4. Promo codes: exactly once per account; expired/exhausted refuse; temp PRO expires.
{
  const promo: PromoCode = {
    code: 'WELCOME', reward: { kind: 'gold', gold: 100 }, active: true,
    startsAt: NOW - 1000, expiresAt: NOW + 100000, maxRedemptions: 2,
    redeemedCount: 1, createdAt: NOW - 2000, createdByEmail: DEV.email,
  };
  check('promo: code normalization', normalizePromoCode(' welcome-1 ') === 'WELCOME-1');
  check('promo: eligible without a claim', checkPromoEligibility(promo, false, NOW).ok);
  check('promo: second claim refused (claim doc exists)', !checkPromoEligibility(promo, true, NOW).ok && checkPromoEligibility(promo, true, NOW).reason === 'already-claimed');
  check('promo: expired code refuses', checkPromoEligibility({ ...promo, expiresAt: NOW - 1 }, false, NOW).reason === 'expired');
  check('promo: not-yet-started code refuses', checkPromoEligibility({ ...promo, startsAt: NOW + 5000 }, false, NOW).reason === 'not-started');
  check('promo: exhausted code refuses', checkPromoEligibility({ ...promo, redeemedCount: 2 }, false, NOW).reason === 'exhausted');
  check('promo: deactivated code refuses', checkPromoEligibility({ ...promo, active: false }, false, NOW).reason === 'inactive');
  check('promo: missing code refuses', checkPromoEligibility(null, false, NOW).reason === 'not-found');
  check('promo: temporary grant lives before expiry, dies at it', isTemporaryGrantLive(NOW + 1000, NOW) && !isTemporaryGrantLive(NOW, NOW));
  check('promo: permanent grant (null expiry) never lapses', isTemporaryGrantLive(null, NOW));
  // Simulated claim-store (the doc-uniqueness contract the transaction enforces):
  const claims = new Set<string>();
  const claimOnce = (code: string, uid: string) => {
    const key = `${code}/claims/${uid}`;
    if (claims.has(key)) return false;
    claims.add(key);
    return true;
  };
  check('promo: simulated claim store admits the first claim', claimOnce('WELCOME', 'u1'));
  check('promo: simulated claim store refuses the same account twice', !claimOnce('WELCOME', 'u1'));
  check('promo: simulated claim store admits a different account', claimOnce('WELCOME', 'u2'));
}

// 5. Recorded grants: land as ledger events, never silent edits; replay-safe.
{
  const fresh = createFreshGameState(12345);
  const grant: AdminGrant = {
    id: 'grant-1', targetUid: 'other-uid', source: 'admin',
    reward: { kind: 'gold', gold: 250 }, labelAr: 'منحة',
    createdAt: NOW, createdByEmail: DEV.email, claimedAt: NOW,
  };
  const applied = gameReducer(fresh, { type: 'APPLY_RECORDED_GRANT', grant, now: NOW });
  check('grant: gold lands on the target kingdom', applied.gold === fresh.gold + 250, `got ${applied.gold} vs ${fresh.gold}`);
  const entry = applied.ledger[applied.ledger.length - 1];
  check('grant: lands as an explicit ledger event', entry && entry.kind === 'gift' && entry.amount === 250 && entry.labelAr.includes('منحة إدارية'));
  check('grant: claim recorded for replay guard', (applied.claimedGrantIds ?? []).includes('grant-1'));
  const replayed = gameReducer(applied, { type: 'APPLY_RECORDED_GRANT', grant, now: NOW });
  check('grant: the same grant id can never apply twice', replayed === applied || replayed.gold === applied.gold);
  const promoGrant: AdminGrant = { ...grant, id: 'grant-2', source: 'promo', promoCode: 'WELCOME', reward: { kind: 'resources', resources: { wheat: 40 } } };
  const applied2 = gameReducer(fresh, { type: 'APPLY_RECORDED_GRANT', grant: promoGrant, now: NOW });
  check('grant: promo resources land in the warehouse + ledger line exists', (applied2.warehouse.wheat ?? 0) === (fresh.warehouse.wheat ?? 0) + 40 && applied2.ledger.length === fresh.ledger.length + 1);
  // Pure-function slice check (skin + diamonds):
  const slice = applyRecordedGrant(
    { gold: 10, warehouse: {}, ledger: fresh.ledger, day: fresh.day, ownedPackages: ['base'], diamondCredit: 0 },
    { ...grant, id: 'g3', reward: { kind: 'skin', packageId: 'pharaonic' } },
    NOW
  );
  check('grant: skin reward records ownership', slice.slice.ownedPackages.includes('pharaonic'));
  const sliceD = applyRecordedGrant(
    { gold: 10, warehouse: {}, ledger: fresh.ledger, day: fresh.day, ownedPackages: ['base'], diamondCredit: 5 },
    { ...grant, id: 'g4', reward: { kind: 'diamonds', diamonds: 30 } },
    NOW
  );
  check('grant: diamond reward records credit (no invented wallet)', sliceD.slice.diamondCredit === 35 && sliceD.slice.gold === 10);
  // Temporary PRO + temp skin lapse:
  const proGrant: AdminGrant = { ...grant, id: 'g5', reward: { kind: 'pro', proDays: 7 } };
  const withPro = gameReducer(fresh, { type: 'APPLY_RECORDED_GRANT', grant: proGrant, now: NOW });
  check('grant: temporary PRO records its lapse instant', withPro.promoProExpiresAt === NOW + 7 * 86400000);
  const lapsed = gameReducer(withPro, { type: 'EXPIRE_TEMP_GRANTS', now: NOW + 8 * 86400000 });
  check('grant: temporary PRO lapses after its window', lapsed.promoProExpiresAt === null);
}

// 6. Pricing config: override wins, built-in fallback, nothing invented.
{
  const empty = sanitizePricingConfig(null);
  check('pricing: no built-in Diamond/PRO price is invented', Object.keys(empty.diamondPrices).length === 0);
  check('pricing: skin price falls back to the built-in package price', resolveSkinPriceDiamonds(empty, 'pharaonic') === 0);
  const cfg = sanitizePricingConfig({ skinPricesDiamonds: { pharaonic: 120 }, diamondPrices: { pack: 99 }, updatedAt: 5 });
  check('pricing: config override wins over the fallback', resolveSkinPriceDiamonds(cfg, 'pharaonic') === 120);
  check('pricing: malformed values are dropped', sanitizePricingConfig({ skinPricesDiamonds: { pharaonic: -3 } }).skinPricesDiamonds.pharaonic === undefined);
}

// 7. Subscriptions + search + anchor.
{
  check('sub: PRO live when active and unexpired', isSubscriptionProLive({ uid: 'u', proActive: true, proExpiresAt: NOW + 1000, suspended: false, roles: [], updatedAt: 0 }, NOW));
  check('sub: PRO dead at expiry', !isSubscriptionProLive({ uid: 'u', proActive: true, proExpiresAt: NOW, suspended: false, roles: [], updatedAt: 0 }, NOW));
  check('sub: suspension kills PRO liveness', !isSubscriptionProLive({ uid: 'u', proActive: true, proExpiresAt: null, suspended: true, roles: [], updatedAt: 0 }, NOW));
  const rows = searchKingdomRows([
    { uid: 'a', nameAr: 'مملكة النور', rulerName: 'احمد', level: null, population: 10, lastActiveAt: 1, subscription: null },
    { uid: 'b', nameAr: 'مملكة الرمال', rulerName: 'خالد', level: null, population: 5, lastActiveAt: 2, subscription: null },
  ], 'رمال');
  check('search: filters kingdoms by name', rows.length === 1 && rows[0].uid === 'b');
  const fresh = createFreshGameState(12345);
  check('anchor: fresh satisfaction is exactly 85', fresh.satisfaction === 85);
}

console.log(`\n==== DEV-CONSOLE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
