# CI publishing (AUD-05) — prepared, one owner step left

`ci.yml` in this folder is the exact workflow to publish as
`.github/workflows/ci.yml`. It runs on push to `main` and on PRs:
frozen `npm ci`, curated `npm test`, gated `npm run build`, and
`npm run check:release` dry check. Read-only token, no secrets.

Why it is not live yet (verified 2026-12-16): the push token used
by the team has Contents write but GitHub returned 403 when the
tree contained `.github/workflows/ci.yml`, while a normal test
push succeeded. Publishing a workflow needs the **Workflows**
permission on the fine-grained PAT, or creating the file in the
GitHub web UI (Actions tab -> New workflow -> paste `ci.yml`).

After publishing: watch the first run to green, then update the
README CI paragraph in the same push (tests/v3239 forces this).
Until a green run is seen, the local gate stays authoritative and
nobody may claim CI.
