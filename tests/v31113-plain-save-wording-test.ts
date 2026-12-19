// V3.1113 — technical «سحابي/مزامنة/متزامن» wording remained on the
// player's face (save indicator, settings, entry, shared world).
// Plain words instead: saved in your account / on your device.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { cloudSyncLabelAr } from '../src/game/saveIndicator';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

ok('synced label plain', cloudSyncLabelAr('synced') === 'محفوظة في حسابك', cloudSyncLabelAr('synced'));
ok('pending label plain', cloudSyncLabelAr('pending') === 'بنحفظ في حسابك…', cloudSyncLabelAr('pending'));
ok('failed label plain', cloudSyncLabelAr('failed') === 'تعذر الحفظ في حسابك', cloudSyncLabelAr('failed'));

for (const f of [
  '../src/game/saveIndicator.ts',
  '../src/game/settingsView.ts',
  '../src/game/strings.ts',
  '../src/components/SharedWorldOverlay.tsx',
  '../src/components/EntryExperience.tsx',
  '../src/components/entryCloudGate.ts',
  '../src/net/cloudSync.ts',
  '../src/net/referral.ts',
  '../src/App.tsx',
]) {
  const body = strip(read(f));
  ok(`${f} no cloud/sync wording`, !/سحابي|مزامنة|متزامن/.test(body));
}

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1113, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31113 ok ${pass}/${pass}`);
if (fail) process.exit(1);
