// Developer Mode — owner ruling 2026-12-05 22:01 (decision 109):
// «كل حاجه مفتوحه للمطور عشان اتحرك براحتي بدون قيود».
//
// The developer's own signed-in Google account tests the game with
// every unlock gate open. This module is the ONLY place that identity
// is decided, and the ONLY input it ever reads is the signed-in
// account's email as Firebase Auth reports it (OnlineWorldUser.email).
//
// Discipline (hard, from the same ruling):
//   - IDENTITY gate, not a code fork: the same build serves players
//     and developer. There is no switch here — no stored key, no URL
//     parameter, no menu — nothing a player can flip. A guest (no
//     signed-in account) is never the developer, by construction.
//   - Availability only: these predicates open LOCKS (level gates,
//     PRO tier, daily caps). They never touch economy math — prices,
//     bands, wages, satisfaction and the ledgers are identical for
//     everyone, developer included.
//   - Shared world: anything written to Firestore verifies the
//     account on the server side (FIRESTORE_RULES.md, DEVELOPER MODE
//     amendment). The client predicates below are never trusted there.
//   - The email comparison is trimmed and case-insensitive because
//     Auth may return the address with either casing; the stored
//     constant is the one canonical address, lowercase.
//
// Pure module: no Date.now, no Math.random, no storage — the same
// discipline as clock.ts / timeSpeed.ts, so harnesses can pin every
// rule here.

import type { OnlineWorldUser } from '../net/worldTypes';
import { isDeveloperAccount as isDeveloperEmail } from './developer';

// The ONE canonical literal lives in src/game/developer.ts (shared
// with developer-news publishing); this module re-exports it so the
// address is written in exactly one source module and the two gates
// can never drift apart.
export { DEVELOPER_ACCOUNT_EMAIL } from './developer';

/**
 * The only shape the gate reads: an object carrying the signed-in
 * account's email, or null/undefined for a guest. The first member
 * is the real signed-in account type; the second covers any other
 * email-carrying object (the gate reads ONLY .email and ignores
 * every other field). Interfaces carry no implicit index signature,
 * so the real account type must be named explicitly.
 */
export type DeveloperIdentity =
  | OnlineWorldUser
  | {
      readonly email?: string | null;
      readonly [key: string]: unknown;
    }
  | null
  | undefined;

/**
 * True exactly when the signed-in account IS the developer's own.
 * Guests, accounts without an email, and lookalike addresses
 * (a7med3bker@gmail.com.evil.com) are all false — the comparison is
 * an exact match after trim + lowercase, never a substring test.
 */
export function isDeveloperAccount(user: DeveloperIdentity): boolean {
  if (!user || typeof user.email !== 'string') return false;
  return isDeveloperEmail(user.email);
}

/** Alias: the developer-mode switch for the current session. */
export function isDeveloperMode(user: DeveloperIdentity): boolean {
  return isDeveloperAccount(user);
}

// ── Two-mode toggle (owner addition 2026-12-06 14:51) ──────────────
// The developer ACCOUNT is an identity; the MODE is his persisted
// preference on that account only. «وضع المطوّر» = gates open.
// «لاعب عادي» = every client path treats him exactly as a normal
// player (caps incl. 500/day, gates, PRO locks, prices) and zero
// developer affordances are visible. The toggle is visible ONLY on
// the developer account — the helpers below refuse to resolve a mode
// for anyone else, and the persisted key is read only after the
// identity check passes, so a player flipping the key by hand gains
// nothing: identity is checked first, always.
//
// Storage discipline: this module stays pure for explicit-mode
// callers (every predicate takes an optional mode). The two storage
// helpers are the ONLY impure functions here, guarded exactly like
// devNews.ts (try/catch, undefined-storage safe), and they are used
// by the App layer only.

export type DeveloperModePreference = 'developer' | 'player';

export const DEVELOPER_MODE_STORAGE_KEY = 'noor:developer-mode';

export const DEVELOPER_MODE_LABELS_AR: Record<DeveloperModePreference, string> = {
  developer: 'وضع المطوّر',
  player: 'لاعب عادي',
};

/** Sanitizes any raw value into a mode; unknown → 'developer' (the pre-toggle behaviour). */
export function sanitizeDeveloperMode(raw: unknown): DeveloperModePreference {
  return raw === 'player' ? 'player' : 'developer';
}

