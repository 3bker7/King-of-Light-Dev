// V3.1028 — Instinct confirmed defects (phone 390x844, V3.1023/V3.1024):
// (1) no route to Settings on a phone: the header «ضبط» button is
// clipped off-screen (x=-94) and the floating «القائمة» menu carries
// no settings entry, so a fresh phone session cannot reach Settings.
// (2) raw performance numbers on the player's face in Settings
// (speed number, smoothness number, freeze/slowness counters growing
// while standing) and a raw English pacing line in the in-play
// overlay. Player face law: plain wording, every block under 12
// words, no raw technical numbers; the numbers stay behind developer
// mode and inside the exported measurement file. Quality control,
// overlay toggle and export stay for every player.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const topBar = src('src/components/TopBar.tsx');
const perf = src('src/components/perf.tsx');
const modals = src('src/components/Modals.tsx');
const app = src('src/App.tsx');
const strings = src('src/game/strings.ts');

// --- Phone settings route ---
// The floating cluster (below 2xl) is the phone menu; a settings
// entry must live INSIDE it, close the menu and open Settings.
const clusterStart = topBar.indexOf('sideMenuOpen ?');
const clusterEnd = topBar.indexOf('Developer badge');
const cluster = topBar.slice(clusterStart, clusterEnd);
check('settings entry inside floating menu',
  cluster.includes('إعدادات') && cluster.includes('setSideMenuOpen(false)') &&
  cluster.includes('onOpenSettings()'));
check('menu settings entry phone-only (2xl hidden)',
  /2xl:hidden[^>]*>\s*<Settings/.test(cluster) ||
  cluster.includes('max-2xl:min-h-11') && cluster.includes('2xl:hidden'));
// V3.2786 neighbour heal: header button is now the visible
// «إعدادات» gear (data-ui header-settings), not «ضبط».
check('header settings button present',
  topBar.includes('data-ui="header-settings"') &&
  topBar.includes('onClick={onOpenSettings}'));

// --- Raw perf numbers gated ---
const section = perf.slice(perf.indexOf('export function PerfSection'),
  perf.indexOf('export function FpsChip'));
check('perf section takes developerMode gate',
  section.includes('developerMode'));
check('player face shows plain smoothness band',
  section.includes('سلاسة اللعب') && section.includes('fpsBandLabel(fps)'));
check('raw counters only behind developer gate',
  /developerMode && \([\s\S]*freezesOver100Ms/.test(section) &&
  /developerMode && \([\s\S]*longTasks\.count/.test(section) &&
  /developerMode && \([\s\S]*presentedFps/.test(section));
check('no raw fps number beside player label',
  !section.includes("{typeof fps === 'number' ? fps : '—'} · {fpsBandLabel(fps)}"));
check('quality + overlay + export kept for player',
  section.includes('جودة الرسوم') &&
  section.includes('إظهار الأداء أثناء اللعب') &&
  section.includes('حفظ قياس الأداء'));
check('settings passes developer gate through',
  modals.includes('developerMode={developerMode}') &&
  app.includes('developerMode={isDeveloperModeActive}'));
// In-play overlay: raw English pacing line only for developer.
const overlay = perf.slice(perf.indexOf('export function PerfOverlayChip'));
check('overlay raw pacing gated by developerMode',
  overlay.includes('developerMode') &&
  /developerMode && pacing/.test(overlay));
check('overlay player face plain band, raw number developer-only',
  overlay.includes('سلاسة اللعب') &&
  /developerMode && typeof fps === 'number'\s*\? `سرعة \$\{fps\}/.test(overlay) &&
  overlay.indexOf('developerMode && (') <
    overlay.indexOf("{typeof fps === 'number' ? fps : '…'}"));
check('app passes gate to overlay',
  app.includes('<PerfOverlayChip developerMode={isDeveloperModeActive} />'));

// --- New-game line under 12 words ---
check('new game line shortened under 12 words',
  strings.includes('هيتحذف تقدمك المحفوظ، وتبدأ من جديد\\nبـ750 ذهب.') &&
  !strings.includes('سيؤدي هذا إلى حذف تقدمك المحفوظ'));
for (const line of [
  'هيتحذف تقدمك المحفوظ، وتبدأ من جديد بـ750 ذهب.',
  'سلاسة اللعب',
  'إعدادات',
]) {
  check(`under 12 words: ${line}`, line.split(/\s+/).length < 12);
}
const v = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1028', v >= 1028, GAME_VERSION);
console.log(`\n==== V3.1028 PHONE SETTINGS + PERF RAW NUMBERS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
