// V3.875 — project-tax statement row glued theme name,
// employees, due, compliance, collected, uncollected and
// protected reserve into one visual line (18+ words with a
// two-word theme name), past احمد's under-12 law (2026-12-17:
// details in full must not reach 12 words). Each fact now
// sits on its own block line. No tax logic or amounts changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const glued =
  'محل تجاري · موظفون 2 · المستحق 12 · الامتثال 100% · اتخصم فعلًا 12 · غير محصّل 0 · الاحتياطي المحمي 30';
check(words(glued) >= 12, 'glued project-tax row reached 12+ words',
  String(words(glued)));
for (const line of [
  'محل تجاري', 'موظفون 2', 'المستحق 12 ذهب', 'الامتثال 100%',
  'اتخصم فعلًا 12 ذهب', 'غير محصّل 0 ذهب', 'الاحتياطي المحمي 30 ذهب',
]) check(words(line) < 12, `line under 12 words: ${line}`);

const panel = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check(!panel.includes("{' · '}موظفون {row.employees}"),
  'employees no longer glued to theme name');
for (const frag of [
  '<span className="block">موظفون {row.employees}</span>',
  '<span className="block">المستحق {fmtGoldSilver(row.dueGold)}</span>',
  '<span className="block">الامتثال {row.compliancePercent}%</span>',
  '<span className="block">اتخصم فعلًا {fmtGoldSilver(row.collectedGold)}</span>',
  '<span className="block">غير محصّل {fmtGoldSilver(row.uncollectedGold)}</span>',
  '<span className="block">الاحتياطي المحمي {fmtGoldSilver(row.reserveGold)}</span>',
]) check(panel.includes(frag), `own block line: ${frag.slice(0, 48)}`);

check(GAME_VERSION === 'V3.875', 'version is V3.875', GAME_VERSION);

console.log(`\n==== V3.875 PROJECT TAX ROW SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