export function readDeveloperModePreference(): DeveloperModePreference {
  try {
    if (typeof localStorage === 'undefined') return 'developer';
    return sanitizeDeveloperMode(localStorage.getItem(DEVELOPER_MODE_STORAGE_KEY));
  } catch {
    return 'developer';
  }
}

export function writeDeveloperModePreference(mode: DeveloperModePreference): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(DEVELOPER_MODE_STORAGE_KEY, mode);
  } catch {
    // Storage unavailable: the session simply stays in developer mode.
  }
}

/**
 * Mode-aware developer activity: TRUE only for the developer account
 * AND mode == 'developer'. With no explicit mode, the persisted
 * preference is read. This is the predicate every gate must consult;
 * `isDeveloperAccount` remains the raw identity check (used by the
 * administration-only market block, which applies in BOTH modes).
 */
export function isDeveloperActive(
  user: DeveloperIdentity,
  mode?: DeveloperModePreference
): boolean {
  if (!isDeveloperAccount(user)) return false;
  const resolved = mode ?? readDeveloperModePreference();
  return resolved === 'developer';
}

/** Back-compat mode-aware alias used by gate call sites. */
export function isDeveloperModeWithMode(
  user: DeveloperIdentity,
  mode?: DeveloperModePreference
): boolean {
  return isDeveloperActive(user, mode);
}

// ── Administration-only market block (owner ruling 2026-12-06 14:54) ──
// On the DEVELOPER ACCOUNT, trading on the world bourse and the player
// market is BLOCKED by design in BOTH modes: the admin account must
// never move the shared bourse/market. This predicate reads IDENTITY
// ONLY — never the mode — so «لاعب عادي» does not reopen the market.

export const DEV_MARKET_BLOCK_REASON_AR = 'حساب المطوّر — الإدارة فقط';

export function isDeveloperMarketBlocked(user: DeveloperIdentity): boolean {
  return isDeveloperAccount(user);
}

/**
 * One predicate for every level gate in the game (bank L2, diamond
 * shop L2, world market L3, building unlock levels, the L2 bourse
 * surfaces): the gate reads as satisfied when the kingdom's level
 * reaches it — or when the signed-in account is the developer, at
 * ANY level. The kingdom level in state is never rewritten; only the
 * gate's answer changes, and only for the developer.
 */
export function isLevelGateOpen(
  requiredLevel: number,
  level: number,
  user: DeveloperIdentity,
  mode?: DeveloperModePreference
): boolean {
  if (isDeveloperActive(user, mode)) return true;
  return level >= requiredLevel;
}

export interface LevelGateState {
  open: boolean;
  /** True when the gate is open ONLY because developer mode is
   *  active (the kingdom level alone would keep it locked). */
  openedByDeveloper: boolean;
  /** The exact condition, in Arabic, for a locked card — or the
   *  developer-open note. Never empty: a locked card must always
   *  say what opens it (playtest fix, 2026-12-09). */
  reasonAr: string;
}

/**
 * One resolver for every visible level-locked card, for callers that
 * already hold the resolved developer boolean (components receive
 * `isDeveloper` from the App layer). Locked ⇒ the condition is
 * named; developer-active ⇒ actually open, and labelled as such.
 * This is a LEVEL gate only — it never touches PRO tier, which
 * stays exactly as timeSpeed.isProTier decides it.
 */
export function resolveLevelGate(
  requiredLevel: number,
  level: number,
  developerActive: boolean
): LevelGateState {
  if (level >= requiredLevel) {
    return { open: true, openedByDeveloper: false, reasonAr: '' };
  }
  if (developerActive) {
    return {
      open: true,
      openedByDeveloper: true,
      reasonAr: `مفتوح بوضع المطوّر — للاعب العادي يُفتح عند المستوى ${requiredLevel}.`,
    };
  }
  return {
    open: false,
    openedByDeveloper: false,
    reasonAr: `مقفل — يُفتح عند الوصول إلى المستوى ${requiredLevel} (مستواك الآن ${level}).`,
  };
}

/**
 * Daily caps: the shared bourse daily volume cap was ABOLISHED for
 * everyone by the OPEN BOURSE ruling (owner, 2026-12-06 15:06) —
 * there is no cap left to lift, so the old isDailyCapLifted
 * predicate is removed with it. Developer mode keeps its other
 * effects only (level gates, PRO tier, badge). Any FUTURE daily
 * cap (message / contract / Diamond-transfer) must introduce its
 * own predicate here rather than reviving a bourse cap.
 */
