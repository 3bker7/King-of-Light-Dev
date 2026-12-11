// V3.32 owner: refresh button not working right, animation not
// working. One tap must work instantly; on press a small loading
// spinner INSIDE the button + DARK color, clearly visible on phone,
// then fast reload. Feedback must NOT depend on React state repaint
// or Tailwind-generated classes: direct DOM mutation + inline style
// + a real @keyframes in index.css, fired on touchstart/pointerdown.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const btn = read('src/components/LoadingRefreshButton.tsx');
const lib = read('src/components/loadingRefresh.ts');
const html = read('index.html');
const css = read('src/index.css');
check('react: fires on touchstart AND pointerdown AND click', /onTouchStart/.test(btn) && /onPointerDown/.test(btn) && /onClick/.test(btn));
check('react: direct DOM dark style on press (no state dependency)', /(currentTarget|btn)\.style\.background/.test(btn) && /#5C3D10/.test(btn));
check('react: spinner element always in DOM, shown by direct style', /data-refresh-spinner/.test(btn) && /style\.display/.test(btn));
check('react: spinner uses real keyframes class', /refresh-spin/.test(btn) && /@keyframes refresh-spin/.test(css) && /\.refresh-spin\s*\{[^}]*animation:\s*refresh-spin/.test(css));
check('react: label switches to refreshing text', /جارٍ الريفريش/.test(btn) && /textContent/.test(btn));
check('lib: reload after visible hold, guard once', /600/.test(lib) && /\.reload\(\)/.test(lib) && /refreshGuard/.test(lib));
check('boot: touchstart + pointerdown + click', /touchstart/.test(html) && /pointerdown/.test(html) && /onclick|addEventListener\('click'/.test(html));
check('boot: direct dark style + spinner shown', /btn\.style\.background/.test(html) && /boot-spin/.test(html));
check('version V3.32', read('src/game/updateGuard.ts').includes("GAME_VERSION = 'V3.32'") && html.includes('V3.32'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
