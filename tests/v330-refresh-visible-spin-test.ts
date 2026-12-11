// V3.30 owner: refresh animation not visible. On press, instantly:
// small loading spinner INSIDE the button + button turns DARK, held
// long enough to see (~350ms) before the fast reload.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const btn = read('src/components/LoadingRefreshButton.tsx');
const lib = read('src/components/loadingRefresh.ts');
const html = read('index.html');
check('react: dark color while refreshing', /refreshing\s*\?\s*'bg-\[#5C3D10\]/.test(btn));
check('react: small spinner inside button', /data-refresh-spinner/.test(btn) && /animate-spin/.test(btn) && /h-3\.5 w-3\.5/.test(btn));
check('react: feedback on pointerdown before reload', btn.indexOf('onPointerDown') < btn.indexOf('onClick') && btn.indexOf('setRefreshing(true)') < btn.indexOf('refreshNow()'));
check('lib: feedback held ~350ms then reload', /350/.test(lib) && /\.reload\(\)/.test(lib));
check('boot: dark color on press', /#boot-refresh\.refreshing\{[^}]*background:#5C3D10/.test(html));
check('boot: spinner inside + held before reload', /boot-spin/.test(html) && /setTimeout\(function \(\) \{ location\.reload\(\); \}, 350\)/.test(html));
check('version V3.30', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.30'") && html.includes('V3.30'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
