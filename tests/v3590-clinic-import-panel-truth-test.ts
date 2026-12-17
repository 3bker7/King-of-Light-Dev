// V3.590: the clinic panel claimed medicine import happens even
// with no doctor or while maintenance is unpaid, although the
// engine (V3.507) imports only into a staffed, non-degraded clinic.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.590', parseFloat(GAME_VERSION.slice(1)) >= 3.590, GAME_VERSION);

const view = readFileSync(
  new URL('../src/game/clinicShopView.ts', import.meta.url), 'utf8');
ok('panel no longer claims import unstaffed/degraded',
  !view.includes('الاستيراد بيحصل حتى لو'));
ok('panel names staffed standing clinic import',
  view.includes('الاستيراد للعيادة الشغالة بس'));

// Engine truth the panel must match (V3.507 gate stays).
const health = readFileSync(
  new URL('../src/game/health.ts', import.meta.url), 'utf8');
ok('engine imports staffed non-degraded only',
  health.includes('!staffedSlots.has(key) || cubeById.get(s.cubeId)?.degraded'));

console.log(fails ? `${fails} FAIL` : 'v3590 ok');
process.exit(fails ? 1 : 0);
