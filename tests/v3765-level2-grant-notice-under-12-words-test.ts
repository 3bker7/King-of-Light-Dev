// V3.765 — level-2 grant notice obeys the under-12-words law
// (owner 2026-12-17: details in full must not reach 12 words).
// Instinct live V3.753 read the notice at ~23 words in the
// notifications panel. The saved body in old saves must also be
// replaced on hydrate, or the long text keeps showing forever.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  LEVEL2_GRANT_NOTICE_BODY_AR,
  LEVEL2_GRANT_NOTICE_TITLE_AR,
  buildLevel2GrantNotice,
  sanitizeSystemNoticesOnHydrate,
} from '../src/game/level2Grant';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

check('version is V3.765', GAME_VERSION === 'V3.765', GAME_VERSION);
check('notice body under 12 words', words(LEVEL2_GRANT_NOTICE_BODY_AR) < 12,
  `${words(LEVEL2_GRANT_NOTICE_BODY_AR)} words: ${LEVEL2_GRANT_NOTICE_BODY_AR}`);
check('notice title under 12 words', words(LEVEL2_GRANT_NOTICE_TITLE_AR) < 12,
  LEVEL2_GRANT_NOTICE_TITLE_AR);
check('body still names the amount and the check press',
  LEVEL2_GRANT_NOTICE_BODY_AR.includes('+500') &&
  LEVEL2_GRANT_NOTICE_BODY_AR.includes('راجع'),
  LEVEL2_GRANT_NOTICE_BODY_AR);

const built = buildLevel2GrantNotice(204);
check('built notice carries the short body',
  built.bodyAr === LEVEL2_GRANT_NOTICE_BODY_AR && built.checkable === true,
  JSON.stringify(built));

// Old save: the long pre-fix body must not survive hydrate.
const oldLongBody =
  'تحديث: بمناسبة بلوغ مملكتك المستوى الثاني، أُضيف إلى مخزن المملكة ' +
  '+500 من كل مادة خام (خشب وحديد ونحاس وكل المواد الخام). ' +
  'إن لم تصلك المنحة تلقائيًا فاضغط «فحص» لاستلامها حالًا.';
const hydrated = sanitizeSystemNoticesOnHydrate([{
  id: built.id,
  kind: 'level2_grant',
  titleAr: 'عنوان قديم طويل جدًا من حفظ سابق لا يجب أن يبقى ظاهرًا للاعب أبدًا هنا',
  bodyAr: oldLongBody,
  day: 190,
  checkable: true,
}]);
check('old saved long body replaced on hydrate',
  hydrated?.length === 1 &&
  hydrated[0].bodyAr === LEVEL2_GRANT_NOTICE_BODY_AR &&
  hydrated[0].titleAr === LEVEL2_GRANT_NOTICE_TITLE_AR,
  JSON.stringify(hydrated));
check('hydrate keeps day and checkable (control)',
  hydrated?.[0].day === 190 && hydrated?.[0].checkable === true,
  JSON.stringify(hydrated));

const src = readFileSync('src/game/level2Grant.ts', 'utf8');
check('source scan: no long grant body literal remains',
  !src.includes('بمناسبة بلوغ مملكتك'));

console.log(`\n==== V3.765 LEVEL2 GRANT NOTICE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
