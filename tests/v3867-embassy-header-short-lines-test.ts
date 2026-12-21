// V3.867 — embassy panel header joined pending/active/suspended/
// total/fee into one visual line of 14 words either way (fee known
// or unknown), past احمد's under-12 law (2026-12-17: details in
// full must not reach 12 words). Each fact is now its own short
// visual line. No counts, fee or embassy logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const src = readFileSync(
  new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');

for (const joined of [
  'طلبات مستنية 1 · نشطة 2 · موقوفة 0 · الكل 3/4 · الرسم الشهري الحالي: 250 ذهب',
  'طلبات مستنية 0 · نشطة 0 · موقوفة 0 · الكل 0/4 · الرسم الشهري لسه مش معروف',
]) {
  check(words(joined) >= 12, 'joined embassy header reached 12 words',
    `${words(joined)} words: ${joined}`);
}
check(!src.includes('طلبات مستنية {allianceView.pendingCount} · نشطة'),
  'joined header counts gone');
check(!src.includes('· الرسم الشهري الحالي:'),
  'fee no longer glued to counts');
check(!src.includes('· الرسم الشهري لسه مش معروف'),
  'unknown fee no longer glued to counts');

for (const line of [
  '{waitingRequestsCountAr(allianceView.pendingCount)}',
  '{activeEmbassiesCountAr(allianceView.activeCount)}',
  '{suspendedEmbassiesCountAr(allianceView.suspendedCount)}',
  'الكل {embassiesCountAr(nonDissolvedCount)} / {embassiesCountAr(MAX_EMBASSY_AGREEMENTS_PER_KINGDOM)}',
  'الرسم الشهري الحالي: {currentFee} ذهب',
  'الرسم الشهري لسه مش معروف',
]) {
  check(src.includes(`className="block">${line}</span>`),
    `own block line: ${line}`);
}
check(GAME_VERSION === 'V3.867', 'version is V3.867', GAME_VERSION);

console.log(`\n==== V3.867 EMBASSY HEADER SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
