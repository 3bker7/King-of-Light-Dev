// Noor Al-Shaab — System / update notices (owner ruling 2026-12-05 23:45,
// decision 136, folded into the «إشعارات» build, decision 125).
// Run: bun tests/system-notices-test.ts
// Proves (failing-first) against the REAL grant seam (grant branch
// sandbox/level2-grant @ 6fe1fa8, src/game/level2Grant.ts):
//  1. The level-2 materials grant is announced as a SystemNoticeRecord
//     in state (kind 'level2_grant', checkable: true) and the panel
//     renders it with a «فحص» claim-check button — only for checkable
//     records; a non-checkable notice renders as information only.
//  2. The claim-result contract: 'already_received' reports «تم الاستلام»
//     (and differs from 'granted'); 'not_entitled' at level 1; every
//     outcome has an Arabic line. The grant never double-pays by the
//     grant branch's construction (record written in the same step
//     that pays — verified by its own level2-grant-test, not here).
//  3. App owns the single call site: it renders state.systemNotices and
//     dispatches CHECK_LEVEL2_GRANT from a checkable level2_grant
//     record; the result displays from state.level2GrantCheckResult.
//  4. The dispatch is safe in BOTH worlds: pre-adoption (this branch
//     alone) it is a verified no-op — the reducer's default returns
//     state unchanged; post-adoption (merged with the grant branch) it
//     runs the grant's claim-check, which on a fresh level-1 state
//     reports 'not_entitled' and grants nothing.
//  5. The type contract is shared verbatim: SystemNoticeRecord,
//     Level2GrantCheckResult and the GameState fields exist in
//     src/game/types.ts, and the GameAction union carries
//     CHECK_LEVEL2_GRANT.
//  6. The notice module is pure: no Firebase import, no GameState
//     import, no fetch, no listener, no grant logic (no warehouse write).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GRANT_CLAIM_RESULT_AR,
  LEVEL2_GRANT_NOTICE_ID,
  SYSTEM_NOTICE_CHECK_LABEL_AR,
  grantClaimResultAr,
  isCheckableNotice,
} from '../repo/src/game/systemNotices';
import {
  createFreshGameState,
  gameReducer,
} from '../repo/src/game/gameState';
import type {
  Level2GrantCheckResult,
  SystemNoticeRecord,
} from '../repo/src/game/types';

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

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f: string) => readFileSync(join(root, f), 'utf8');

/** The record the grant branch emits (level2Grant.ts buildLevel2GrantNotice). */
function grantNotice(): SystemNoticeRecord {
  return {
    id: LEVEL2_GRANT_NOTICE_ID,
    kind: 'level2_grant',
    titleAr: 'منحة المستوى الثاني',
    bodyAr:
      'تحديث: بمناسبة بلوغ مملكتك المستوى الثاني، أُضيف إلى مخزن المملكة +500 من كل مادة خام (خشب وحديد ونحاس وكل المواد الخام). إن لم تصلك المنحة تلقائيًا فاضغط «فحص» لاستلامها حالًا.',
    day: 12,
    checkable: true,
  };
}

// ---------- 1. The grant notice carries the «فحص» button ----------
{
  const notice = grantNotice();
  check('notice: id is the grant notice id', notice.id === 'level2-materials-grant', notice.id);
  check('notice: kind is level2_grant', notice.kind === 'level2_grant');
  check('notice: checkable carries the button', isCheckableNotice(notice) === true);
  check('notice: check label is «فحص»', SYSTEM_NOTICE_CHECK_LABEL_AR === 'فحص');
  check('notice: title names the level-2 grant', notice.titleAr.includes('المستوى الثاني'), notice.titleAr);
  const plain: SystemNoticeRecord = { ...notice, checkable: false };
  check('notice: non-checkable renders as information only', isCheckableNotice(plain) === false);
}

// ---------- 2. Claim-result contract ----------
{
  const already: Level2GrantCheckResult = 'already_received';
  const granted: Level2GrantCheckResult = 'granted';
  const notEntitled: Level2GrantCheckResult = 'not_entitled';
  const entitled: Level2GrantCheckResult = 'entitled_uncredited';
  check('result: already_received reports «تم الاستلام»', GRANT_CLAIM_RESULT_AR[already].includes('تم الاستلام'), GRANT_CLAIM_RESULT_AR[already]);
  check('result: granted and already_received differ', GRANT_CLAIM_RESULT_AR[granted] !== GRANT_CLAIM_RESULT_AR[already]);
  check('result: granted names the level-2 materials', GRANT_CLAIM_RESULT_AR[granted].includes('المستوى الثاني'), GRANT_CLAIM_RESULT_AR[granted]);
  check('result: not_entitled names level 2', GRANT_CLAIM_RESULT_AR[notEntitled].includes('الثاني'), GRANT_CLAIM_RESULT_AR[notEntitled]);
  check('result: every outcome has an Arabic line', (Object.keys(GRANT_CLAIM_RESULT_AR) as Level2GrantCheckResult[]).every((k) => GRANT_CLAIM_RESULT_AR[k].length > 0));
  check('result: helper maps the outcome, null when none', grantClaimResultAr('already_received') === GRANT_CLAIM_RESULT_AR.already_received && grantClaimResultAr(undefined) === null);
  check('result: helper maps entitled_uncredited to a re-press line', (grantClaimResultAr(entitled) ?? '').includes('فحص'));
}

