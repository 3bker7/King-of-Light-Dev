// V3.917 — settings/absence limits declared on the face:
// (1) graphics choice lives on this device only, not in the cloud
//     kingdom save; referral is closed (rules unpublished) and the
//     face says no link is sent and no invitation recorded now.
// (2) absence settlement is a local simulation at return, not a
//     live server; the shield caps shrink/freezes family exits but
//     does not prevent deaths, disease or hunger.
import { readFileSync } from 'node:fs';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import {
  clearTrustedTimeSampleForTests,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import { createFreshGameState } from '../src/game/gameState';
import { REFERRAL_RULES_PUBLISHED, referralView } from '../src/game/referral';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(GAME_VERSION >= 'V3.917', `version at least V3.917 (${GAME_VERSION})`);

// (1) Settings face, executed.
const settings = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 'high',
  signedIn: true, localSaveFailed: false,
  cloudSyncStatus: 'synced', goldenMeta: null, goldenTampered: false,
});
const settingsText = settings.linesAr.join(' · ');
ok(settingsText.includes('اختيار الرسوم محفوظ على هذا الجهاز فقط'),
  'graphics choice declared device-only');
ok(settingsText.includes('ليس داخل حفظ المملكة السحابي'),
  'graphics choice declared outside cloud save');
ok(settingsText.includes('جهاز آخر قد يبدأ باختيار مختلف'),
  'other-device difference declared');
// Engine truth: the choice is read/written via localStorage key.
const appSrc = readFileSync('src/App.tsx', 'utf8');
ok(appSrc.includes("localStorage.getItem('noor:quality-mode')") &&
  appSrc.includes("localStorage.setItem('noor:quality-mode', mode)"),
  'quality mode really stored in device localStorage');

// Referral gate closed and declared, executed.
ok(REFERRAL_RULES_PUBLISHED === false, 'referral rules still unpublished');
const referral = referralView({ signedIn: true, ownUid: 'u1', citizens: 10 });
const referralText = referral.linesAr.join(' · ');
ok(referral.link === null, 'no referral link while gate closed');
ok(referralText.includes('الرابط غير مفتوح: القواعد تنتظر النشر'),
  'referral closure declared');
ok(referralText.includes('لا رابط يُرسل ولا دعوة تُسجل الآن'),
  'no link sent / no invitation recorded declared');

// (2) Absence face, executed through the real settlement engine.
const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (serverNowMs: number): TrustedTimeSample => ({
  serverNowMs, deviceNowMs: serverNowMs, performanceNowMs: 0, source: 'test',
});
clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const anchored: GameState = { ...fresh, trustedSavedAt: T0 };
const saved = serializeGameState(anchored, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;
const run = simulateOfflineProgress(saved, T0 + 2 * HOUR, {
  trustedSample: sample(T0 + 2 * HOUR),
  deviceNowMs: T0 + 2 * HOUR,
  legacySimulation: false,
});
ok(!!run.awayReport?.absence, 'trusted absence settles in engine');
const view = absenceTimeShieldSettlementView(run.awayReport!);
const text = view.linesAr.join(' · ');
ok(text.includes('محاكاة محلية عند عودتك') &&
  text.includes('مش خادم شغال لحظيًا'),
  'local-at-return, not live server, declared');
ok(text.includes('ما بيمنعش الوفيات'),
  'shield does not prevent deaths, declared');
ok(text.includes('ولا المرض'),
  'shield does not prevent disease, declared');
ok(text.includes('ولا الجوع'),
  'shield does not prevent hunger, declared');
// Every rendered segment stays under the 12-word face law.
for (const line of view.linesAr) {
  for (const seg of line.split('\n')) {
    const words = seg.trim().split(/\s+/).filter(Boolean).length;
    ok(words < 12, `absence segment under 12 words (${words})`, seg);
  }
}

console.log(`v3917: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
