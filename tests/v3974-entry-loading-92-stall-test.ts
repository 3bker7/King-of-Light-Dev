// V3.974 — Instinct confirmed defect: entry card stuck at
// «التحميل 92%» (>15s on V3.968, clock-measured on V3.970).
// 13/14 units = 92%. Root: the three terrain-texture preloads were
// the only boot units with NO cap — an image that neither loads nor
// errors stayed pending forever, freezing the percent; and once a
// unit had failed/timed out with nothing pending, the card still
// said «التحميل 92%» as if loading continued. Fix: texture preload
// is capped (timeout = failed unit, never done), and the settled-
// with-failure card declares the stumble instead of a frozen load.
import { readFileSync } from 'node:fs';
import * as boot from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// --- arithmetic of the defect: one unsettled unit of 14 = 92% ---
const all: Record<string, boolean> = {};
boot.BOOT_UNITS.forEach((u) => { all[u.id] = true; });
const minusOne = { ...all }; delete minusOne['tex-water'];
check('13/14 units = 92% (the reported freeze)',
  boot.entryProgressDetail(minusOne).percent === 92
  && boot.entryProgressDetail(minusOne).pending.length === 1);
check('all 14 units = 100%',
  boot.entryProgressDetail(all).percent === 100);

// --- texture preload must settle even when the image never fires ---
class HangImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { /* never loads, never errors */ }
}
class OkImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { queueMicrotask(() => this.onload?.()); }
}
class BadImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { queueMicrotask(() => this.onerror?.()); }
}
const preload = boot.preloadTextureUnit as (
  src: string, ctor?: unknown, capMs?: number,
) => Promise<boolean>;
check('texture cap constant exported and bounded',
  typeof (boot as any).TEXTURE_PRELOAD_CAP_MS === 'number'
  && (boot as any).TEXTURE_PRELOAD_CAP_MS > 0
  && (boot as any).TEXTURE_PRELOAD_CAP_MS <= 10000,
  String((boot as any).TEXTURE_PRELOAD_CAP_MS));
{
  const t0 = Date.now();
  const raced = await Promise.race([
    preload('/hang.jpg', HangImage, 60),
    new Promise<string>((r) => setTimeout(() => r('still-pending'), 500)),
  ]);
  check('hung texture settles false at its cap (never pending forever)',
    raced === false && Date.now() - t0 < 500, String(raced));
}
check('texture load success still true', (await preload('/ok.jpg', OkImage, 1000)) === true);
check('texture load error still false', (await preload('/bad.jpg', BadImage, 1000)) === false);

// --- card face: settled-with-failure declares, never frozen loading ---
const base = {
  doneUnits: 13, totalUnits: 14, percent: 92,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required' as const, authResolved: true,
};
const settledFailed = entryLoadingStoryStartView({
  ...base, failedUnits: 1, timedOutUnits: 0, pendingUnits: 0,
});
check('settled 92% with a failed unit declares the stumble, no frozen «التحميل»',
  settledFailed.linesAr.some((l) => l.includes('تعثّر') && l.includes('الدخول متاح'))
  && !settledFailed.linesAr.some((l) => l.includes('التحميل 92%')),
  JSON.stringify(settledFailed.linesAr));
const settledTimedOut = entryLoadingStoryStartView({
  ...base, failedUnits: 0, timedOutUnits: 1, pendingUnits: 0,
});
check('settled 92% with a timed-out unit declares the stumble too',
  settledTimedOut.linesAr.some((l) => l.includes('تعثّر'))
  && !settledTimedOut.linesAr.some((l) => l.includes('التحميل 92%')),
  JSON.stringify(settledTimedOut.linesAr));
const stillPending = entryLoadingStoryStartView({
  ...base, failedUnits: 0, timedOutUnits: 0, pendingUnits: 1,
});
check('genuinely pending unit still shows the real loading percent',
  stillPending.linesAr.some((l) => l.includes('باب الدخول جاهز') && l.includes('92%')),
  JSON.stringify(stillPending.linesAr));
const full = entryLoadingStoryStartView({
  ...base, doneUnits: 14, percent: 100,
  failedUnits: 0, timedOutUnits: 0, pendingUnits: 0,
});
check('100% still declares kingdom ready',
  full.linesAr.some((l) => l.includes('مملكتك جاهزة')),
  JSON.stringify(full.linesAr));
check('every card line under 12 words',
  [...settledFailed.linesAr, ...stillPending.linesAr, ...full.linesAr]
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12));

// --- entry wires the cap; failed texture is a failed unit, not done ---
const entry = read('src/components/EntryExperience.tsx');
check('entry preloads textures through the capped helper',
  entry.includes('preloadTextureUnit') && entry.includes('tex-ground'));
check('version stamp at least V3.974', Number(GAME_VERSION.replace('V3.', '')) >= 974, GAME_VERSION);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
