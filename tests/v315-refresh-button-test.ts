// V3.15 — refresh button on every loading screen, one tap, owner text.
// Run: bun tests/v315-refresh-button-test.ts
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const HINT = 'لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك';
const index = read('index.html');
const entry = read('src/components/EntryExperience.tsx');
const entryScreen = read('src/components/EntryScreen.tsx');
let shared = '';
try { shared = read('src/components/LoadingRefreshButton.tsx') + read('src/components/loadingRefresh.ts'); } catch {}
check('exact owner hint in boot fallback', index.includes(HINT));
check('exact owner hint shared by React loading screens', shared.includes(HINT));
check('boot refresh button exists from first moment (static HTML, not watchdog-created)', /id="boot-refresh"/.test(index) && index.indexOf('id="boot-refresh"') < index.indexOf('bootWatchdog'));
check('boot button moderate size (not huge)', /id="boot-refresh"[^>]*font-size:14px/.test(index) && /padding:8px 18px/.test(index));
check('boot button one click reloads immediately with cache-bust', /boot-refresh[\s\S]{0,600}location\.replace/.test(index));
check('React loading state shows refresh button', entry.includes('entry-state-loading') && entry.includes('LoadingRefreshButton'));
check('classifying (account loading) state shows refresh button', (entry.match(/LoadingRefreshButton/g) || []).length >= 3);
check('EntryScreen loading surface shows refresh button', entryScreen.includes('LoadingRefreshButton'));
check('button excluded from first-tap fullscreen (tap not consumed)', shared.includes('data-no-fullscreen'));
check('single-tap guard: repeat taps ignored after first', /refreshing|already|guard/i.test(shared));
check('moderate React size classes', shared.includes('px-4 py-2') && shared.includes('text-sm'));
check('version V3.15', read('src/game/updateGuard.ts').includes("'V3.15'") && index.includes('V3.15'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
