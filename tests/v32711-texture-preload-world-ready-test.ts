// V3.2711 — defer texture preloads to
// world-ready so ~301KB of low-priority images stop competing
// with the lazy world chunk before the save+world gate. The
// engine loads the same textures itself during construction;
// tex units stay honest (settle only on real load/cap/final
// failure) and their start stamp moves with the real start.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

const entry = readFileSync(
  new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
const boot = readFileSync(
  new URL('../src/components/bootMilestone.ts', import.meta.url), 'utf8');

// The three preload calls live only inside startPreloads.
const startAt = entry.indexOf('const startPreloads = () => {');
ok(startAt > 0, 'startPreloads exists');
for (const src of ['ground-atlas.jpg', 'terrain-patterns.jpg', 'water-flow.jpg']) {
  const at = entry.indexOf(src);
  ok(at > startAt, `${src} preload starts only inside startPreloads`);
  ok(entry.indexOf(src, at + 1) === -1, `${src} preloaded exactly once in source`);
}

// Once-guard + already-ready immediate + both events, once each.
ok(entry.includes('if (preloadsStarted || cancelled) return;'),
  'startPreloads is once-guarded and cancelled-safe');
ok(entry.includes('window.__noorWorldReady || window.__noorWorldError'),
  'already-ready/error starts immediately');
ok(entry.includes("addEventListener('noor:world-ready', startPreloads, { once: true })"),
  'world-ready listener once');
ok(entry.includes("addEventListener('noor:world-error', startPreloads, { once: true })"),
  'world-error listener once (units never hang on WebGL failure)');
ok(entry.includes("removeEventListener('noor:world-ready', startPreloads)"),
  'cleanup removes world-ready listener');
ok(entry.includes("removeEventListener('noor:world-error', startPreloads)"),
  'cleanup removes world-error listener');

// Start stamp moves with the real start: recordBootUnitStart is
// inside the preload helper, not at effect mount.
const preloadFn = entry.indexOf('const preload = (id: string, src: string) => {');
ok(preloadFn > 0 && entry.indexOf('recordBootUnitStart(id);', preloadFn) > preloadFn,
  'tex start stamp recorded at real preload start');

// tex units are not in the essential gate (save+world only).
ok(boot.includes("ESSENTIAL_BOOT_STEPS: BootStepId[] = ['save', 'world']"),
  'essential gate is save+world only, tex excluded');

console.log(`v32711 texture preload world-ready: ${checks}/${checks}`);
