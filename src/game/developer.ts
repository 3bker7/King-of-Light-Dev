/**
 * The developer's own account identity (owner, 2026-12-05, decision 109).
 * Single source of truth for the developer gate: the server-status dot in
 * Settings (Modals.tsx) and developer-news publishing (net/devNews.ts) both
 * read this one constant, so the two can never drift apart.
 *
 * The gate compares against the signed-in Google account email exposed by
 * the online layer (OnlineWorldUser.email). Guests (null email) never pass.
 */
export const DEVELOPER_ACCOUNT_EMAIL = 'a7med3bker@gmail.com';

export function isDeveloperAccount(
  email: string | null | undefined
): boolean {
  return (
    typeof email === 'string' &&
    email.trim().toLowerCase() === DEVELOPER_ACCOUNT_EMAIL
  );
}
