// V3.21 — refresh at bottom, granular real progress, rotating tips.
// Run: bun tests/v321-real-progress-tips-test.ts
import { readFileSync } from 'node:fs';
import * as boot from '../src/components/bootMilestone';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const entry = read('src/components/EntryExperience.tsx');
const html = read('index.html');

// Refresh at the very bottom of the loading card / boot fallback.
const loadingBlock = entry.slice(entry.indexOf('entry-state-loading'), entry.indexOf('entry-state-classifying'));
check('refresh is last in loading card (after tips)', loadingBlock.lastIndexOf('LoadingRefreshButton') > loadingBlock.indexOf('loading-tip'));
check('boot fallback refresh button below note+version', html.indexOf('id="boot-refresh"') > html.indexOf('id="boot-note"') && html.indexOf('id="boot-refresh"') > html.indexOf('إصدار'));
check('one tap refresh kept', entry.includes('LoadingRefreshButton') && html.includes('boot-refresh'));

// Granular measurable units, exact percent = done/total units.
const detail = (boot as any).entryProgressDetail;
check('progress detail helper exists', typeof detail === 'function');
if (detail) {
  const none = detail({});
  check('0 units = 0%', none.percent === 0 && none.doneUnits === 0 && none.totalUnits >= 10, JSON.stringify(none));
  const one = detail({ page: true });
  check('one real unit moves percent by exact share', one.doneUnits === 1 && one.percent === Math.floor(100 / one.totalUnits), JSON.stringify(one));
  const all: any = {}; (boot as any).BOOT_UNITS.forEach((u: any) => { all[u.id] = true; });
  check('100 only when every unit settled', detail(all).percent === 100);
  const almost = { ...all }; delete almost[(boot as any).BOOT_UNITS[0].id];
  check('missing one unit never shows 100', detail(almost).percent < 100);
}
check('textures preloaded as real counted units', entry.includes('ground-atlas.jpg') && entry.includes('terrain-patterns.jpg') && entry.includes('water-flow.jpg'));
check('shows completed/total real steps', entry.includes('خطوة حقيقية'));
check('stall shows honest pending reason', typeof (boot as any).loadingStallNote === 'function' && entry.includes('loadingStallNote'));
if ((boot as any).loadingStallNote) {
  check('no stall note early', (boot as any).loadingStallNote(3000, ['تجهيز حسابك']) === null);
  const note = (boot as any).loadingStallNote(12000, ['تجهيز حسابك']);
  check('stall note names pending step', !!note && note.includes('تجهيز حسابك'), String(note));
}

// Wild-Rift-style rotating random tips from the game itself.
const tips: string[] = (boot as any).LOADING_TIPS_AR ?? [];
check('at least 10 game tips', tips.length >= 10, String(tips.length));
check('tips are game advice, short', tips.every((t) => t.length > 15 && t.length < 140));
const pick = (boot as any).pickLoadingTip;
check('random tip picker avoids repeat', typeof pick === 'function' && pick(0, 0) !== 0 && tips.includes(tips[pick(0.5, -1)]));
check('tip rotates during loading', entry.includes('loading-tip') && entry.includes('pickLoadingTip'));
check('version V3.21', read('src/game/updateGuard.ts').includes("V3.21") && html.includes('V3.21'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
