// V3.923 — prayer times declared approximate kingdom times.
// Claim checked by execution: prayer times come from a fixed monthly
// Cairo table with Maghrib fixed at the game's 18:00 sunset — no
// daily astronomical calculation. The mosque face must declare the
// times are approximate kingdom times, not precise religious times.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import { createFreshGameState } from '../src/game/gameState';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import {
  getPrayerTimesForDay,
  PRAYER_TIMES_CAIRO,
} from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok(Number(GAME_VERSION.replace('V3.', '')) >= 923, `version at least V3.923 (${GAME_VERSION})`);

// Execution: fixed monthly table, Maghrib always at sunset 18:00,
// same times for every day inside one game month.
ok(PRAYER_TIMES_CAIRO.length === 12, 'twelve monthly table rows');
ok(CLOCK_CONSTANTS.SUNSET_MINUTE === 18 * 60, 'sunset fixed at 18:00');
for (const day of [1, 15, 30, 31, 200, 365]) {
  const times = getPrayerTimesForDay(day);
  const maghrib = times.find((t) => t.key === 'maghrib');
  ok(times.length === 5, `day ${day}: five prayers`);
  ok(maghrib?.minute === 1080, `day ${day}: Maghrib at 18:00`, maghrib);
}
const day1 = getPrayerTimesForDay(1).map((t) => t.minute).join(',');
const day30 = getPrayerTimesForDay(30).map((t) => t.minute).join(',');
ok(day1 === day30, 'same month, same times (no daily calculation)');

// Face: mosque view declares monthly times, Maghrib at sunset, and
// that these are approximate kingdom times, not precise religious ones.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosqueCube = fresh.cubes.find((c) => c.themeId === 'mosque')!;
ok(Boolean(mosqueCube), 'founding mosque exists');
const view = mosquePrayerSatisfactionExistenceView(fresh, mosqueCube.id, 0);
const text = view.linesAr.join('\n');
ok(text.includes('خمس صلوات بيوم المملكة'), 'face: five prayers a kingdom day');
ok(text.includes('بمواقيت شهرية معروفة'), 'face: monthly times declared');
ok(text.includes('المغرب عند الغروب'), 'face: Maghrib at sunset declared');
ok(
  text.includes('مواقيت مملكة تقريبية، مش شرعية دقيقة'),
  'face: approximate kingdom times, not precise religious times'
);
ok(!text.includes('مواقيت شرعية دقيقة للاستخدام'), 'face: no real-use precision promise');
for (const line of view.linesAr) {
  ok(words(line) < 12, `line under 12 words: ${line}`, words(line));
}

// Inspector renders the mosque view lines (the declaration reaches
// the player's face, not only the view object).
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url),
  'utf8'
);
ok(inspector.includes('mosqueView.linesAr.map'), 'inspector renders mosque lines');

if (failures > 0) {
  console.error(`v3923: ${failures} failure(s)`);
  process.exit(1);
}
console.log('v3923: all ok');