// ---------- 3. Panel renders records + button; App owns the call site ----------
{
  const panel = read('src/components/DevNewsPanel.tsx');
  check('panel: renders system notices from state records', panel.includes('systemNotices') && panel.includes('تحديثات النظام'));
  check('panel: button only for checkable notices', panel.includes('isCheckableNotice(notice)'));
  check('panel: button label is «فحص» via the shared constant', panel.includes('SYSTEM_NOTICE_CHECK_LABEL_AR'));
  check('panel: button calls back with the notice id', panel.includes('onSystemNoticeAction(notice.id)'));
  check('panel: result line reads level2GrantCheckResult', panel.includes('level2GrantCheckResult') && panel.includes('GRANT_CLAIM_RESULT_AR[level2GrantCheckResult]'));
  check('panel: system section renders only when notices exist', panel.includes('systemNotices.length > 0'));

  const app = read('src/App.tsx');
  check('app: renders state.systemNotices into the panel', app.includes('systemNotices={state.systemNotices ?? []}'));
  check('app: passes the transient check result into the panel', app.includes('level2GrantCheckResult={state.level2GrantCheckResult}'));
  check('app: dispatches CHECK_LEVEL2_GRANT from the button', app.includes("dispatch({ type: 'CHECK_LEVEL2_GRANT' })"));
  check('app: guards on a checkable level2_grant record', app.includes("notice.checkable !== true") && app.includes("notice.kind !== 'level2_grant'"));
  check('app: records the grant-branch seam', app.includes('sandbox/level2-grant @ 6fe1fa8') && app.includes('SEAM (adoption)'));
}

// ---------- 4. The dispatch is safe in BOTH worlds ----------
// Pre-adoption (this branch alone): the reducer has no
// CHECK_LEVEL2_GRANT case yet, so dispatching it is a verified no-op
// (the default returns state unchanged). Post-adoption (merged with
// the grant branch): the case runs the grant's claim-check, which on
// a fresh level-1 state reports 'not_entitled' and grants nothing.
// Either way a level-1 fresh state is never granted and never crashes.
{
  const gs = read('src/game/gameState.ts');
  const hasCase = gs.includes("case 'CHECK_LEVEL2_GRANT'");
  const fresh = createFreshGameState(777000);
  check('seam: fresh state carries no notices', fresh.systemNotices === undefined, JSON.stringify(fresh.systemNotices));
  const before = JSON.stringify(fresh.warehouse);
  const after = gameReducer(fresh, { type: 'CHECK_LEVEL2_GRANT' });
  if (!hasCase) {
    check('pre-adoption: CHECK_LEVEL2_GRANT returns state unchanged', after === fresh);
    check('pre-adoption: no grant, no result after the dispatch', after.level2GrantCheckResult === undefined && after.systemNotices === undefined);
  } else {
    check('post-adoption: level-1 check reports not_entitled', after.level2GrantCheckResult === 'not_entitled', String(after.level2GrantCheckResult));
    check('post-adoption: level-1 check grants nothing', after.level2Grant === undefined && JSON.stringify(after.warehouse) === before);
  }
}

// ---------- 5. Shared type contract, verbatim ----------
{
  const types = read('src/game/types.ts');
  check('types: SystemNoticeRecord with kind level2_grant + checkable', types.includes("kind: 'level2_grant'") && types.includes('checkable: boolean'));
  check('types: Level2GrantCheckResult has all four outcomes', types.includes("'granted'") && types.includes("'already_received'") && types.includes("'not_entitled'") && types.includes("'entitled_uncredited'"));
  check('types: GameState carries systemNotices + check result', types.includes('systemNotices?: SystemNoticeRecord[]') && types.includes('level2GrantCheckResult?: Level2GrantCheckResult'));
  const gs = read('src/game/gameState.ts');
  check('types: GameAction carries CHECK_LEVEL2_GRANT', gs.includes("{ type: 'CHECK_LEVEL2_GRANT' }"));
  // The reducer case is the grant branch's logic: absent on this branch
  // (pre-adoption), and when present (merged) it must delegate to the
  // grant's own claim-check — never a second implementation here.
  if (!gs.includes("case 'CHECK_LEVEL2_GRANT'")) {
    check('seam: no reducer case on this branch (grant branch owns it)', true);
  } else {
    check('seam: merged case delegates to the grant claim-check', gs.includes('creditLevel2Grant(state, \'check\')'));
  }
}

// ---------- 6. Purity: no Firebase, no fetch, no listener, no grant logic ----------
{
  const mod = read('src/game/systemNotices.ts');
  const codeOnly = mod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check('purity: no firebase import', !codeOnly.includes('firebase'));
  check('purity: no GameState value import', !codeOnly.includes('GameState,'));
  check('purity: no fetch / listener', !codeOnly.includes('fetch(') && !codeOnly.includes('onSnapshot'));
  check('purity: no grant logic in this module (no warehouse write)', !codeOnly.includes('warehouse'));
  check('purity: no notice factory here (grant branch owns it)', !codeOnly.includes('buildLevel2GrantNotice'));
}

console.log(`\n==== SYSTEM-NOTICES RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log(`failures: ${failures.join(', ')}`);
  process.exit(1);
}
