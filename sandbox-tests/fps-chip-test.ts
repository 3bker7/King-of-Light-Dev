// Noor Al-Shaab — header FPS chip probe.
// Owner addition (2026-12-06 11:37) to the dynamic-quality adoption:
// a small square chip IN THE HEADER showing the live FPS number, and
// tapping it opens the quality choices wired to the governor's manual
// override — the same override the Settings «الأداء» control sets.
//   C1 the chip's number is the sampler's value on the ~1s display
//      cadence: samples fire once per window, NEVER per frame, and
//      latestFps (what the chip renders) equals the sampled FPS.
//   C2 the sampler makes ZERO network calls (local measurement only —
//      the Ping lesson: nothing may spend shared quota).
//   C3 the chip exists in the header: TopBar renders FpsChip and
//      perf.tsx exports it.
//   C4 the chip's menu offers exactly the four quality choices
//      (تلقائي / عالي / متوسط / منخفض) via QUALITY_MODE_NAMES_AR.
//   C5 ONE source of truth: App passes the SAME handleQualityModeChange
//      to TopBar (chip) and to the Settings modal, and the persisted
//      key `noor:quality-mode` is written in exactly ONE place in the
//      whole client (that handler) — the two controls cannot disagree.
//   C6 choosing a mode in the chip lands on the governor's own setter:
//      setMode('low') pins tier 2 (منخفض), setMode('high') pins tier 0,
//      setMode('auto') resumes automatic stepping — the exact calls
//      handleQualityModeChange makes.
//   C7 panel exclusivity wiring: TopBar closes the FPS menu when the
//      speed menu or the clock tip opens, and closes those when the
//      FPS menu opens (source-level, same pattern as the speed menu).
// Run: bun sandbox-tests/fps-chip-test.ts
// (Exit 0 = all pass, 1 = any fail. On pristine main there is no chip:
// C3–C5 and C7 fail there — failing-first by construction.)
import { readFileSync } from 'node:fs';
import type { QualityMode } from '../src/game/qualityGovernor';

// The sampler/governor modules are created by the dynamic-quality
// adoption itself; on pristine main they do not exist. Fall back to
// nulls so every check FAILS on values instead of crashing on import
// (the dynamic-quality probe's failing-first pattern).
let createFpsSampler: typeof import('../src/game/fpsSampler').createFpsSampler | null =
  null;
let QUALITY_MODE_NAMES_AR: typeof import('../src/game/qualityGovernor').QUALITY_MODE_NAMES_AR | null =
  null;
let createQualityGovernor: typeof import('../src/game/qualityGovernor').createQualityGovernor | null =
  null;
let tierForMode: typeof import('../src/game/qualityGovernor').tierForMode | null =
  null;
try {
  ({ createFpsSampler } = await import('../src/game/fpsSampler'));
  const gov = await import('../src/game/qualityGovernor');
  QUALITY_MODE_NAMES_AR = gov.QUALITY_MODE_NAMES_AR;
  createQualityGovernor = gov.createQualityGovernor;
  tierForMode = gov.tierForMode;
} catch {
  // Pristine main: modules absent — the checks below fail on values.
}

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const src = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');

// ---- C1: sampler cadence — one sample per ~1s window, not per frame.
if (!createFpsSampler) {
  check('C1a samples fire once per window, not per frame', false, 'fpsSampler module absent');
  check('C1b sampled FPS is the real frame cadence (~60)', false, 'fpsSampler module absent');
  check('C1c latestFps (the value the chip renders) equals the last sample', false, 'fpsSampler module absent');
} else {
  const pending: Array<(t: number) => void> = [];
  const samples: number[] = [];
  const sampler = createFpsSampler!({
    windowMs: 1000,
    onSample: (s) => samples.push(s.fps),
    now: () => 0,
    requestFrame: (cb) => {
      pending.push(cb);
      return 1;
    },
    cancelFrame: () => {},
  });
  sampler.start();
  // Drive 180 frames at 60fps cadence = 3 simulated seconds.
  let framesDriven = 0;
  for (let t = 16.7; t <= 3001; t += 16.7) {
    const cb = pending.shift();
    if (cb) cb(t);
    framesDriven += 1;
  }
  sampler.stop();
  check(
    'C1a samples fire once per window, not per frame',
    samples.length >= 2 && samples.length <= 4 && framesDriven > 150,
    `samples=${samples.length} frames=${framesDriven}`
  );
  check(
    'C1b sampled FPS is the real frame cadence (~60)',
    samples.every((f) => f >= 55 && f <= 65),
    `samples=${samples.join(',')}`
  );
  check(
    'C1c latestFps (the value the chip renders) equals the last sample',
    sampler.latestFps === samples[samples.length - 1],
    `latest=${sampler.latestFps} last=${samples[samples.length - 1]}`
  );
}

