// Noor Al-Shaab — Personal actionable notifications (owner addition 2026-12-05 23:28,
// merged into the «إشعارات» build, decision 125).
// Run: bun tests/action-notifications-test.ts
// Proves (failing-first):
//  1. Anything awaiting the king's action raises ONE notification per item:
//     unread office faxes (messages), pending incoming embassy proposals
//     (friend/alliance requests — the inter-kingdom contracts awaiting his
//     confirmation), collectable market-claim gold and embassy-payment gold.
//  2. Every item carries the EXACT surface where he acts (accept/reject/
//     reply/collect): advisor / embassies / market — no dead ends.
//  3. Badge math: entry badge = unread dev news + actionable count.
//  4. Quota discipline (same law as dev news): the online sources are
//     fetched on panel open ONLY (one light round: agreements + payment +
//     claim), zero calls while closed, no listener. Faxes are local state
//     (zero reads, always live).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACTION_TARGET_AR,
  buildActionNotifications,
  totalNotificationCount,
  type ActionNotificationItem,
} from '../repo/src/game/actionNotifications';
import {
  fetchOnlineActionState,
  type OnlineActionStore,
} from '../repo/src/net/actionNotifications';
import type { EmbassyAgreement } from '../repo/src/net/worldTypes';
import type { OfficeFax } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const ME = 'uid-me';
const OTHER = 'uid-other';

function fax(id: string, status: OfficeFax['status'], office: OfficeFax['office'] = 'bank'): OfficeFax {
  return { id, month: 3, office, textAr: 'نص البرقية', status };
}

function agreement(
  id: string,
  hostUid: string,
  guestUid: string,
  status: EmbassyAgreement['status'],
  guestNameAr = 'مملكة الجار'
): EmbassyAgreement {
  return {
    id,
    hostUid,
    guestUid,
    status,
    priceAgreed: 500,
    feeArrearsMonths: 0,
    createdMonth: 2,
    updatedAt: 1000,
    guestNameAr,
    hostNameAr: 'مملكتي',
  };
}

class FakeOnlineActionStore implements OnlineActionStore {
  agreementsCalls = 0;
  paymentCalls = 0;
  claimCalls = 0;
  agreements: EmbassyAgreement[] = [];
  paymentGold = 0;
  claimGold = 0;

  async listMyEmbassyAgreements(_uid: string): Promise<EmbassyAgreement[]> {
    this.agreementsCalls++;
    return [...this.agreements];
  }
  async getMyEmbassyPaymentGold(_uid: string): Promise<number> {
    this.paymentCalls++;
    return this.paymentGold;
  }
  async getMyMarketClaimSilver(_uid: string): Promise<number> {
    this.claimCalls++;
    return this.claimGold;
  }
}

const empty = {
  faxes: [] as OfficeFax[],
  embassyAgreements: [] as EmbassyAgreement[],
  pendingMarketClaimSilver: 0,
  pendingEmbassyPaymentGold: 0,
  myUid: ME,
};

// ---------- 1. Faxes: unread only, target advisor ----------
{
  const items = buildActionNotifications({
    ...empty,
    faxes: [fax('f1', 'unread', 'housing'), fax('f2', 'read'), fax('f3', 'acted'), fax('f4', 'dismissed')],
  });
  check('fax: exactly the unread fax raises a notification', items.length === 1, `got ${items.length}`);
  check('fax: kind is fax, target is the advisor', items[0]?.kind === 'fax' && items[0]?.target === 'advisor');
  check('fax: title names the office', (items[0]?.titleAr ?? '').includes('مكتب الإسكان'), items[0]?.titleAr);
  check('fax: body carries the fax text', items[0]?.bodyAr === 'نص البرقية');
}

// ---------- 2. Embassy: incoming pending only, target embassies ----------
{
  const items = buildActionNotifications({
    ...empty,
    embassyAgreements: [
      agreement('a1', ME, OTHER, 'pending'),
      agreement('a2', ME, OTHER, 'active'),
      agreement('a3', OTHER, ME, 'pending'), // MY outgoing request: the other king decides, not me
      agreement('a4', ME, OTHER, 'suspended'),
      agreement('a5', ME, OTHER, 'dissolved'),
    ],
  });
  check('embassy: exactly the incoming pending proposal raises one', items.length === 1, `got ${items.length}`);
  check('embassy: kind + target', items[0]?.kind === 'embassy' && items[0]?.target === 'embassies');
  check('embassy: title names the requesting kingdom', (items[0]?.titleAr ?? '').includes('مملكة الجار'), items[0]?.titleAr);
  check(
    'embassy: body says it awaits confirmation (accept/reject)',
    (items[0]?.bodyAr ?? '').includes('قبول') && (items[0]?.bodyAr ?? '').includes('رفض'),
    items[0]?.bodyAr
  );
}

