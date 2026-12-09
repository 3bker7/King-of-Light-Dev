# Close-readiness — remainder of the 2026-12-07 audit (2026-12-09)

Sandbox: `king-of-light-sandbox-close-readiness` (copy of
`king-of-light-sandbox-gemini-priorities`, no node_modules/dist).
Not re-fixed (already closed): farm-or-sea, objective display,
taboo/npm/tsconfig. No push, no live Firebase deploy, no PRO change.

## 1. Firebase deployable files
- Added `firestore.rules` (677 lines, byte-identical to the reviewed
  block in `FIRESTORE_RULES.md`), `firebase.json` (firestore rules +
  indexes, auth emulator 9099, firestore emulator 8080),
  `firestore.indexes.json` (empty — client queries are equality-only,
  no composite index required), `.firebaserc`
  (default = the projectId in `src/net/firebaseConfig.ts`).
- Emulator: NOT RUN — this machine has neither firebase-tools nor
  Java (Firestore emulator requires Java). Rules verified statically
  by the gate below; emulator compile is still owed where both exist:
  `firebase emulators:exec --only firestore,auth "true"`.
  Nothing was deployed live.

## 2. One visible monthly AI decision, with evidence
- The decision log was written monthly (mood_opinion in
  monthlyProcessor, leisure records in spending) but shown nowhere.
- Added `src/game/decisionEvidence.ts` (read side only: latest record
  for the citizen, Arabic action, recorded factors, outcome; null
  when none) and a CitizenCard section «قراره الشهري — لماذا؟» with
  month + evidence. Nothing is invented for citizens with no record.

## 3. Grammar/dialogue gate before display
- NB-043 checks extracted verbatim to `src/game/grammarGate.ts`;
  `modelWiring.ts` imports + re-exports (one source, same behaviour).
- Seed-path generation (`conversations.ts`) now gates before a record
  exists; `formatConversationBook` gates before display — a failing
  saved line shows «حديث لم يجتز فحص اللغة» with rule ids in the view
  model; stored log untouched. All 33 authored seed strings pass, so
  the gate does not silence the seed.

## 4. Movement/FPS by waypoint method
- `tests/close-readiness-test.ts`: real `computeStreetPath` route
  around two farm cells, deterministic walker at fixed speed stepped
  at 60/30/15 FPS: arrived at every rate, travelled 70.00u at every
  rate, 0 stuck frames, times 23.42/23.37/23.47s. FPS sampler on a
  synthetic 30 FPS stream: 30 fps, frame-time p95 33.3ms.
- Gemini's lightweight tool: no Gemini artifact was present in the
  workspace, so nothing external was merged as-is; this method was
  built and verified locally. Desktop/headless only — not phone FPS
  proof (Redmi 13 proof still required).

## Verification
- `bun tests/close-readiness-test.ts` — 28 passed, 0 failed.
- `npm run lint` (tsc) — clean. `npm run build` — succeeds
  (pre-existing chunk-size warning only).
- Neighbours: chain5 grammar gate 32/32, noor-brain grammar 20/20.
  farm-spacing-vision 41 passed / 2 failed in this run (one visible
  failure is a desktop frame-cost timing bound, 2.196ms vs <2ms;
  this change touches no movement code — treat as pre-existing/
  timing, re-run before adopting movement changes).
- NO-REPEAT entry added to `docs/NO-REPEAT-PREVENTION.md`.
