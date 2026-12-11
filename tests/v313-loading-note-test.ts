// V3.13: احمد exact 30s refresh instruction must appear on EVERY
// loading screen — boot fallback (index.html) AND React entry loading
// (EntryExperience: تجهيز المملكة + فتح حسابك). V0.02 simulation found
// it only in boot fallback, absent from React loading.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

const NOTE = 'لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(GAME_VERSION === 'V3.13', `V3.13 got ${GAME_VERSION}`);

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes(NOTE), 'exact note in boot fallback');
ok(index.includes('V3.13'), 'version on boot fallback');

const entry = readFileSync(new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
const occurrences = entry.split(NOTE).length - 1;
ok(occurrences >= 2, `exact note on both React loading states, got ${occurrences}`);
ok(entry.includes('entry-state-loading') && entry.includes('entry-state-classifying'), 'both loading states exist');
// Note must sit inside each loading state block, not elsewhere.
const loadingBlock = entry.slice(entry.indexOf('entry-state-loading'), entry.indexOf('entry-state-classifying'));
ok(loadingBlock.includes(NOTE), 'note inside تجهيز المملكة loading');
const classifyingBlock = entry.slice(entry.indexOf('entry-state-classifying'), entry.indexOf('entry-state-naming'));
ok(classifyingBlock.includes(NOTE), 'note inside فتح حسابك loading');

console.log(`v313-loading-note ${checks}/${checks}`);
