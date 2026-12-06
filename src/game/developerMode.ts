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
  user: DeveloperIdentity
): boolean {
  if (isDeveloperAccount(user)) return true;
  return level >= requiredLevel;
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
