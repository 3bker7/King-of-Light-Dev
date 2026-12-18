// V3.868 — private-warehouse king-withdraw note glued its prefix to
// the storage-denial reason and the panel collapsed the reason's
// line breaks, so one visual line reached 27 words, past احمد's
// under-12 law (2026-12-17: details in full must not reach 12
// words). Prefix is now its own line and the panel preserves
// breaks. No storage, ownership or economy logic changed.
import { readFileSync } from 'node:fs';
import { warehouseHouseView } from '../src/game/houses';
import type { StorageFacility } from '../src/game/storageDistribution';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const wh: StorageFacility = {
  key: '9:0', cubeId: 9, slot: 0, themeId: 'warehouse_bldg',
  kind: 'warehouse', owner: 7, row: 0, col: 0, stock: { bread: 2 },
};
const view = warehouseHouseView({
  warehouse: wh, facilities: [wh], inbound: [], ownerNameAr: 'سارة الخطيب',
});

check(words(view.kingWithdrawAr.replace(/\n/g, ' ')) >= 12,
  'collapsed note really reached 12 words',
  `${words(view.kingWithdrawAr.replace(/\n/g, ' '))} words`);
const lines = view.kingWithdrawAr.split('\n');
check(lines.length >= 3, 'note split into short lines', `${lines.length} lines`);
for (const line of lines) {
  check(words(line) < 12, `line under 12 words: ${line}`, `${words(line)} words`);
}
check(view.kingWithdrawAr.includes('ممنوع'), 'denial fact kept');
check(view.kingWithdrawAr.includes('مخزن المواطن'), 'citizen warehouse fact kept');
check(view.kingWithdrawAr.includes('شراكة أو إيجار'), 'paid-agreement fact kept');

const panel = readFileSync(
  new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8');
check(panel.includes('whitespace-pre-line') &&
  panel.includes('{view.kingWithdrawAr}'),
  'panel preserves note line breaks');

check(GAME_VERSION === 'V3.868', 'version is V3.868', GAME_VERSION);

console.log(`\n==== V3.868 KING WITHDRAW SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
