// V3.922 — clinic/shop limits declared on the face (pin).
// Claim checked by execution: no independent pharmacy exists —
// medicine is imported clinic stock — and a full shelf without a
// seller does not mean selling. The face already declares both in
// clinicShopMedicineDoctorShelfView for clinic and shop, with line
// breaks preserved by whitespace-pre-line in the inspector card.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { createFreshGameState } from '../src/game/gameState';
import { runHealthPass } from '../src/game/health';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok(Number(GAME_VERSION.replace('V3.', '')) >= 922, `version at least V3.922 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;
const clinicState: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
  ),
  health: { clinicStock: { [makeSlotKey(emptyCube.id, 0)]: 5 }, clinicLastMonth: {} },
};
const degradedShop: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === shopCube.id ? { ...c, degraded: true } : c
  ),
};

const views = {
  clinicStaffed: clinicShopMedicineDoctorShelfView(clinicState, emptyCube.id, 0, true),
  clinicUnstaffed: clinicShopMedicineDoctorShelfView(clinicState, emptyCube.id, 0, false),
  shopStaffed: clinicShopMedicineDoctorShelfView(fresh, shopCube.id, 0, true),
  shopUnstaffed: clinicShopMedicineDoctorShelfView(fresh, shopCube.id, 0, false),
  shopDegraded: clinicShopMedicineDoctorShelfView(degradedShop, shopCube.id, 0, true),
};
const text = (v: (typeof views)[keyof typeof views]) => v.linesAr.join('\n');

// No pharmacy promise: both faces name the missing pharmacy and
// declare medicine imported clinic stock, not a shelf good.
for (const [name, v] of Object.entries(views)) {
  ok(text(v).includes('مفيش صيدلية مسماة'), `${name}: no named pharmacy declared`);
  ok(text(v).includes('مش سلعة على رف المحل'), `${name}: medicine not a shelf good`);
}
ok(text(views.clinicStaffed).includes('بيستورد أول الشهر من خزينة المملكة'),
  'clinic: medicine imported monthly from treasury');
ok(text(views.shopStaffed).includes('مخزون لوحده بيستورد من خزينة المملكة أول الشهر'),
  'shop: clinic medicine is separate imported stock');

// Full shelf without seller / unpaid maintenance is not selling.
ok(text(views.shopUnstaffed).includes('رف مليان من غير بائع') &&
   text(views.shopUnstaffed).includes('مش معناه إن المواطنين بيشتروا دلوقتي'),
  'unstaffed shop: full shelf does not mean selling');
ok(text(views.shopUnstaffed).includes('مفيش حد شغال في المكان دلوقتي'),
  'unstaffed shop: nobody working declared');
ok(text(views.shopDegraded).includes('الصيانة مش مدفوعة') &&
   text(views.shopDegraded).includes('مش بيبيع'),
  'degraded shop: unpaid maintenance, not selling, declared');
ok(!text(views.shopStaffed).includes('مفيش حد شغال'),
  'staffed shop: no false nobody-working line');

// Execution: an unstaffed clinic really imports nothing, matching
// the face line that import needs a working clinic.
const unstaffedPass = runHealthPass(clinicState, 10, new Set<string>(), () => 0.99);
ok(unstaffedPass.stats.medicineRestocked === 0,
  'execution: unstaffed clinic imports no medicine', unstaffedPass.stats);
ok(text(views.clinicStaffed).includes('الاستيراد للعيادة الشغالة بس'),
  'clinic: import only for working clinic declared');

// Every rendered segment stays under 12 words (breaks preserved).
for (const [name, v] of Object.entries(views)) {
  for (const seg of text(v).split('\n')) {
    ok(words(seg) < 12, `${name} segment under 12 words (${words(seg)})`, seg);
  }
}

// Face wiring: inspector card preserves the line breaks.
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(/clinicShopView\.linesAr\.map\(\(line\) => \(\s*<div key=\{line\} className="whitespace-pre-line">/.test(inspector),
  'face: clinic/shop lines render with breaks preserved');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3922 clinic/shop limits declared: all ok');
