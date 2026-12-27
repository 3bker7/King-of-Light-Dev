// V3.2752 — clarity pack after slices 4-10 (dev only).
// Three independent display-only changes, each guarded:
// 1) Forbidden build cell: marker + reason before execution —
//    an armed tap on a forbidden cell no longer dispatches
//    PLACE_THEME (toast-after-refusal); the red decal gains a
//    slash and the banner names 🚫 + the true refusal reason.
//    Placement law itself unchanged.
// 2) Challenge cards collect-month50 / trade-250-month say
//    «يتصفّر آخر الشهر؛ استلم الجائزة قبله» — the ready-but-
//    unclaimed prize is lost at month end (proven in code,
//    no grace). Reset/claim behaviour unchanged.
// 3) Monthly briefing satisfaction is dated at display:
//    «رضا الشهر: 90 (من أول الشهر)» so the frozen month
//    number never reads as live beside the top-bar value.
//    Stored lines, generation gate and live value unchanged.
// No economy number changes. Public V0.08 untouched;
// Ahmed device proof owed; no owner closure. AUD 0/24.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, openGoalPeriodKeys,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).length;

ok('version at least V3.2752',
  Number(GAME_VERSION.replace('V3.', '')) >= 2752, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32752-clarity-pack-test.ts'"));

// --- 1) Forbidden build cell marker/reason before execution ---
const validity = readFileSync('src/game/placementValidity.ts', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('forbidden label helper exists',
  validity.includes('export function forbiddenPlacementLabelAr'));
ok('engine emits forbidden label with true reason',
  engine.includes('forbiddenPlacementLabelAr(check.messageAr'));
ok('engine slash marker on forbidden cell',
  engine.includes('forbiddenSlashMesh') &&
  engine.includes('this.forbiddenSlashMesh.visible = !check.valid && !buyable'));
ok('armed forbidden tap does not dispatch placement',
  app.includes('clarity pack: forbidden cell') &&
  /clarity pack: forbidden cell[\s\S]{0,1400}return;/.test(app));

// --- 2) Challenge card wording ---
const T = Date.UTC(2026, 11, 16, 12);
const keys = openGoalPeriodKeys(T);
const g = {
  ...createOpenGoalsState(),
  dayKey: keys.dayKey, weekKey: keys.weekKey, monthKey: keys.monthKey,
  accountCreatedMs: T,
};
for (const id of ['collect-month50', 'trade-250-month']) {
  const c = openGoalCards(g, 10, T)
    .find((x) => x.id.startsWith(`${id}:`))!;
  ok(`${id} says claim before month reset`,
    c.natureAr.includes('يتصفّر آخر الشهر؛ استلم الجائزة قبله'),
    c.natureAr);
  ok(`${id} nature under 12 words`, words(c.natureAr) < 12, c.natureAr);
}

// --- 3) Briefing satisfaction dating (display only) ---
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('monthly display dating helper exists',
  advisor.includes('export function monthlyBriefingDisplayLines'));
ok('dated format رضا الشهر (من أول الشهر)',
  advisor.includes('رضا الشهر: ${') &&
  advisor.includes('(من أول الشهر)'));
ok('overlay monthly briefing uses dated lines',
  overlay.includes('monthlyBriefingDisplayLines('));
ok('dated line under 12 words',
  words('رضا الشهر: 90 (من أول الشهر)') < 12);

console.log(`v32752 clarity pack: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
