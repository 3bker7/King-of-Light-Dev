// V3.327 — settings sound/graphics/save honesty: one view over
// the same live mute, quality, local-save, cloud-sync and golden
// values the settings controls read. Sound is short generated
// effects with one mute (no separate music/effects volume), the
// graphics choice is device-local, autosave can fail, cloud status
// is last-known only, and the sound button names its action.
// No numbers or settings logic changed.
import { readFileSync } from 'node:fs';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.327 (${GAME_VERSION})`);

// Guest, sound on, auto graphics, no golden yet.
const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1,
  signedIn: false, localSaveFailed: false,
  cloudSyncStatus: 'local-only', goldenMeta: null, goldenTampered: false,
});
const guestText = guest.linesAr.join(' · ');
ok(guest.titleAr === 'الإعدادات — صوت ورسوم وحفظ' &&
  guest.soundOn && guest.graphicsKnown && guest.goldenState === 'none',
  'guest view title/state derived from live values', guest);
ok(guestText.includes('المؤثرات مفعّلة دلوقتي') &&
  guestText.includes('نغمات قصيرة مولّدة') &&
  guestText.includes('مفيش مستوى منفصل للموسيقى والمؤثرات') &&
  guestText.includes('مفيش موسيقى خلفية'),
  'sound effects and no separate volume/music declared');
ok(guestText.includes('الاختيار تلقائي') &&
  guestText.includes('الدرجة الشغالة دلوقتي متوسط') &&
  guestText.includes('محفوظ على الجهاز ده بس') &&
  guestText.includes('مش داخل حفظ المملكة السحابي'),
  'graphics mode/tier and device-local choice declared');
ok(guestText.includes('مفيش فشل حفظ مسجل') &&
  guestText.includes('مش كتابة فورية مع كل ضغطة') &&
  guestText.includes('من غير حساب') &&
  guestText.includes('مفيش نسخة سحابية'),
  'autosave deferral and guest local-only save declared');
ok(guestText.includes('مفيش نقطة رجوع مثبتة بعد') &&
  guestText.includes('الحفظ التلقائي العادي مش هو الحفظ الذهبي'),
  'missing golden slot declared, never conflated with autosave');

// Muted, manual low, local save failed, cloud failed, tampered golden.
const bad = settingsSoundGraphicsSaveView({
  muted: true, qualityMode: 'low', qualityTier: 2,
  signedIn: true, localSaveFailed: true,
  cloudSyncStatus: 'failed', goldenMeta: null, goldenTampered: true,
});
const badText = bad.linesAr.join(' · ');
ok(!bad.soundOn && bad.localSaveFailed && bad.goldenState === 'tampered',
  'muted/failed/tampered state carried through', bad);
ok(badText.includes('المؤثرات مكتومة دلوقتي') &&
  badText.includes('مش هيطلعوا صوت') &&
  badText.includes('الدرجة الشغالة دلوقتي منخفض') &&
  badText.includes('بيوقف أشعة الشمس الزخرفية'),
  'muted effects and low-tier ornament stop declared');
ok(badText.includes('آخر محاولة حفظ فشلت') &&
  badText.includes('ممكن ما تكونش محفوظة') &&
  badText.includes('فشل الحفظ السحابي') &&
  badText.includes('الاستعادة مقفولة'),
  'failed local/cloud save and tampered golden declared');

// Synced is last-known only; manual golden rewind declared.
const synced = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'high', qualityTier: 0,
  signedIn: true, localSaveFailed: false,
  cloudSyncStatus: 'synced',
  goldenMeta: { kind: 'manual', gameDay: 45, totalMonths: 1, savedAt: 1 },
  goldenTampered: false,
});
const syncedText = synced.linesAr.join(' · ');
ok(synced.goldenState === 'manual' &&
  syncedText.includes('متزامن سحابيًا حسب آخر نتيجة معروفة') &&
  syncedText.includes('مش ضمان إن تغيير اللحظة دي وصل'),
  'synced declared last-known, never a live guarantee');
ok(syncedText.includes('تثبيت يدوي من يوم المملكة 45') &&
  syncedText.includes('بتحذف التقدم اللي بعده') &&
  syncedText.includes('ما بيمسحش الحفظ الذهبي'),
  'manual golden day, rewind cost and new-game survival declared');

// Unknown graphics are named unknown, never invented.
const unknown = settingsSoundGraphicsSaveView({
  muted: false, signedIn: true, localSaveFailed: false,
  cloudSyncStatus: 'pending', goldenMeta: null, goldenTampered: false,
});
ok(!unknown.graphicsKnown &&
  unknown.linesAr.join(' ').includes('غير معروفة في هذه الشاشة') &&
  unknown.linesAr.join(' ').includes('لسه مش مؤكدة'),
  'unknown graphics and pending cloud named honestly', unknown);

// Wiring: settings reads the one view over App's live statuses,
// and the sound button names the action it performs.
const modals = readFileSync(
  new URL('../src/components/Modals.tsx', import.meta.url), 'utf8');
ok(modals.includes('settingsSoundGraphicsSaveView({') &&
  modals.includes('settingsView.linesAr.map') &&
  modals.includes('localSaveFailed: !!localSaveFailed') &&
  modals.includes("cloudSyncStatus: cloudSyncStatus ?? 'local-only'"),
  'settings card reads the one view over live save statuses');
ok(modals.includes('STRINGS.modals.soundUnmuteAction') &&
  modals.includes('STRINGS.modals.soundMuteAction') &&
  !modals.includes('muted ? STRINGS.modals.soundOff : STRINGS.modals.soundOn'),
  'sound button names its action, not the current state');
const app = readFileSync(
  new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('localSaveFailed={localSaveFailed}') &&
  app.includes('cloudSyncStatus={cloudSyncStatus}'),
  'App passes its live local/cloud save truth into Settings');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3327 settings sound/graphics/save: all ok');
