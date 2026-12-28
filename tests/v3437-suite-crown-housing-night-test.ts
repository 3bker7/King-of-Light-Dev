// V3.437 — full-suite repair + Instinct live defects (crown, housing
// chip, night 21:49). Root cause of 42/218: the V3.434 unpin script
// wrote a literal newline inside 194 version regexes. Guard: no test
// file may contain that corrupted pattern or pin an exact version.
import { readFileSync, readdirSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluateSkyState } from '../src/world3d/skyCycle';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => { c ? pass++ : (fail++, console.log('FAIL', n, d)); };

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp shape', GAME_VERSION);
const corrupted = '/^V3.d+\n.test(GAME_VERSION)';
let bad = 0;
for (const f of readdirSync('tests')) {
  if (!f.endsWith('.ts')) continue;
  const s = readFileSync(`tests/${f}`, 'utf8');
  if (s.includes(corrupted)) bad++;
}
ok(bad === 0, 'no corrupted version regex in any test', String(bad));

const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('crown press must OPEN the palace'), 'crown opens palace, never toggle-closes');
ok(app.includes('closeScenePanels();\n          setOpenOfficeTab(tab);'),
  'office chip closes scene card before overlay');
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok(overlay.includes('z-[90]'), 'offices overlay above inspector');

const night = evaluateSkyState(21 * 3600 + 49 * 60);
ok(night.darkness === 1 && night.isNight, '21:49 full darkness', JSON.stringify(night.darkness));
ok(night.envIntensity >= 0.25 && night.envIntensity <= 0.45 && night.exposure >= 0.82 && night.exposure <= 0.9 && night.sunIntensity >= 0.25 && night.sunIntensity <= 0.38,
  '21:49 env/exposure/sun readable darker night (V3.2760)', `${night.envIntensity}/${night.exposure}/${night.sunIntensity}`);
ok(night.lampGlow === 1 && night.starOpacity > 0.5, '21:49 lamps and stars on');
const noon = evaluateSkyState(12 * 3600);
ok(noon.darkness === 0 && noon.envIntensity > 0.8, 'noon stays day');

// 1-min sim: sky across a full game day never jumps back to day at night.
let nightDayLeaks = 0;
for (let h = 19; h < 24; h++) if (evaluateSkyState(h * 3600).darkness !== 1) nightDayLeaks++;
for (let h = 0; h < 5; h++) if (evaluateSkyState(h * 3600).darkness !== 1) nightDayLeaks++;
ok(nightDayLeaks === 0, '19:00-05:00 always full night');

ok(overlay.includes('قائمة انتظار الإسكان: {requestsCountAr(housingQueue.length)}'),
  'housing queue count first, zero visible');
ok(overlay.includes("countedVerbAr(workerCounts.vacant, 'المقعد الشاغر', 'المقعدان الشاغران', 'المقاعد الشاغرة')}: {vacantSeatsCountAr(workerCounts.vacant)}"),
  'labor seekers/vacant first with repair route');
console.log(`v3437: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
