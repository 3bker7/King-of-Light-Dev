// Owner Redmi 13/Brave 2026-12-10 09:21: buildings still invisible
// minutes after the touch-isolation deploy reached Cloudflare, and
// the scene was fog-washed. Two proven gaps: (1) the update guard
// only checked every 15 minutes / after a 5-minute hide, so an open
// tab could run a stale bundle long after a fix landed, with no
// visible build stamp to prove which bundle the device runs;
// (2) storm fog pulled near/far to 55/150 while the camera sits at
// distance 155, so the kingdom centre could be ~100% fog colour.
import { readFileSync } from 'node:fs';
import { getRunningBuildStamp } from '../src/game/updateGuard';
import { stormFogRange } from '../src/world3d/weather';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const guardSrcEarly = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
check('V3.2714: no periodic page fetch in update guard', !guardSrcEarly.includes('setInterval'));

const guardSrc = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
check('update guard checks once at startOnce (V3.2714)',
  /installUpdateGuard[\s\S]*void guard\.check\(allowReload\)/.test(guardSrc));
check('running build stamp getter exported for UI proof',
  typeof getRunningBuildStamp === 'function');

const perfSrc = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
check('perf section shows the plain version', perfSrc.includes('GAME_VERSION'));

// Owner 2026-12-10 09:30: version in small type at the bottom of the
// loading/entry screen, before entering, so published builds are
// identifiable without opening settings.
const entrySrc = readFileSync(
  new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
check('entry screen imports plain version',
  entrySrc.includes("from '../game/updateGuard'") &&
  entrySrc.includes('GAME_VERSION'));
check('entry screen shows small build stamp at bottom',
  /entry-build-stamp[^>]*bottom-/.test(entrySrc) &&
  entrySrc.includes('GAME_VERSION'));

const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
check('entry HTML revalidates at / and /index.html',
  headers.includes('/index.html') && headers.includes('must-revalidate'));

// Camera distance is 155 (WorldEngine CAM_DISTANCE): storm fog must
// never swallow the kingdom centre.
for (const k of [0, 0.5, 1]) {
  const r = stormFogRange(k, 178, 330);
  check(`storm fog k=${k} keeps centre readable (near>155)`, r.near > 155,
    `near=${r.near} far=${r.far}`);
  check(`storm fog k=${k} far beyond near`, r.far > r.near + 50,
    `near=${r.near} far=${r.far}`);
}
const calm = stormFogRange(0, 178, 330);
check('calm fog unchanged', calm.near === 178 && calm.far === 330);

console.log(`\ntouch-buildings-update: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
