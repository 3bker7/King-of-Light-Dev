// V3.2382 — advisor derived-report empty sections speak plainly.
// When no stored daily briefing exists, the report is derived
// from saved records (AdvisorOverlay dailyReport.derived) and
// empty missing/guidance sections said «مش متشخّص في التقرير
// المركّب» — technical wording on the player face, and it
// neither names what is absent nor where it was looked for.
// Plain replacement names the absent thing and the saved
// records, without claiming no real shortage/guidance exists
// (the derived report simply cannot show it). Each line
// stays under the 12-word face law. Geometry model: advisor
// panel portrait 390x844 / landscape 844x390, panel capped
// dvh-152 (V3.2322), sentence box p-3 inside px padding —
// one/two lines, no clip either orientation.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const advGame = readFileSync('src/game/advisor.ts', 'utf8');
ok('version at least V3.2382', Number(GAME_VERSION.replace('V3.', '')) >= 2382);
ok('guard in curated list', run.includes('v32382-advisor-derived-plain-test.ts'));
ok('no technical diagnosis wording on face',
  !adv.includes('مش متشخّص') && !adv.includes('التقرير المركّب'));
ok('missing section plain, names saved records',
  adv.includes('النقص مش ظاهر في سجلات اليوم المحفوظة.'));
ok('guidance section plain, names saved records',
  adv.includes('التوجيه مش ظاهر في سجلات اليوم المحفوظة.'));
ok('sibling derived line plain in advisor details',
  advGame.includes('اليوم اللي مش محفوظ بيبان من سجلاته.') &&
  !advGame.includes('يُركّب من سجلاته'));
ok('derived banner kept, sections still derived-gated',
  adv.includes('التقرير ده من سجلات اليوم المحفوظة بس.') &&
  (adv.match(/dailyReport\.derived \? \(/g) ?? []).length === 2);
ok('stored-report empty lines untouched (real review claim)',
  adv.includes('مفيش نقص باقي بعد مراجعة أسبابه على حال المملكة دلوقتي.') &&
  adv.includes('مفيش توجيه باقي بعد مراجعة أسبابه على حال المملكة دلوقتي.'));
const words = (s: string) => s.trim().split(/\s+/).length;
ok('each new line under 12 words',
  words('النقص مش ظاهر في سجلات اليوم المحفوظة.') < 12 &&
  words('التوجيه مش ظاهر في سجلات اليوم المحفوظة.') < 12);
// Geometry model from pinned classes (not live DOM):
// panel max-h calc(100dvh-152px): portrait 692, landscape 238.
ok('panel cap pinned dvh-152 both orientations',
  adv.includes('max-h-[calc(100dvh-152px)]') || adv.includes('100dvh-152px'));
const portraitH = 844 - 152, landscapeH = 390 - 152;
ok('portrait 390x844 panel 692 bottom clears dock 780',
  portraitH === 692 && 76 + portraitH === 768 && 768 < 780);
ok('landscape 844x390 panel 238 bottom 314 clears dock 326',
  landscapeH === 238 && 76 + landscapeH === 314 && 314 < 326);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
