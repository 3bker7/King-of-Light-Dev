// V3.28 owner: refresh took ~4s before any visible action.
// Fix: animation starts on pointerdown (before click/reload), the
// reload fires after one painted frame, and uses plain reload()
// (cache-warm) instead of a cache-bust navigation that re-downloads.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const btn = read('src/components/LoadingRefreshButton.tsx');
const lib = read('src/components/loadingRefresh.ts');
const html = read('index.html');
check('react: animation on pointerdown, before click', /onPointerDown/.test(btn) && btn.indexOf('onPointerDown') < btn.indexOf('onClick'));
check('react: spinning icon + pulse while refreshing', /animate-spin/.test(btn) && /animate-pulse/.test(btn));
check('react: state set before reload call', btn.indexOf('setRefreshing(true)') < btn.indexOf('refreshNow()'));
check('lib: reload after painted frame (rAF)', /requestAnimationFrame/.test(lib));
check('lib: fast cache-warm reload, no cache-bust param', /\.reload\(\)/.test(lib) && !/searchParams\.set\('refresh'/.test(lib));
check('boot: pointerdown animation in index.html', /pointerdown/.test(html) && /boot-spin/.test(html));
check('boot: fast reload, no cache-bust param', /location\.reload\(\)/.test(html) && !/searchParams\.set\('refresh'/.test(html));
check('version V3.28', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.28'") && html.includes('V3.28'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
