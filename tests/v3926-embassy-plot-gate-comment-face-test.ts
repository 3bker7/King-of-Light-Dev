// V3.926 — embassy approval plot gate: comment and face agree.
// Claim verified by execution: checkEmbassyAcceptance's comment said
// acceptance succeeds without a plot, while approveEmbassyProposal
// runs embassyApprovalPlotGate BEFORE activation and refuses when
// no suitable free land exists, and the face already declares that
// approval requires suitable free land and that no collective
// political/military alliance exists. Fix: correct the misleading
// comment (no logic change) and preserve explicit line breaks in
// the embassy overlay paragraphs that render multi-line reasons /
// request-fee-privilege lines, so assembled lines stay under the
// under-12-words law. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  checkEmbassyAcceptance,
  embassyAllianceView,
  embassyApprovalPlotGate,
  embassyRequestFeePrivilegeView,
} from '../src/net/worldEmbassies';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const segmentsUnder12 = (text: string) =>
  text.split('\n').every((l) => wordCount(l) < 12);

ok(Number(GAME_VERSION.replace('V3.', '')) >= 926, `version at least V3.926 (${GAME_VERSION})`);

// Execution: approval without suitable land is refused, proposal
// stays pending, no consideration deducted (reason says so).
const fresh = createFreshGameState();
const allThemed = fresh.cubes.map((c) =>
  c.owner === 'player' && !c.themeId ? { ...c, themeId: 'farm' as never } : { ...c });
const refused = embassyApprovalPlotGate(allThemed, fresh.camp.cubeId, []);
ok(!refused.ok, 'approval gate refuses with no suitable land', refused);
if (!refused.ok) {
  ok(refused.reasonAr.includes('لا توجد أرض فارغة مناسبة'),
    'refusal names the missing land', refused.reasonAr);
  ok(refused.reasonAr.includes('الطلب يفضل معلّقًا'),
    'refusal keeps the proposal pending', refused.reasonAr);
  ok(refused.reasonAr.includes('مفيش مقابل هيتخصم'),
    'refusal declares no consideration deducted', refused.reasonAr);
  ok(segmentsUnder12(refused.reasonAr), 'refusal segments under 12 words', refused.reasonAr);
}
// Control: suitable land exists -> gate passes with a real plot.
const allowed = embassyApprovalPlotGate(fresh.cubes, fresh.camp.cubeId, []);
ok(allowed.ok && allowed.cube.owner === 'player' && !allowed.cube.themeId,
  'approval gate passes with a real free owned plot', allowed);

// The pure acceptance checker alone is not approval: it passes a
// pending host proposal, so the plot gate in approveEmbassyProposal
// is the land precondition and must run before the transaction.
const pending = {
  id: 'ag-1', hostUid: 'me', guestUid: 'guest-1', status: 'pending',
  priceAgreed: 300, feeArrearsMonths: 0,
} as never;
ok(checkEmbassyAcceptance(pending, 'me', 0).ok,
  'pure acceptance checker passes pending host proposal');
const embSrc = readFileSync('src/net/worldEmbassies.ts', 'utf8');
const approveFn = embSrc.slice(embSrc.indexOf('export async function approveEmbassyProposal'));
ok(approveFn.indexOf('embassyApprovalPlotGate') >= 0 &&
   approveFn.indexOf('embassyApprovalPlotGate') < approveFn.indexOf('runTransaction'),
  'approveEmbassyProposal runs plot gate before activating transaction');

// Comment must not contradict execution.
ok(!embSrc.includes('Border land is NOT a precondition'),
  'misleading comment removed: land not a precondition');
ok(!embSrc.includes('acceptance succeeds without a'),
  'misleading comment removed: acceptance succeeds without a plot');
ok(embSrc.includes('A suitable free plot IS a precondition of approval'),
  'comment states suitable free plot is an approval precondition');

// Face: no promise of acceptance without land, no full alliance.
const alliance = embassyAllianceView([pending], 100);
ok(alliance.worksAr.includes('تخصيص قطعة أرض فارغة مناسبة عند المضيف'),
  'face declares suitable plot allocation at host', alliance.worksAr);
ok(alliance.statusAr(pending).includes('القبول يشترط أرضًا فارغة مناسبة للتخصيص عند المضيف'),
  'pending status declares approval requires suitable land', alliance.statusAr(pending));
ok(alliance.doesNotWorkAr.includes('اللي مش موجود: تحالف جماعي سياسي أو دفاع مشترك'),
  'face declares no collective political alliance or joint defence', alliance.doesNotWorkAr);
const requestView = embassyRequestFeePrivilegeView({
  agreements: [pending], myUid: 'me', worldInflationIndex: 100,
  pendingPaymentGold: 0, embassyPlotAgreementIds: [],
});
const requestText = requestView.linesAr.join('\n');
ok(requestText.includes('والقبول يشترط أرضًا فارغة مناسبة عند المضيف'),
  'request view declares approval requires suitable land', requestText);
ok(requestText.includes('ومفيش خصم بورصة ولا دفاع مشترك ولا تحالف جماعي'),
  'request view declares no joint defence or collective alliance', requestText);
for (const [label, text] of [
  ['worksAr', alliance.worksAr],
  ['doesNotWorkAr', alliance.doesNotWorkAr],
  ['feeAr', alliance.feeAr],
  ['pending statusAr', alliance.statusAr(pending)],
  ...requestView.linesAr.map((l, i) => [`request linesAr[${i}]`, l] as const),
] as const) {
  ok(segmentsUnder12(text), `${label} segments under 12 words`,
    text.split('\n').filter((l) => wordCount(l) >= 12));
}

// Rendered breaks preserved, not assembled into one block.
const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok(overlay.includes('<p key={line} className="whitespace-pre-line">{line}</p>'),
  'overlay preserves request-view line breaks');
ok(overlay.includes('font-bold whitespace-pre-line">\n              {errorMessage}'),
  'overlay preserves error-message line breaks');
ok(overlay.includes('font-bold text-[#8A5F12] whitespace-pre-line">'),
  'overlay preserves acceptance-refusal line breaks');

if (failures) { console.error(`v3926: ${failures} failure(s)`); process.exit(1); }
console.log('v3926: all ok');
