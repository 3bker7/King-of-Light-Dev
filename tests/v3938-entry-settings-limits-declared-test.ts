// V3.938 — entry + settings claims verified by execution:
// loading percent counts only genuinely settled units (failed or
// timed-out units never raise it, 100 only when all settled);
// story photos are 21/30 real files with a drawn fallback, never
// promised complete; settings declare guest save is device-only
// and sound is one mute over generated effects. Face defect: the
// FPS chip joined graphics lines [0] and [2] into one visual
// segment reaching 12 words (auto + low) — each line must render
// as its own block.
import { existsSync, readFileSync } from 'node:fs';
import { BOOT_UNITS, entryProgressDetail } from '../src/components/bootMilestone';
import { LORE_PART_SLIDES } from '../src/game/loreChapter1';
import { graphicsQualityView, type QualityMode, type QualityTier } from '../src/game/qualityGovernor';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

// Entry percent: settled units only, never a timer or fake 100.
const none = entryProgressDetail({});
check('entry percent starts at 0', none.percent === 0 && none.doneUnits === 0);
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
check('entry percent 100 only when every unit settled',
  entryProgressDetail(all).percent === 100);
const oneFailed = entryProgressDetail(all, [BOOT_UNITS[0].id]);
check('failed unit never counted done or raises percent',
  oneFailed.doneUnits === BOOT_UNITS.length - 1 && oneFailed.percent < 100,
  JSON.stringify(oneFailed));
const oneTimedOut = entryProgressDetail(all, [], [BOOT_UNITS[1].id]);
check('timed-out unit never counted done or raises percent',
  oneTimedOut.doneUnits === BOOT_UNITS.length - 1 && oneTimedOut.percent < 100,
  JSON.stringify(oneTimedOut));
const half = entryProgressDetail(
  Object.fromEntries(BOOT_UNITS.slice(0, 7).map((u) => [u.id, true])));
check('entry percent is exact floor of settled units',
  half.percent === Math.floor((7 / BOOT_UNITS.length) * 100),
  JSON.stringify(half));

// Story photos: count real files against all slides; fallback drawn.
const slides = Object.values(LORE_PART_SLIDES).flat();
const photos = slides.filter((s) => existsSync(`public/lore/${s.id}.webp`));
check('story slides total 30', slides.length === 30, String(slides.length));
check('story real photos are 21 of 30', photos.length === 21,
  `${photos.length}/${slides.length}`);
const loreSrc = readFileSync('src/components/LoreSlides.tsx', 'utf8');
check('missing story photo falls back to drawn scene, not broken image',
  loreSrc.includes('if (failed) return <Scene kind={slide.scene} />'));
check('story face never promises complete photos',
  !/كل الصور|صور كاملة|اكتملت الصور/.test(loreSrc));

// Settings: guest save device-only, sound limits declared.
const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: false,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
const guestText = guest.linesAr.join('\n');
check('settings declare guest has no cloud copy',
  guestText.includes('دخلت بلا حساب') &&
  guestText.includes('الحفظ على هذا الجهاز فقط') &&
  guestText.includes('لا نسخة في حسابك لجهاز آخر'));
check('settings declare sound is generated effects, one mute, no music',
  guestText.includes('نغمات قصيرة مولّدة داخل اللعبة') &&
  guestText.includes('لا موسيقى خلفية') &&
  guestText.includes('لا مستوى منفصل للموسيقى والمؤثرات'));
check('settings declare graphics choice is device-only',
  guestText.includes('اختيار الرسوم محفوظ على هذا الجهاز فقط'));
check('settings lines under 12 words',
  guest.linesAr.every((l) => words(l) < 12),
  guest.linesAr.filter((l) => words(l) >= 12).join(' | '));

// FPS chip graphics lines: each line its own block, no joined segment.
const modes: QualityMode[] = ['auto', 'high', 'medium', 'low'];
const tiers: QualityTier[] = [0, 1, 2];
let joinedWorst = 0;
for (const m of modes) for (const t of tiers) {
  const lines = graphicsQualityView(m, t).linesAr;
  joinedWorst = Math.max(joinedWorst, words(`${lines[0]} ${lines[2]}`));
  check(`graphics lines under 12 words ${m}/${t}`,
    lines.every((l) => words(l) < 12), lines.join(' | '));
}
check('joined FPS-chip segment would reach 12 words (defect is real)',
  joinedWorst >= 12, String(joinedWorst));
const perfSrc = readFileSync('src/components/perf.tsx', 'utf8');
check('FPS chip does not join graphics lines into one segment',
  !perfSrc.includes("linesAr[0]}{' '}"));
check('FPS chip renders each graphics line as its own block',
  perfSrc.includes('<span className="block">{graphicsQualityView(qualityMode, effectiveTier).linesAr[0]}</span>') &&
  perfSrc.includes('<span className="block">{graphicsQualityView(qualityMode, effectiveTier).linesAr[2]}</span>'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 938, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3938 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
