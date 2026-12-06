// Noor Al-Shaab — Developer Mode verification harness
// Run: bun tests/developer-mode-test.ts
//
// Owner ruling 2026-12-05 22:01 (decision 109): developer mode is OPEN
// for the developer's own signed-in Google account, so he can test
// every gate without restriction. Discipline (hard):
//   - IDENTITY gate, not a code fork: the same build serves players
//     and developer; the gate is the signed-in account email ONLY.
//   - No UI path, no local flag a player can flip: no localStorage /
//     sessionStorage switch, no URL parameter, no debug menu.
//   - Shared-world (Firestore) writes verify the account server-side
//     (rules); purely local gates are per-account availability only.
//   - Economy math is untouched for everyone, developer included:
//     he opens LOCKS, he never rewrites prices. The fresh-kingdom
//     satisfaction anchor stays exactly 85.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../repo/src/game/gameState';
import {
  DEVELOPER_ACCOUNT_EMAIL,
  isDeveloperAccount,
  isDeveloperMode,
  isLevelGateOpen,
} from '../repo/src/game/developerMode';
import { isProTier, planIntervalTicks, sanitizeTimeSpeed, TIME_SPEED_NAME_AR, TIME_SPEED_OPTIONS } from '../repo/src/game/timeSpeed';
import {
  applyVolumeDeltas,
  createInitialWorldBourse,
} from '../repo/src/net/worldBourse';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const DEV = { uid: 'dev-uid', email: 'a7med3bker@gmail.com', displayName: null };
const DEV_NOISY = {
  uid: 'dev-uid',
  email: '  A7MED3BKER@Gmail.com  ',
  displayName: null,
};
const OTHER = { uid: 'other-uid', email: 'player@gmail.com', displayName: null };

// 1. Identity gate: exact account, case/whitespace-insensitive.
{
  check(
    'gate: developer email constant is the owner account',
    DEVELOPER_ACCOUNT_EMAIL === 'a7med3bker@gmail.com'
  );
  check('gate: developer account recognised', isDeveloperAccount(DEV));
  check(
    'gate: case + whitespace variant recognised',
    isDeveloperAccount(DEV_NOISY)
  );
  check('gate: other signed-in account rejected', !isDeveloperAccount(OTHER));
  check('gate: guest (null) rejected', !isDeveloperAccount(null));
  check('gate: guest (undefined) rejected', !isDeveloperAccount(undefined));
  check('gate: no-email user rejected', !isDeveloperAccount({ uid: 'x' }));
  check('gate: empty email rejected', !isDeveloperAccount({ email: '' }));
  check(
    'gate: lookalike email rejected',
    !isDeveloperAccount({ email: 'a7med3bker@gmail.com.evil.com' })
  );
  check('gate: isDeveloperMode agrees with isDeveloperAccount (dev)', isDeveloperMode(DEV));
  check('gate: isDeveloperMode agrees (other)', !isDeveloperMode(OTHER));
  check('gate: isDeveloperMode agrees (guest)', !isDeveloperMode(null));
}

// 2. PRO tier: the override lives inside isProTier() — the same
// accessor the speed control already consults, and nothing else.
{
  check('pro: no-arg isProTier stays false (PRO field seam)', isProTier() === false);
  check('pro: non-developer is not PRO', isProTier(OTHER) === false);
  check('pro: guest is not PRO', isProTier(null) === false);
  check('pro: developer IS PRO', isProTier(DEV) === true);
  check('pro: noisy-case developer IS PRO', isProTier(DEV_NOISY) === true);
  // 10x widening: the top rung is a real, declared speed now — but
  // the FREE list never offers it; only the PRO rungs do.
  check('pro: sanitize accepts 10x', sanitizeTimeSpeed(10) === 10);
  check('pro: 10x dispatches 10 ordinary ticks', planIntervalTicks(10) === 10);
  check('pro: absurd speeds still clamp to 1x', sanitizeTimeSpeed(100) === 1);
  check(
    'pro: free list still exactly pause/1x/2x/4x',
    JSON.stringify(TIME_SPEED_OPTIONS) === JSON.stringify([0, 1, 2, 4])
  );
  check('pro: 10x has an Arabic name', TIME_SPEED_NAME_AR[10] === 'سرعة عشرة أضعاف');
}