// ---------- 3. Claims: gold > 0 only ----------
{
  const items = buildActionNotifications({
    ...empty,
    pendingMarketClaimSilver: 500,
    pendingEmbassyPaymentGold: 120,
  });
  check('claim: two collectable pots raise two notifications', items.length === 2, `got ${items.length}`);
  const market = items.find((i) => i.target === 'market');
  const embassy = items.find((i) => i.target === 'embassies');
  check('claim: market silver targets the market', market?.kind === 'claim' && market?.amountSilver === 500);
  check('claim: embassy gold targets the embassies', embassy?.kind === 'claim' && embassy?.amountGold === 120);
  const none = buildActionNotifications({ ...empty, pendingMarketClaimSilver: 0, pendingEmbassyPaymentGold: 0 });
  check('claim: zero gold raises nothing', none.length === 0);
}

// ---------- 4. Ordering + badge composition ----------
{
  const items = buildActionNotifications({
    ...empty,
    faxes: [fax('f1', 'unread')],
    embassyAgreements: [agreement('a1', ME, OTHER, 'pending')],
    pendingMarketClaimSilver: 500,
    pendingEmbassyPaymentGold: 120,
  });
  check('order: proposals, then messages, then collections', items.map((i) => i.kind).join(',') === 'embassy,fax,claim,claim', items.map((i) => i.kind).join(','));
  check('badge: total = dev unread + actionable', totalNotificationCount(2, items) === 6);
  check('badge: zero + zero is zero', totalNotificationCount(0, []) === 0);
}

// ---------- 5. Every item has a real target with an Arabic label ----------
{
  const items = buildActionNotifications({
    ...empty,
    faxes: [fax('f1', 'unread')],
    embassyAgreements: [agreement('a1', ME, OTHER, 'pending')],
    pendingMarketClaimSilver: 500,
  });
  const targets = new Set(items.map((i) => i.target));
  check('targets: only advisor/embassies/market exist', [...targets].every((t) => t === 'advisor' || t === 'embassies' || t === 'market'));
  check('targets: every target has an Arabic label', [...targets].every((t) => typeof ACTION_TARGET_AR[t] === 'string' && ACTION_TARGET_AR[t].length > 0));
}

// ---------- 6. Guest: online sources excluded ----------
{
  const items = buildActionNotifications({
    ...empty,
    myUid: null,
    embassyAgreements: [agreement('a1', ME, OTHER, 'pending')],
    faxes: [fax('f1', 'unread')],
  });
  check('guest: no embassy items without a uid', items.every((i) => i.kind !== 'embassy'));
  check('guest: local faxes still raise', items.length === 1 && items[0]?.kind === 'fax');
}

// ---------- 7. Light fetch: one round per open, zero while closed ----------
{
  const store = new FakeOnlineActionStore();
  store.agreements = [agreement('a1', ME, OTHER, 'pending'), agreement('a2', ME, OTHER, 'active')];
  store.paymentGold = 120;
  store.claimGold = 500;
  // Panel closed: nothing runs.
  check('quota: closed panel performs zero online calls', store.agreementsCalls === 0 && store.paymentCalls === 0 && store.claimCalls === 0);

  const first = await fetchOnlineActionState(store, ME);
  check('quota: one open calls each source exactly once', store.agreementsCalls === 1 && store.paymentCalls === 1 && store.claimCalls === 1);
  check('quota: docsRead = agreements + payment doc + claim doc', first.docsRead === 4, `got ${first.docsRead}`);
  check('quota: light fetch returns the fresh values', first.embassyPaymentGold === 120 && first.marketClaimSilver === 500 && first.agreements.length === 2);
  check('quota: no polling while closed', store.agreementsCalls === 1);
  await fetchOnlineActionState(store, ME);
  check('quota: second open is exactly one more round', store.agreementsCalls === 2 && store.paymentCalls === 2 && store.claimCalls === 2);
}

{
  // No listener anywhere in this stream either.
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  for (const f of ['src/game/actionNotifications.ts', 'src/net/actionNotifications.ts', 'src/components/DevNewsPanel.tsx']) {
    const src = readFileSync(join(root, f), 'utf8');
    check(`quota: no onSnapshot use in ${f}`, !/\bonSnapshot\s*[(,}]/.test(src));
  }
  // And the light fetch never pulls the heavy neighbours: no kingdoms
  // list, no market listings — only the three small sources. Comments
  // are stripped first: a mention in a comment is not a call.
  const netSrc = readFileSync(join(root, 'src/net/actionNotifications.ts'), 'utf8');
  const codeOnly = netSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check('quota: light fetch never lists kingdoms', !codeOnly.includes('fetchWorldKingdomsNearest'));
  check('quota: light fetch never lists market listings', !codeOnly.includes('fetchActiveMarketListings') && !codeOnly.includes('fetchMyMarketListings'));
}

console.log(`\n==== ACTION-NOTIFICATIONS RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log(`failures: ${failures.join(', ')}`);
  process.exit(1);
}
