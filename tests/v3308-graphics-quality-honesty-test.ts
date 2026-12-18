// V3.313 — graphics quality honesty: the player view is derived
// from the same tier table the renderer reads. Auto/manual, what
// each tier really does, phone start, and the floor (nothing
// deleted, gameplay/economy untouched, shadows at every tier)
// are declared plainly in Settings and the speed chip menu.
// No numbers or quality logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  graphicsQualityView,
  qualityTierSettings,
  initialTierForDevice,
} from '../src/game/qualityGovernor';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

const auto = graphicsQualityView('auto', 1);
ok(auto.manual === false, 'auto is not manual');
ok(auto.linesAr.join(' ').includes('ينزل درجة إن استمر البطء'), 'auto needs sustained slowness, declared');
ok(auto.linesAr.join(' ').includes('كل المؤثرات شغالة'), 'medium keeps every ornament, declared');

const low = graphicsQualityView('low', 2);
ok(low.manual === true, 'manual low is pinned');
const lowText = low.linesAr.join(' ');
ok(lowText.includes('ثابتة على اختيارك'), 'manual pin declared');
ok(lowText.includes('المنخفض: يوقف أشعة الشمس') && lowText.includes('الظلال أخف — لكنها موجودة'), 'low stops ornaments, shadows remain');
const s2 = qualityTierSettings(2);
ok(!s2.godRays && !s2.weather && s2.shadowMapSize > 0, 'low table really stops ornaments, keeps shadows');

const high = graphicsQualityView('high', 0);
ok(high.linesAr.join(' ').includes('بأعلى وضوح'), 'high shadows declared');
for (const v of [auto, low, high]) {
  const t = v.linesAr.join(' ');
  ok(t.includes('لا درجة تحذف مباني أو سكانًا أو خامات'), 'floor: nothing deleted');
  ok(t.includes('لا درجة تلمس اللعب أو الاقتصاد'), 'floor: gameplay/economy untouched');
  ok(t.includes('الضعيف منخفضًا'), 'weak phone start declared');
}
ok(initialTierForDevice({ coarsePointer: true, hardwareConcurrency: 4 }) === 2, 'weak phone really starts low');
ok(initialTierForDevice({ coarsePointer: true, hardwareConcurrency: 8, deviceMemoryGb: 8 }) === 1, 'ordinary phone starts medium');
ok(initialTierForDevice({}) === 0, 'desktop starts high');

const perf = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
ok(perf.includes('graphicsQualityView(qualityMode, effectiveTier)'), 'settings and chip read the one view');
ok(!perf.includes('تلقائي ينزل درجة إذا بطأ الهاتف'), 'old partial explanation replaced');

console.log(`v3308 graphics quality honesty: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
