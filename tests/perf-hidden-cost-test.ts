// Noor Al-Shaab — hidden-cost heaviness (احمد Redmi 13, 2026-12-09:
// live bundle published yet still heavy; publishing != performance).
// Run: bun tests/perf-hidden-cost-test.ts
// Guards: FPS/frame-pacing display state must not live in App
// (whole-tree rerender 2x/s = p95/worst hitches), vision bodies are
// pooled (no per-frame allocation), touch shadow redraw is throttled
// without touching quality/DPR/details.
import { readFileSync } from 'node:fs';
import { FramePacingRecorder } from '../src/game/framePacing';

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const app = readFileSync('src/App.tsx', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');

check('App holds no frame-pacing display state', !app.includes('setFramePacing'));
check('App holds no FPS display state', !app.includes('setQualityFps'));
check('perf chip subscribes itself', perf.includes('useFramePacing'));
check('TopBar samples FPS itself', top.includes('useFpsSampler(fpsProp === undefined)'));
check('shadow redraw cadence follows quality tier (1/2/3)',
  engine.includes('this.qualityFrameCount % this.qualityShadowUpdateEveryFrames === 0'));
check('vision bodies pooled (no per-frame push allocation)',
  people.includes('const bodies = this.visionBodies;') &&
  people.includes('sepBodies') && !people.includes('bodies.push({'));
check('quality/DPR untouched by this fix',
  !engine.includes('setPixelRatio(1)'));

// Frame-time truth: p95/p99/worst + sim/render/wait split.
const r = new FramePacingRecorder();
for (let i = 0; i < 100; i++) r.record(i < 95 ? 16 : 50, 4, 8);
const s = r.stats();
check('p95/p99/worst measured', s.p95Ms === 50 && s.worstMs === 50, JSON.stringify(s));
check('sim/render/wait split present',
  s.simAvgMs === 4 && s.renderAvgMs === 8 && s.unattributedAvgMs > 0, JSON.stringify(s));

console.log(`\nperf-hidden-cost: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
