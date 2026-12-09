// Preventive gate: a push is not live until the live page references
// the bundle built from it (Cloudflare stale-bundle incident, twice).
// @ts-ignore plain .mjs gate script
import { extractBundles, entryBundle, bundlesMatch, bundleChanged } from '../scripts/check-live-bundle.mjs';
let fail = 0;
const check = (n: string, ok: boolean) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${n}`); if (!ok) fail++; };

const built = '<script type="module" src="/assets/index-D4gn8jDv.js"></script>';
const staleLive = '<script type="module" src="/assets/index-DfJqOBz_.js"></script>';
const freshLive = '<link rel="modulepreload" href="/assets/WorldCanvas-abc.js">' + built;

check('entry bundle extracted from built index', entryBundle(built) === 'assets/index-D4gn8jDv.js');
check('all live bundles listed', extractBundles(freshLive).length === 2);
check('stale live bundle does NOT match expected (gate must fail)', !bundlesMatch('assets/index-D4gn8jDv.js', staleLive));
check('propagated live bundle matches expected', bundlesMatch('assets/index-D4gn8jDv.js', freshLive));
check('missing expected never matches', !bundlesMatch(null, freshLive));
check('empty live page never matches', !bundlesMatch('assets/index-D4gn8jDv.js', '<html></html>'));
// Automatic post-push mode: baseline captured before push, live must move.
check('unchanged live bundle after push does NOT pass auto check', !bundleChanged('assets/index-DfJqOBz_.js', staleLive));
check('changed live bundle after push passes auto check', bundleChanged('assets/index-DfJqOBz_.js', freshLive));
check('missing baseline never passes auto check', !bundleChanged(null, freshLive));
check('empty live page never passes auto check', !bundleChanged('assets/index-DfJqOBz_.js', '<html></html>'));
console.log(fail ? `${fail} FAILURES` : 'ALL PASS'); if (fail) process.exit(1);
