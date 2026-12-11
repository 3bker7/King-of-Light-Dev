// V3.14: احمد «ليه ماعملتش زر الرفريش عشان فيه ناس متعرفش زر رفريش»
// — a big visible «ريفريش» button from the FIRST moment on EVERY
// loading screen (boot fallback + both React loading states), not
// only after a timeout, and it must actually reload the page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(GAME_VERSION === 'V3.14', `V3.14 got ${GAME_VERSION}`);

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// Boot fallback: static button in the HTML itself (first moment, no timer).
const bootBlock = index.slice(index.indexOf('id="boot-fallback"'), index.indexOf('</script>'));
ok(/<button[^>]*id="boot-refresh"[^>]*>/.test(bootBlock), 'static refresh button in boot fallback HTML');
ok(bootBlock.includes('ريفريش'), 'boot button labelled ريفريش');
// Big + clear: large font and generous padding.
ok(/boot-refresh[^>]*font-size:(1[89]|2\d)px/.test(bootBlock), 'boot button big font');
ok(/boot-refresh[^>]*padding:(1[2-9]|[2-9]\d)px/.test(bootBlock), 'boot button generous padding');
// Wired immediately (not inside the 6s timeout) and reloads.
const watchdog = index.slice(index.indexOf('bootWatchdog'));
const wireAt = watchdog.indexOf("getElementById('boot-refresh')");
ok(wireAt >= 0, 'boot button wired in watchdog');
ok(watchdog.indexOf('setTimeout') > wireAt || watchdog.slice(0, wireAt).includes('onclick') === false, 'wiring not gated behind first setTimeout');
ok(!/setTimeout\(function \(\) \{\s*var fb[\s\S]{0,200}createElement\('button'\)/.test(watchdog), 'no delayed button creation anymore');
ok(watchdog.includes('location.replace') || watchdog.includes('location.reload'), 'refresh actually reloads');

const entry = readFileSync(new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
// React: a shared refresh button component used in both loading states.
ok(entry.includes('RefreshButton') || entry.includes('refresh-button'), 'React refresh button exists');
const loadingBlock = entry.slice(entry.indexOf('entry-state-loading'), entry.indexOf('entry-state-classifying'));
const classifyingBlock = entry.slice(entry.indexOf('entry-state-classifying'), entry.indexOf('entry-state-naming'));
ok(/RefreshButton|refresh-button/.test(loadingBlock), 'refresh button inside تجهيز المملكة loading');
ok(/RefreshButton|refresh-button/.test(classifyingBlock), 'refresh button inside فتح حسابك loading');
ok(entry.includes('ريفريش'), 'React button labelled ريفريش');
ok(/location\.reload|location\.replace/.test(entry), 'React refresh actually reloads');
// Big touch target.
ok(/min-h-\[(4[8-9]|[5-9]\d)px\]|py-[3-9]\b/.test(entry.slice(entry.indexOf('RefreshButton') - 200, entry.indexOf('RefreshButton') + 1200)), 'React button big touch target');

console.log(`v314-refresh-button ${checks}/${checks}`);
