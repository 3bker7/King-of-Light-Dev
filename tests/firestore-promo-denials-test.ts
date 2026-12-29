// Noor Al-Shaab — Firestore promo denial cases for a NORMAL account
// (2026-12-09). Run: bun tests/firestore-promo-denials-test.ts
//
// Live verification needs a published ruleset + a normal account in
// the Firebase Console (parent/browser stage; this sandbox must not
// publish rules or touch PRO). Until then these are automated static
// checks on the staged rules text in FIRESTORE_RULES.md plus the
// client redeem transaction, pinning the exact mechanism that must
// deny each of the five cases so a future edit cannot silently
// reopen one:
//   (a) mint grant   — arbitrary source:'promo' adminGrants create
//   (b) list codes   — codes enumeration by a normal account
//   (c) count skip   — claim+grant tx omitting redeemedCount +1
//   (d) backdated    — claimedAt in the past vs an expired code
//   (e) future-dated — claimedAt in the future vs a not-yet-started code
// A static pass is NOT a live pass: §15 of FIRESTORE_RULES.md keeps
// the live checklist, and real codes stay forbidden until it passes.
import { readFileSync } from 'node:fs';

let failures = 0;
function check(name: string, cond: boolean, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures += 1;
}

const doc = readFileSync(new URL('../FIRESTORE_RULES.md', import.meta.url), 'utf8');
// Rules text lives in the staged firestore.rules file now.
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');

/** Extract a brace-balanced block starting at the first `{` after marker. */
function blockAfter(marker: string): string {
  const at = rules.indexOf(marker);
  if (at < 0) return '';
  const open = marker.endsWith('{') ? at + marker.length - 1 : rules.indexOf('{', at + marker.length);
  let depth = 0;
  for (let i = open; i < rules.length; i += 1) {
    if (rules[i] === '{') depth += 1;
    if (rules[i] === '}') {
      depth -= 1;
      if (depth === 0) return rules.slice(at, i + 1);
    }
  }
  return '';
}

const grants = blockAfter('match /adminGrants/{grantId}');
const codes = blockAfter('match /codes/{code} {');
const claims = blockAfter('match /codes/{code}/claims/{uid}');
const redeemable = blockAfter('function promoCodeRedeemable(code)');
const countStepped = blockAfter('function promoCountStepped(code)');
const freshClaim = blockAfter('function freshPromoClaim(code, uid)');

check('rules blocks found', [grants, codes, claims, redeemable, countStepped, freshClaim].every((b) => b.length > 0));

// (a) Mint grant: a player-created promo grant must ride a fresh
// claim + mandatory count step, carry the code's exact reward, target
// self, and use the deterministic id. No other player create path.
check(
  '(a) mint grant: player create bound to fresh claim',
  grants.includes('freshPromoClaim(request.resource.data.promoCode, request.auth.uid)')
);
check(
  '(a) mint grant: reward equals stored code reward',
  grants.includes('request.resource.data.reward == promoCodeData(request.resource.data.promoCode).reward')
);
check(
  '(a) mint grant: deterministic id + self target',
  grants.includes("grantId == 'promo_' + request.resource.data.promoCode + '_' + request.auth.uid") &&
    grants.includes('request.resource.data.targetUid == request.auth.uid')
);
check(
  '(a) mint grant: only developer or bound promo path creates',
  grants.includes('isDeveloper()') &&
    grants.includes("request.resource.data.source == 'promo'") &&
    !/allow create: if isSignedIn\(\)\s*&&/.test(grants)
);

// (b) List codes: get for signed-in, list developer-only, and no
// blanket `allow read` (which is get+list) anywhere in the codes block.
check(
  '(b) list codes: list is developer-only',
  codes.includes('allow list: if isDeveloper();')
);
check(
  '(b) list codes: get stays signed-in (redeem a known code)',
  codes.includes('allow get: if isSignedIn();')
);
check(
  '(b) list codes: no blanket allow read on codes',
  !codes.includes('allow read')
);
check(
  '(b) list codes: create/delete not player-writable',
  codes.includes('allow create: if isDeveloper()') &&
    codes.includes('allow delete: if false;')
);

// (c) Count skip: claim create AND player grant create both require
// the after-state redeemedCount to be exactly +1, so omitting the
// codes update (getAfter == get) fails the equality.
check(
  '(c) count skip: step is exact +1 on after-state',
  countStepped.includes('getAfter(/databases/$(database)/documents/codes/$(code)).data.redeemedCount') &&
    countStepped.includes('== get(/databases/$(database)/documents/codes/$(code)).data.redeemedCount + 1')
);
check(
  '(c) count skip: claim create requires the step',
  claims.includes('promoCountStepped(code)')
);
check(
  '(c) count skip: player grant create requires the step',
  grants.includes('promoCountStepped(request.resource.data.promoCode)')
);
check(
  '(c) count skip: bare count griefing needs a fresh claim',
  codes.includes('freshPromoClaim(code, request.auth.uid)') &&
    codes.includes("diff(resource.data).affectedKeys().hasOnly(['redeemedCount'])")
);
check(
  '(c) count skip: fresh claim means absent before, present after',
  freshClaim.includes('!exists(/databases/$(database)/documents/codes/$(code)/claims/$(uid))') &&
    freshClaim.includes('existsAfter(/databases/$(database)/documents/codes/$(code)/claims/$(uid))')
);

// (d)+(e) Backdated / future-dated claimedAt: the window is judged
// at SERVER time; claimedAt authorizes nothing and must not appear
// in the redeemable predicate at all.
check(
  '(d) backdated: expiry judged at server time',
  redeemable.includes('request.time.toMillis()') &&
    redeemable.includes('nowMs < d.expiresAt')
);
check(
  '(e) future-dated: start judged at server time',
  redeemable.includes('nowMs >= d.startsAt')
);
check(
  '(d/e) claimedAt never authorizes the window',
  !redeemable.includes('claimedAt')
);
check(
  '(d/e) claim create re-checks redeemable + active + cap',
  claims.includes('promoCodeRedeemable(code)') &&
    redeemable.includes('d.active == true') &&
    redeemable.includes('d.redeemedCount < d.maxRedemptions')
);

// Client redeem transaction shape must match what the rules demand
// (claim + count step + deterministic grant in one transaction), or
// the honest path would be denied alongside the attacks.
const client = readFileSync(
  new URL('../src/net/adminConsole.ts', import.meta.url),
  'utf8'
);
const redeem = client.slice(client.indexOf('export async function redeemPromoCode'));
check(
  'client: redeem writes claim doc for code+uid',
  redeem.includes('tx.set(`codes/${code}/claims/${user.uid}`')
);
check(
  'client: redeem steps redeemedCount in same tx',
  redeem.includes('tx.update(`codes/${code}`, { redeemedCount: promo.redeemedCount + 1 })')
);
check(
  'client: redeem grant id is deterministic promo_{code}_{uid}',
  redeem.includes('const grantId = `promo_${code}_${user.uid}`;')
);

// The live gate stays explicit: static checks never claim live proof.
check(
  'live gate still documented (no real codes before live pass)',
  doc.includes('Do not issue real promo codes before that publish + live test.')
);

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
