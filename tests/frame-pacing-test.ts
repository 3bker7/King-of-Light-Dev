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
check('sim/render/rest split sums to avg', Math.abs(s.simAvgMs + s.renderAvgMs + s.restAvgMs - s.avgMs) < 0.2);
check('presented fps from avg frame time', s.presentedFps === Math.round(1000 / s.avgMs));
const steps = planSimulationSteps(0.09);
check('dt 90ms preserved in substeps, no slow-motion clamp', Math.abs(steps.reduce((a,b)=>a+b,0)-0.09)<1e-9 && steps.every(d=>d<=1/30+1e-9));
check('dt spike capped at 100ms, no spiral', Math.abs(planSimulationSteps(2).reduce((a,b)=>a+b,0)-0.1)<1e-9);
check('bad dt safe', planSimulationSteps(Number.NaN).length === 1);
console.log(fail ? `${fail} FAILURES` : 'ALL PASS'); if (fail) process.exit(1);
