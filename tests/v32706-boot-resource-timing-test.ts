// V3.2706: entry load jumped to 34094ms once (Instinct live
// V3.2703) while boot units could not name the resource holding
// window load. Diagnostic only, computed on demand: top 40
// completed by responseEnd, pending separate, query/hash/
// userinfo stripped always (auth iframe + Firestore channel
// URLs carry credentials there), absolute navigation timing.
// No gate/order/cap/player word change.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let checks = 0;
const ok = (cond: boolean, msg: string) => {
  assert.ok(cond, msg);
  checks += 1;
};

const boot = await import('../src/components/bootMilestone') as any;
ok(typeof boot.sanitizeBootResourceName === 'function',
  'resource name sanitizer exported');
ok(typeof boot.bootResourceTimingSnapshot === 'function',
  'resource timing snapshot exported');
ok(typeof boot.bootNavigationTimingSnapshot === 'function',
  'navigation timing snapshot exported');

const sanitize = boot.sanitizeBootResourceName as (n: string) => string;
ok(sanitize('https://king-of-light-5f457.firebaseapp.com/__/auth/iframe?apiKey=SECRET&appName=x#frag')
  === 'https://king-of-light-5f457.firebaseapp.com/__/auth/iframe',
  'auth iframe query and hash stripped');
ok(sanitize('https://user:pass@dev-elsh3b.pages.dev/assets/App-abc.js?v=1#x')
  === 'https://dev-elsh3b.pages.dev/assets/App-abc.js',
  'userinfo, query and hash stripped');
ok(sanitize('blob:https://dev-elsh3b.pages.dev/uuid?token=SECRET') === '',
  'blob entry dropped, never raw');
ok(sanitize('data:text/plain;base64,SECRET') === '',
  'data entry dropped, never raw');
ok(sanitize('') === '' && sanitize('not a url?apiKey=SECRET') === '',
  'empty/invalid names dropped');

const entries = Array.from({ length: 55 }, (_, i) => ({
  name: `https://dev-elsh3b.pages.dev/assets/chunk-${i}.js?token=SECRET${i}`,
  initiatorType: i % 2 ? 'script' : 'link',
  startTime: i * 10,
  responseEnd: 1000 + i * 100,
  duration: 50 + i,
  transferSize: 1000 + i,
  encodedBodySize: 900 + i,
  decodedBodySize: 2000 + i,
}));
entries.push({
  name: 'https://x.test/broken.js?apiKey=SECRET',
  initiatorType: 'script', startTime: Number.NaN,
  responseEnd: Number.POSITIVE_INFINITY, duration: -5,
  transferSize: Number.NaN, encodedBodySize: -1, decodedBodySize: 0,
} as any);
entries.push({
  name: 'https://x.test/holding-load.woff2?token=SECRET',
  initiatorType: 'css', startTime: 20, responseEnd: 0, duration: 0,
  transferSize: 0, encodedBodySize: 0, decodedBodySize: 0,
} as any);
const snap = boot.bootResourceTimingSnapshot(
  entries,
  {
    name: 'https://dev-elsh3b.pages.dev/?refresh=SECRET',
    type: 'navigate', redirectCount: 1, transferSize: 1234,
    fetchStart: 5, responseStart: 400, responseEnd: 900,
    domInteractive: 1500, domContentLoadedEventEnd: 2100,
    loadEventEnd: 34094,
  },
  1700000000000,
  35000,
);
ok(snap.capturedAtMs === 35000 && snap.timeOrigin === 1700000000000,
  'capture stamp and time origin kept once');
ok(snap.resources.length === 40,
  `top 40 completed only, got ${snap.resources.length}`);
ok(snap.resources[0].responseEnd === 6400
  && snap.resources[39].responseEnd === 2500,
  'completed sorted by latest responseEnd first');
ok(snap.resources.every((r: any) => !r.name.includes('SECRET')
  && !r.name.includes('?')),
  'no query survives in snapshot');
ok(snap.resources[0].name.endsWith('/chunk-54.js')
  && snap.resources[0].initiatorType === 'link',
  'latest resource named with initiator');
ok(snap.resources.every((r: any) => Number.isFinite(r.startTime)
  && Number.isFinite(r.duration) && r.duration >= 0
  && Number.isFinite(r.transferSize) && r.transferSize >= 0),
  'all numbers finite and non-negative');
ok(snap.pending.length === 1
  && snap.pending[0].name.endsWith('/holding-load.woff2')
  && snap.pending[0].initiatorType === 'css'
  && snap.pending[0].startTime === 20,
  'pending resource holding load named separately');
ok(snap.total === 57 && snap.saturated === false,
  'total counted, buffer not saturated');
const saturated = boot.bootResourceTimingSnapshot(
  Array.from({ length: 300 }, (_, i) => ({
    name: `https://x.test/${i}.js`, initiatorType: 'script',
    startTime: i, responseEnd: i + 1, duration: 1,
    transferSize: 0, encodedBodySize: 0, decodedBodySize: 0,
  })));
ok(saturated.total === 300 && saturated.saturated === true,
  'saturated flagged at buffer size');
ok(boot.bootResourceTimingSnapshot([]).resources.length === 0,
  'empty input stays empty');

ok(snap.navigation.name === 'https://dev-elsh3b.pages.dev/',
  'navigation name stripped');
ok(snap.navigation.type === 'navigate'
  && snap.navigation.redirectCount === 1
  && snap.navigation.transferSize === 1234,
  'navigation type/redirect/transfer kept');
ok(snap.navigation.loadEventEnd === 1700000034094
  && snap.navigation.domContentLoadedEventEnd === 1700000002100
  && snap.navigation.responseEnd === 1700000000900,
  'navigation stamps absolute');
const pendingNav = boot.bootNavigationTimingSnapshot(
  { name: 'https://x.test/', loadEventEnd: 0 }, 1700000000000);
ok(pendingNav.loadEventEnd === null,
  'zero navigation stamp stays null, never timeOrigin');
ok(boot.bootNavigationTimingSnapshot(null, 5) === null,
  'missing navigation entry stays null');

const src = readFileSync(
  new URL('../src/components/bootMilestone.ts', import.meta.url), 'utf8');
const block = src.slice(
  src.indexOf('V3.2706 Resource Timing diagnostic'),
  src.indexOf('export function awaitMilestone('));
ok(src.includes('__noorBootResourceSnapshot'),
  'on-demand snapshot exposed for live reading');
ok(src.includes("getEntriesByType('resource')"),
  'reads real Resource Timing entries');
ok(src.includes("getEntriesByType('navigation')"),
  'reads real Navigation Timing entry');
ok(src.includes('setResourceTimingBufferSize(300)'),
  'resource buffer raised once so late auth/world entries survive');
ok(!block.includes('PerformanceObserver'),
  'no observer overhead during entry');
ok(!block.includes('localStorage') && !block.includes('sendBeacon')
  && !block.includes('fetch('),
  'diagnostic attempt-memory only, never persisted or sent');
ok(src.includes('fonts: 1200') && src.includes('auth: 2500'),
  'boot caps unchanged');

console.log(`v32706-boot-resource-timing ${checks}/${checks}`);
