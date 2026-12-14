# Security policy — Noor Al-Shaab

## Reporting a vulnerability

Please report security problems privately to the project owner
(Ahmed) instead of opening a public issue with exploit details.
Include: what you found, how to reproduce it, the game version
(`GAME_VERSION` in `src/game/updateGuard.ts`, shown on the loading
screen), and whether it affects the development or the public site.
Do not test exploits against other players' kingdoms or data.

## Ground rules that are part of the design

- **No pay-to-win, ever (AUD-24).** There is no payment, subscription
  or advertising system. Gold, resources, speed-ups and power are
  never sold; interest-bearing / riba-shaped and gambling structures
  are forbidden. Any future monetization is cosmetic/prestige only,
  after visual quality earns it, and must not touch economy fairness.
  A change that adds a paid advantage is a design violation, not a
  feature — flag it in review.
- **Client is not trusted.** Anything the client computes (balances,
  market trades, promo codes, saves) must be re-validated server-side
  (Firestore rules / transactions) before it counts. A check that
  only exists in the client is not a security check.
- **Secrets never enter the repo.** No tokens, service-account keys
  or private credentials in code, docs, issues or chat. Firebase web
  config in `.env.example` is public identifiers only; real
  protection is the Firestore rules, which must be verified against
  the *published* rules before any market opening (see
  `docs/audits/2026-12-14-collected-audit-reports-and-no-recurrence.md`,
  AUD-01…AUD-04).
- **Dependencies.** Installs are frozen (`npm ci`); `package.json`,
  `bun.lock` and `package-lock.json` must stay in sync
  (`npm run check:locks`, enforced in CI and in `npm run build`).
  Review dependency changes before pushing; do not add a dependency
  for something a few lines of code can do.

## License

There is deliberately **no LICENSE file yet**: choosing a license is
the owner's decision and has not been made. Until Ahmed decides and
a LICENSE is added, no rights to copy, modify or redistribute this
code are granted by its presence in this repository.
