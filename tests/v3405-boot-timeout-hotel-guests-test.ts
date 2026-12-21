import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) pass++;
  else { fail++; console.log('FAIL', name); }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp V3.405');

// Boot: hung import/init raced against 8s, one cache-busted retry,
// flag cleared only after App renders (no retry loop).
const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
ok(main.includes('BOOT_TIMEOUT_MS = 30000'), 'boot import timeout 30s (V3.544)');
ok(main.includes('bootTimeout(),') && !main.includes('Promise.race([bootInner()'), 'hung import raced, init not raced (V3.409)');
ok(main.includes('autoRetryOnce()'), 'one automatic retry on boot failure');
ok(
  main.indexOf("sessionStorage.removeItem('noor:boot-retry')") >
    main.indexOf('root.render(<App'),
  'retry flag cleared only after App renders',
);

// Hotel guests: recorded at paid stay, threaded monthly, panel lists
// count+names opening citizen profile, zero declared.
const spending = readFileSync(new URL('../src/game/spending.ts', import.meta.url), 'utf8');
ok(spending.includes("venue.themeId === 'hotel'"), 'guest recorded only for hotel venue');
ok(spending.includes('paidSilver: spend'), 'real paid amount recorded');
const monthly = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
ok(monthly.includes('spendRes.hotelGuests'), 'guests threaded through month');
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes("countedVerbAr(count, 'المستأجر', 'المستأجران', 'المستأجرون')} هنا:"), 'panel shows guest count');
ok(inspector.includes('مفيش مستأجرين ساكنين هنا دلوقتي — صفر'), 'zero guests declared plainly');
ok(inspector.includes('onSelectCitizen(t.citizenId)'), 'guest name opens full profile');

// Fresh state starts with zero guests (no invented tenants).
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
ok(Array.isArray(sim.hotelGuests) && sim.hotelGuests.length === 0, 'fresh hotel guests zero');
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as any);
ok(Number.isFinite(sim.gold) && sim.citizens.length > 0, 'one-minute sim clean');

console.log(`v3405 boot timeout + hotel guests: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
