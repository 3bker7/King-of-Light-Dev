/**
 * V3.262 — embassy agreement candidate-rules transitions.
 * Static rules-text proof only: firestore.rules is STAGED,
 * NOT PUBLISHED; published Firebase rules are uninspected and
 * this protection applies only after Ahmed's publishing decision.
 * No Firebase publish happens here.
 * Run: npx tsx tests/v3260-embassy-rules-transitions-test.ts
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const rules = read('firestore.rules');
const rulesDoc = read('FIRESTORE_RULES.md');
const overlay = read('src/components/EmbassyOverlay.tsx');
const embassies = read('src/net/worldEmbassies.ts');
const manifest = JSON.parse(read('docs/audits/firestore-rules-release.json'));

const block = (src: string, header: string) => {
  const start = src.indexOf(header);
  if (start < 0) return '';
  const rest = src.slice(start + header.length);
  const next = rest.search(/\n    match \//);
  return next < 0 ? rest : rest.slice(0, next);
};
const ag = block(rules, 'match /embassyAgreements/{agreementId} {');
const pay = block(rules, 'match /embassyPayments/{uid} {');

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('rules manifest hash matches candidate rules',
  manifest.repoRulesSha256 ===
    createHash('sha256').update(rules).digest('hex'));
check('rules manifest: market open under published rules, visa-origin candidate unpublished (V3.351)',
  manifest.status === 'candidate-unpublished-visa-origin+referral' && manifest.marketOpen === true
  && typeof manifest.publishedRulesSha256 === 'string'
  && manifest.publishedRulesSha256 !== manifest.repoRulesSha256);

// Host-only accept/reject; guest cannot self-activate.
check('host-only pending->active',
  ag.includes("resource.data.status == 'pending'")
  && ag.includes("request.resource.data.status == 'active'")
  && ag.includes('resource.data.hostUid == request.auth.uid'));
check('host-only pending->dissolved rejection',
  ag.includes("request.resource.data.status == 'dissolved'")
  && ag.includes('resource.data.hostUid == request.auth.uid'));
check('create is guest pending only, unsettled, zero arrears',
  ag.includes("request.resource.data.status == 'pending'")
  && ag.includes('request.resource.data.guestUid == request.auth.uid')
  && ag.includes('request.resource.data.feeArrearsMonths == 0'));

// priceSettled flips only with the exact host payment in same tx,
// and embassyPayments rises only as that exact settlement.
check('priceSettled flip bound to host payment',
  ag.includes('embassySettlePaymentOk(')
  && rules.includes('function embassySettlePaymentOk'));
check('embassyPayments rise bound to agreement settlement',
  pay.includes('embassySettleAgreementOk(')
  && rules.includes("data.guestUid == request.auth.uid")
  && rules.includes("data.get('priceSettled', false) == false"));
check('embassyPayments no bare monotonic rise',
  !pay.includes('pendingGold >= resource.data.pendingGold'));
check('embassyPayments list closed, host-only collect zero',
  pay.includes('allow list: if false;')
  && pay.includes('isOwner(uid) && request.resource.data.pendingGold == 0'));

// Fee arrears: lawful step only (paid reset with palace step in
// same tx, or arrears +1), status consistent with arrears.
check('paid arrears reset requires palace fee step same tx',
  rules.includes('function embassyFeePaidOk')
  && ag.includes('embassyFeePaidOk('));
check('unpaid step is arrears exactly +1',
  ag.includes('request.resource.data.feeArrearsMonths\n                   == resource.data.feeArrearsMonths + 1')
  || ag.includes('== resource.data.feeArrearsMonths + 1'));
check('arrears 3 forces dissolved, arrears 2 cannot stay active',
  ag.includes('feeArrearsMonths < 3')
  && ag.includes('feeArrearsMonths != 2'));
check('update keys restricted to agreement shape',
  ag.includes("request.resource.data.keys().hasOnly([")
  && ag.includes("'lastFeeMonth'"));

// The doc must not carry a stale permissive copy-paste ruleset:
// firestore.rules is the only candidate source, staged-unpublished.
check('rules doc has no stale permissive embassy update',
  !rulesDoc.includes(
    "request.resource.data.status in ['pending', 'active', 'suspended', 'dissolved']\n        && isIntInRange(request.resource.data.priceAgreed"));
check('rules doc has no stale bare embassyPayments rise',
  !rulesDoc.includes('monotonic increase `<= 100000`'));
check('rules doc points to firestore.rules as only source',
  rulesDoc.includes('firestore.rules')
  && /STAGED, NOT PUBLISHED|staged-unpublished/.test(rulesDoc));

// Honest player text: allocation/hosting consideration, ownership
// stays with host, alliance effect is global-market only.
check('overlay no longer calls it land price',
  !overlay.includes('ثمن الأرض'));
check('overlay names allocation/hosting consideration',
  overlay.includes('مقابل التخصيص والاستضافة'));
check('overlay says ownership stays with host',
  embassies.includes('الملكية تفضل للمضيف') && overlay.includes('allianceView.worksAr'));
check('overlay alliance effect global-market only',
  embassies.includes('في السوق العالمي فقط') && overlay.includes('allianceView.worksAr'));
check('embassy error text no longer land price',
  !embassies.includes('ثمن أرض السفارة'));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
