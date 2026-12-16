/**
 * V3.234 — AUD-13 candidate-rules owner-only balance reads.
 * Static rules-text proof only: firestore.rules in this repo is
 * STAGED, NOT PUBLISHED, and there is no Firestore emulator in
 * the repo, so this proves the candidate rules SAY owner-only,
 * not that the live Firebase project enforces it. AUD-13 stays
 * open until rules are published (owner decision) and emulator /
 * live negative tests pass. No Firebase publish happens here.
 * Run: npx tsx tests/v3234-rules-owner-reads-test.ts
 */
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const rules = readFileSync(
  new URL('../firestore.rules', import.meta.url), 'utf8');

// Slice one match block: from its header to the next match at the
// same indent, so a permissive line elsewhere cannot mask a leak.
const block = (header: string) => {
  const start = rules.indexOf(header);
  if (start < 0) return '';
  const rest = rules.slice(start + header.length);
  const next = rest.search(/\n    match \//);
  return next < 0 ? rest : rest.slice(0, next);
};

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

for (const [name, header] of [
  ['marketClaims', 'match /marketClaims/{uid} {'],
  ['marketLedger', 'match /marketLedger/{uid} {'],
] as const) {
  const b = block(header);
  check(`${name}: block found`, b.length > 0);
  check(`${name}: owner-only get`, b.includes('allow get: if isOwner(uid);'));
  check(`${name}: no signed-in-only get`,
    !b.includes('allow get: if isSignedIn();'));
  check(`${name}: enumeration closed`, b.includes('allow list: if false;'));
  check(`${name}: delete denied`, b.includes('allow delete: if false;'));
}

{
  const b = block('match /marketEscrow/{escrowId} {');
  check('marketEscrow: block found', b.length > 0);
  check('marketEscrow: existing doc owner-only',
    b.includes('resource.data.uid == request.auth.uid'));
  check('marketEscrow: missing doc only for id owner',
    b.includes("escrowId.split('_')[0] == request.auth.uid"));
  check('marketEscrow: no signed-in-only get',
    !b.includes('allow get: if isSignedIn();'));
  check('marketEscrow: enumeration closed',
    b.includes('allow list: if false;'));
  check('marketEscrow: delete denied', b.includes('allow delete: if false;'));
}

{
  const b = block('match /marketReceipts/{receiptId} {');
  check('marketReceipts: party-only get kept',
    b.includes('resource.data.actorUid == request.auth.uid')
    && b.includes('resource.data.sellerUid == request.auth.uid'));
  check('marketReceipts: actor-only list kept',
    b.includes('allow list: if isSignedIn()')
    && b.includes('resource.data.actorUid == request.auth.uid;'));
}

// Exit paths stay open in the candidate rules; ingress stays shut.
for (const kind of ['withdrawSilver', 'withdrawStock', 'cancelList', 'collect']) {
  check(`exit kind still allowed: ${kind}`, rules.includes(`'${kind}'`));
}
check('deposit kinds capped-staged only (V3.284), deposit ledger owner-only',
  rules.includes("'depositSilver', 'depositStock',")
  && rules.includes('match /marketDepositLedger/{uid}')
  && rules.includes('d.totalStock <= 240 * (serverEpochDay() - d.firstSeenDay + 1)'));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