// ---- C2: zero network while sampling.
if (!createFpsSampler) {
  check('C2 sampler makes zero network calls and names no network API', false, 'fpsSampler module absent');
} else {
  const g = globalThis as Record<string, unknown>;
  const saved = {
    fetch: g.fetch,
    XMLHttpRequest: g.XMLHttpRequest,
    WebSocket: g.WebSocket,
  };
  let netCalls = 0;
  g.fetch = () => {
    netCalls += 1;
    throw new Error('network forbidden in the FPS sampler');
  };
  g.XMLHttpRequest = class {
    constructor() {
      netCalls += 1;
    }
  };
  g.WebSocket = class {
    constructor() {
      netCalls += 1;
    }
  };
  const pending: Array<(t: number) => void> = [];
  const sampler = createFpsSampler!({
    windowMs: 500,
    now: () => 0,
    requestFrame: (cb) => {
      pending.push(cb);
      return 1;
    },
    cancelFrame: () => {},
  });
  sampler.start();
  for (let t = 16.7; t <= 2000; t += 16.7) {
    const cb = pending.shift();
    if (cb) cb(t);
  }
  sampler.stop();
  g.fetch = saved.fetch;
  g.XMLHttpRequest = saved.XMLHttpRequest;
  g.WebSocket = saved.WebSocket;
  const samplerSource = src('../src/game/fpsSampler.ts');
  check(
    'C2 sampler makes zero network calls and names no network API',
    netCalls === 0 &&
      !/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(samplerSource),
    `netCalls=${netCalls}`
  );
}

// ---- C3–C5, C7: source-level wiring (repo fence style).
const perfSource = src('../src/components/perf.tsx');
const topBarSource = src('../src/components/TopBar.tsx');
const appSource = src('../src/App.tsx');

check(
  'C3a perf.tsx exports the FpsChip component',
  /export function FpsChip\(/.test(perfSource)
);
check(
  'C3b TopBar (the header) renders the FpsChip',
  topBarSource.includes('<FpsChip') &&
    topBarSource.includes("from './perf'")
);
check(
  'C4 the chip menu lists the four modes via QUALITY_MODE_NAMES_AR',
  perfSource.includes("const modes: QualityMode[] = ['auto', 'high', 'medium', 'low']") &&
    perfSource.includes('QUALITY_MODE_NAMES_AR[mode]') &&
    QUALITY_MODE_NAMES_AR?.auto === 'تلقائي' &&
    QUALITY_MODE_NAMES_AR?.high === 'عالي' &&
    QUALITY_MODE_NAMES_AR?.medium === 'متوسط' &&
    QUALITY_MODE_NAMES_AR?.low === 'منخفض'
);
check(
  'C5a App passes the SAME handler to TopBar and to Settings',
  (appSource.match(/onQualityModeChange=\{handleQualityModeChange\}/g) ?? [])
    .length === 2,
  `count=${(appSource.match(/onQualityModeChange=\{handleQualityModeChange\}/g) ?? []).length}`
);
{
  const allClient =
    perfSource + topBarSource + appSource + src('../src/components/Modals.tsx');
  const writes = allClient.match(/localStorage\.setItem\('noor:quality-mode'/g) ?? [];
  check(
    'C5b `noor:quality-mode` is persisted in exactly one place',
    writes.length === 1,
    `writes=${writes.length}`
  );
  check(
    'C5c TopBar forwards App state into the chip (fps/mode/tier props)',
    topBarSource.includes('fps={fps ?? null}') &&
      topBarSource.includes('qualityMode={qualityMode}') &&
      topBarSource.includes('onQualityModeChange={onQualityModeChange}')
  );
}

// ---- C6: the chip's choice lands on the governor's own setter.
if (!createQualityGovernor || !tierForMode) {
  check('C6 setMode pins the manual tiers the Settings control also sets', false, 'qualityGovernor module absent');
} else {
  const changes: number[] = [];
  const governor = createQualityGovernor({
    mode: 'auto',
    onTierChange: (t) => changes.push(t),
  });
  governor.setMode('low' as QualityMode);
  const lowTier = tierForMode('low');
  governor.setMode('high' as QualityMode);
  const highTier = tierForMode('high');
  check(
    'C6 setMode pins the manual tiers the Settings control also sets',
    lowTier === 2 && highTier === 0 && changes.includes(2) && changes.includes(0),
    `low=${lowTier} high=${highTier} changes=${changes.join(',')}`
  );
}

check(
  'C7 panel exclusivity: FPS menu and speed/clock menus close each other',
  topBarSource.includes('setFpsMenuOpen(false)') &&
    (topBarSource.match(/setFpsMenuOpen\(false\)/g) ?? []).length >= 2 &&
    topBarSource.includes('setSpeedMenuOpen(false)') &&
    topBarSource.includes('setClockTipOpen(false)')
);

console.log(
  `\n==== FPS CHIP RESULT: ${passed} passed, ${failed} failed ====`
);
process.exit(failed === 0 ? 0 : 1);