// 3. Level gates read as satisfied for the developer only.
// Bank L2 / diamond-shop L2 / world-market L3 / building unlock
// levels all funnel through this one predicate; the game level in
// state is never rewritten (level 1 stays 1 — only the GATE reads open).
{
  check('level: L2 gate closed at level 1 for a player', !isLevelGateOpen(2, 1, OTHER));
  check('level: L2 gate closed at level 1 for a guest', !isLevelGateOpen(2, 1, null));
  check('level: L2 gate OPEN at level 1 for the developer', isLevelGateOpen(2, 1, DEV));
  check('level: L3 gate closed at level 1 for a player', !isLevelGateOpen(3, 1, OTHER));
  check('level: L3 gate OPEN at level 1 for the developer', isLevelGateOpen(3, 1, DEV));
  check('level: L3 gate closed at level 2 for a player', !isLevelGateOpen(3, 2, OTHER));
  check('level: L3 gate OPEN at level 2 for the developer', isLevelGateOpen(3, 2, DEV));
  check('level: L2 gate open at level 2 for a player (unchanged)', isLevelGateOpen(2, 2, OTHER));
  check('level: L1 gate open for everyone (unchanged)', isLevelGateOpen(1, 1, OTHER));
  // Building unlock levels: a level-2 theme at kingdom level 1.
  check('level: unlockLevel 2 theme locked at level 1 for a player', !isLevelGateOpen(2, 1, OTHER));
  check('level: unlockLevel 2 theme open at level 1 for the developer', isLevelGateOpen(2, 1, DEV));
  check('level: unlockLevel 3 theme open at level 1 for the developer', isLevelGateOpen(3, 1, DEV));
}

// 4. OPEN BOURSE (owner ruling 2026-12-06 15:06): the shared bourse
// daily volume cap is ABOLISHED for everyone — there is no cap left
// for developer mode to lift, so isDailyCapLifted and the identity
// parameter are gone. The six checks below replace the old section
// ("daily cap lifted for the developer / NOT lifted for a player /
// NOT lifted for a guest", "developer trade above 500 applies in
// full", "player trade above 500 still caps at 500", "default (no
// identity) still caps at 500"): the applier now takes no identity
// at all and applies every legitimate trade in full.
{
  const bourse = createInitialWorldBourse(1_700_000_000_000);
  const overOldCap = { bought: { wheat: 600 }, sold: {} };
  const applied = applyVolumeDeltas(bourse, {}, overOldCap);
  check(
    'cap: a 600-wheat trade applies in full (open bourse, no identity)',
    applied.appliedAny && applied.nextKingdomCounts.wheat === 600,
    `got ${applied.nextKingdomCounts.wheat}`
  );
  const more = applyVolumeDeltas(bourse, applied.nextKingdomCounts, overOldCap);
  check(
    'cap: same-day volume accumulates past the old cap across calls',
    more.appliedAny && more.nextKingdomCounts.wheat === 1200,
    `got ${more.nextKingdomCounts.wheat}`
  );
  const both = applyVolumeDeltas(bourse, {}, { bought: { wheat: 700 }, sold: { wheat: 800 } });
  check(
    'cap: buy and sell in one batch both apply in full',
    both.nextBought.wheat === 700 && both.nextSold.wheat === 800 && both.nextKingdomCounts.wheat === 1500,
    `got bought=${both.nextBought.wheat} sold=${both.nextSold.wheat} count=${both.nextKingdomCounts.wheat}`
  );
  const huge = applyVolumeDeltas(bourse, {}, { bought: { wheat: 2_000_000 }, sold: {} });
  check(
    'cap: a very large legitimate trade applies in full',
    huge.appliedAny && huge.nextKingdomCounts.wheat === 2_000_000,
    `got ${huge.nextKingdomCounts.wheat}`
  );
  check(
    'cap: no cap constant remains in worldTypes',
    !readFileSync(new URL('../repo/src/net/worldTypes.ts', import.meta.url), 'utf8').includes(
      'export const ONLINE_BOURSE_DAILY_KINGDOM_CAP'
    )
  );
  check(
    'cap: the volume applier takes no identity parameter',
    !readFileSync(new URL('../repo/src/net/worldBourse.ts', import.meta.url), 'utf8').includes(
      'isDeveloper'
    )
  );
}

