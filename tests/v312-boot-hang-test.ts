// V3.14: احمد public V0.01 phone — green loading page does not open.
// Pre-React fallback must carry his exact 30s refresh instruction,
// a visible refresh exit, and one guarded auto cache-bust reload if
// the module bundle itself fails (stale/missing hashed asset), so a
// dead bundle can never hang the green page forever.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(GAME_VERSION === 'V3.14', `V3.14 got ${GAME_VERSION}`);

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك'),
  'exact owner 30s refresh text on green page');
ok(!index.includes('لو طال التحميل، تأكد من الاتصال ثم حدّث الصفحة'),
  'old loading text gone');
ok(index.includes('V3.14'), 'version on green page');
// V3.14 (احمد: ناس متعرفش زر رفريش): the refresh button is static
// HTML from the first moment, superseding the old 6s delayed exit.
ok(/bootWatchdog/.test(index) && index.includes('id="boot-refresh"'), 'immediate static refresh button (supersedes 6s exit)');
ok(index.includes('30000'), '30s mark handled');
ok(/addEventListener\('error'/.test(index), 'bundle error listener');
ok(index.includes('boot-auto-retry'), 'one guarded auto cache-bust reload');
ok(index.includes('sessionStorage'), 'auto-retry loop guard');
ok(index.includes('ريفريش'), 'visible refresh exit');

console.log(`v312-boot-hang ${checks}/${checks}`);
