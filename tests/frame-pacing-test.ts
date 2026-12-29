// Preventive gate: frame-time truth, not FPS alone (Redmi 13).
import { FramePacingRecorder, planSimulationSteps } from '../src/game/framePacing';
let fail = 0;
const check = (n: string, ok: boolean) => { console.log(`${ok?'PASS':'FAIL'} ${n}`); if(!ok) fail++; };
const r = new FramePacingRecorder();
for (let i=0;i<95;i++) r.record(16, 6, 8);
for (let i=0;i<5;i++) r.record(80, 50, 20);
const s = r.stats();
check('p50 is the typical frame', s.p50Ms === 16);
check('p95/p99/worst expose jank FPS hides', s.p95Ms >= 16 && s.p99Ms === 80 && s.worstMs === 80);
check('over-budget counts', s.over167 === 5 && s.over333 === 5 && s.over50 === 5);
check('sim/render/unattributed split sums to avg', Math.abs(s.simAvgMs + s.renderAvgMs + s.unattributedAvgMs - s.avgMs) < 0.2);
check('presented fps counts frames presented in the last second', s.presentedFps >= 40 && s.presentedFps <= 46);
check('1% low exposes long frames', s.onePercentLowFps === Math.round(1000 / s.p99Ms) && s.onePercentLowFps < s.presentedFps);
const steps = planSimulationSteps(0.09);
check('dt 90ms preserved in one step, no slow-motion clamp, no extra sim CPU', steps.length===1 && Math.abs(steps[0]-0.09)<1e-9);
check('dt spike capped at 100ms, no spiral', Math.abs(planSimulationSteps(2).reduce((a,b)=>a+b,0)-0.1)<1e-9);
check('bad dt safe', planSimulationSteps(Number.NaN).length === 1);
import { framePacingDisplayEqual } from '../src/game/framePacing';
check('unchanged pacing display equal (no UI rewrite)', framePacingDisplayEqual(s, { ...s }));
check('changed p95 not equal', !framePacingDisplayEqual(s, { ...s, p95Ms: s.p95Ms + 1 }));
console.log(fail ? `${fail} FAILURES` : 'ALL PASS'); if (fail) process.exit(1);
// Triple-agreement lag gate: draw calls + long tasks in evidence,
// and ONE FPS source (engine presented frames) in display+governor.
const r2 = new FramePacingRecorder();
r2.record(33, 10, 15, 656); r2.record(16, 5, 8, 640);
r2.recordLongTask(120); r2.recordLongTask(60); r2.recordLongTask(Number.NaN);
const s2 = r2.stats();
check('draw calls from last presented frame', s2.drawCalls === 640);
check('long tasks counted with worst', s2.longTaskCount === 2 && s2.longTaskWorstMs === 120);
import { readFileSync } from 'node:fs';
const appSrc = readFileSync('src/App.tsx', 'utf8');
const perfSrc = readFileSync('src/components/perf.tsx', 'utf8');
check('no separate rAF FPS sampler in App governor', !appSrc.includes('createFpsSampler'));
check('no separate rAF FPS sampler in perf display', !perfSrc.includes('createFpsSampler'));
check('governor feeds frame-time percentiles, not FPS', appSrc.includes('governor.feedFrameTime(stats,'));
console.log(fail ? `${fail} FAILURES (triple)` : 'TRIPLE ALL PASS');
if (fail) process.exit(1);