// 5. No flippable flag: the gate reads ONLY the signed-in account.
// No storage key, no URL parameter, no debug menu can enable it.
{
  const devSrc = readFileSync(
    new URL('../repo/src/game/developerMode.ts', import.meta.url),
    'utf8'
  );
  const speedSrc = readFileSync(
    new URL('../repo/src/game/timeSpeed.ts', import.meta.url),
    'utf8'
  );
  for (const [label, src] of [
    ['developerMode.ts', devSrc],
    ['timeSpeed.ts', speedSrc],
  ] as const) {
    // UPDATED 2026-12-06 (owner two-mode toggle, 14:51): developerMode.ts
    // may touch localStorage ONLY for the mode-preference key
    // (noor:developer-mode) — a preference that is read strictly AFTER
    // the identity check, so it can never ENABLE developer mode for a
    // non-developer account. Identity still comes from the signed-in
    // account email alone. timeSpeed.ts keeps the original ban in full.
    if (label === 'timeSpeed.ts') {
      check(`${label}: no localStorage switch`, !src.includes('localStorage'));
    } else {
      check(
        `${label}: localStorage holds only the mode-preference key`,
        src.includes("DEVELOPER_MODE_STORAGE_KEY = 'noor:developer-mode'") &&
          (src.match(/localStorage\.setItem\(/g) ?? []).length === 1 &&
          (src.match(/localStorage\.getItem\(/g) ?? []).length === 1
      );
    }
    check(`${label}: no sessionStorage switch`, !src.includes('sessionStorage'));
    check(`${label}: no URL parameter switch`, !src.includes('URLSearchParams'));
    check(`${label}: no location switch`, !src.includes('window.location'));
    check(`${label}: no debug-menu hook`, !/debug/i.test(src));
  }
  check(
    'gate: developer email literal lives in exactly one source module',
    devSrc.includes(DEVELOPER_ACCOUNT_EMAIL) &&
      !speedSrc.includes(DEVELOPER_ACCOUNT_EMAIL)
  );
  const modalsSrc = readFileSync(
    new URL('../repo/src/components/Modals.tsx', import.meta.url),
    'utf8'
  );
  check(
    'gate: Settings dot reuses the single shared gate (no second literal)',
    modalsSrc.includes("from '../game/developerMode'") &&
      modalsSrc.includes('isDeveloperAccount') &&
      !/a7med3bker@gmail\.com/.test(modalsSrc)
  );
  check(
    'gate: TopBar renders the developer badge only behind isDeveloperAccount',
    readFileSync(new URL('../repo/src/components/TopBar.tsx', import.meta.url), 'utf8').includes(
      'isDeveloperAccount'
    )
  );
}

// 6. Server side: the Firestore rules amendment for the OPEN BOURSE
// is recorded in the rules doc (deploy step at adoption — the live
// rules still carry the old bounds until the owner re-publishes;
// the client change alone is not the enforcement). This replaces
// the old check ("doc records the developer exemption for
// worldBourseVolumes"), whose premise the 2026-12-06 ruling
// abolished: there is no developer exemption because there is no
// cap. The anti-forgery checks (price bands, monotonicity, shape)
// must still be present in the doc.
{
  const rulesDoc = readFileSync(
    new URL('../repo/FIRESTORE_RULES.md', import.meta.url),
    'utf8'
  );
  check(
    'rules: doc records the OPEN BOURSE amendment for worldBourseVolumes',
    rulesDoc.includes('OPEN BOURSE') &&
      rulesDoc.includes('worldBourseVolumes') &&
      rulesDoc.includes('1000000000')
  );
  check(
    'rules: no volume bound of the old cap remains in the rules block',
    !rulesDoc.includes('(nextV - prevV) <= 500') &&
      !rulesDoc.includes('counts.fish, 0, 500)') &&
      !rulesDoc.includes('counts.fish, 0, 100000)')
  );
  check(
    'rules: anti-forgery price bands still recorded in the doc',
    rulesDoc.includes('isValidPriceForResource') &&
      rulesDoc.includes('allBoursePricesValid')
  );
}

// 7. Economy untouched: the fresh-kingdom anchor is still exactly 85
// for a player AND for the developer — developer mode opens locks,
// it never rewrites a price, a band, or a satisfaction number.
{
  const fresh = createFreshGameState(12345);
  check('anchor: fresh satisfaction is exactly 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
  check('anchor: fresh kingdom is level 1 (state never rewritten)', fresh.level === 1);
}

console.log(`\n==== DEVELOPER-MODE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
