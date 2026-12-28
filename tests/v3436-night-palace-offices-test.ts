// V3.436 Instinct: 19:44/20:09 full day live; crown summary had
// no housing/labor offices. Night IBL/exposure cut; offices in
// kingdom summary; bridge demolish button still wired.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluateSkyState } from '../src/world3d/skyCycle';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

for (const t of [19 * 3600 + 44 * 60, 20 * 3600 + 9 * 60, 4 * 3600 + 18 * 60]) {
  const sky = evaluateSkyState(t);
  ok(sky.darkness === 1 && sky.isNight, `darkness full at ${t}`);
  ok(sky.envIntensity >= 0.25 && sky.envIntensity <= 0.45, `night IBL readable at ${t} (${sky.envIntensity})`);
  ok(sky.exposure >= 0.82 && sky.exposure <= 0.9 && sky.sunIntensity >= 0.25 && sky.sunIntensity <= 0.38 && sky.hemiIntensity >= 0.22 && sky.hemiIntensity <= 0.34,
    `night light readable darker band at ${t} (V3.2759)`);
  ok(sky.starOpacity > 0.5 && sky.lampGlow === 1, `stars+lamps at ${t}`);
}
const noon = evaluateSkyState(12 * 3600);
ok(noon.darkness === 0 && noon.envIntensity > 0.7, 'noon stays day');

const insp = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(insp.includes('دواوين قصر الشعب') && insp.includes("onOpenOffice('housing')") && insp.includes("onOpenOffice('labor')"),
  'kingdom summary reaches housing/labor offices');
ok(insp.includes('اهدم الكوبري'), 'bridge demolish button present');
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
ok((dock.match(/aria-pressed=\{kingdomOpen\}/g) ?? []).length === 2, 'crown pressed state both docks');

console.log(`v3436-night-palace-offices: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
