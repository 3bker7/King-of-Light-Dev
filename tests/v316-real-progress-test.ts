// V3.16 — realistic animated entry progress from real stages only.
// Run: bun tests/v316-real-progress-test.ts
import { readFileSync } from 'node:fs';
import * as boot from '../src/components/bootMilestone';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const stages: any[] = (boot as any).BOOT_STAGES ?? [];
check('five real stages: download/settings/account/save/world',
  JSON.stringify(stages.map((s) => s.id)) === JSON.stringify(['download', 'settings', 'account', 'save', 'world']), JSON.stringify(stages.map((s) => s.id)));
check('stage weights sum to 100', stages.reduce((a, s) => a + s.weight, 0) === 100);
const pct = (boot as any).entryProgressPercent;
check('no fake start: nothing settled = 0%', pct({}) === 0);
check('partial real progress (page only) is small, not 50', pct({ page: true }) > 0 && pct({ page: true }) < 25, String(pct({ page: true })));
check('save+world alone is not a fake 100', pct({ save: true, world: true }) < 100, String(pct({ save: true, world: true })));
check('100 only when every real step settled',
  pct({ page: true, fonts: true, settings: true, auth: true, save: true, world: true }) === 100);
check('monotonic: each settled step never lowers percent',
  pct({ page: true }) <= pct({ page: true, fonts: true }) &&
  pct({ page: true, fonts: true }) <= pct({ page: true, fonts: true, settings: true }));
const entry = read('src/components/EntryExperience.tsx');
check('loading UI renders the five stages with animation', entry.includes('BOOT_STAGES') && /animate-pulse|entry-progress/.test(entry));
check('settings actually prepared during loading (real work)', typeof (boot as any).prepareInternalSettings === 'function' && entry.includes('prepareInternalSettings'));
check('account preparation is the real auth restore stage', entry.includes('تجهيز حسابك') || stages.some((s) => String(s.label).includes('حساب')));
check('no timer-driven percent', !/setInterval[\s\S]{0,200}progress/.test(entry));
check('version V3.16', read('src/game/updateGuard.ts').includes("'V3.16'") && read('index.html').includes('V3.16'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
