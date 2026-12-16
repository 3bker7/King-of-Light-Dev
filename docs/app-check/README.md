# App Check (AUD-16) — prepared client, enforcement is an owner console step

State today, honestly: the client half exists in `src/net/firebase.ts`.
When `VITE_FIREBASE_APPCHECK_SITE_KEY` is set at build time, the
honest client initializes App Check with reCAPTCHA v3 **before**
Auth/Firestore use, auto-refreshes tokens, and a configured-but-broken
key fails closed (online world unavailable) instead of silently
running unattested. With no key, no attestation is sent and Firestore
rules are the only barrier. App Check is a cost/abuse barrier, never
a substitute for server authority (AUD-01/02/03 stay open regardless).

## Safe activation order — do not reorder

1. Firebase console -> App Check -> register the web app with
   reCAPTCHA v3; copy the **site key** (public identifier, not a
   secret, but still never commit it to this repo).
2. Set `VITE_FIREBASE_APPCHECK_SITE_KEY` in the Cloudflare Pages
   build environment for the dev project first; redeploy dev.
3. Play dev signed in: entry, cloud save, market read. In the
   Firebase console App Check metrics, confirm verified requests
   arriving and no spike of unverified ones from the real client.
4. Only then flip **Enforce** for Firestore (and Auth) in the
   console. Enforcing before the keyed build is live locks out
   every existing client — that is the one irreversible-feeling
   mistake here; unenforcing is possible but players hit errors
   meanwhile.
5. Proof for AUD-16 closure: a direct Firestore REST request with a
   normal signed-in account and **no** App Check token must be
   rejected (403), recorded with date and response. Until that
   proof exists, AUD-16 is prepared, not closed.
6. Repeat for the public project only on the owner's publish word,
   with the same metrics check. Candidate `firestore.rules`
   (visa-origin + referral) publication is a separate owner
   decision and must not ride along with App Check enforcement.
