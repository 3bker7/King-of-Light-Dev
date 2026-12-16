// V3.360 — embassy plot marker vs local-save sync.
// Defect proven by execution: fetchMyEmbassyAgreements returned []
// on ANY failure (offline / no services / read error), identical to
// a proven empty list. App then reconciled plot markers against
// that [] and wiped every hosted embassy marker (1 -> 0), freeing
// the allocated cube for building/mortgage and persisting the loss
// on autosave, although the embassy was still active server-side.
// Fix: the fetch returns null for UNKNOWN and [] only for a proven
// empty list; reconcile preserves qualifying markers on null and
// only a proven list may remove/heal; App keeps the last-known
// agreements list on null; propose/approve refuse by name when the
// current agreements cannot be verified. No fee/privilege numbers
// change: privilege still reads the ACTIVE agreement in the buy
// transaction, never the local marker.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  fetchMyEmbassyAgreements,
  getActiveAlliedUids,
  reconcileEmbassyPlots,
} from '../src/net/worldEmbassies';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, extra = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, extra));
};

ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamped V3.360', GAME_VERSION);

const fresh = createFreshGameState();
const agreement: any = {
  id: 'ag-1', hostUid: 'me', guestUid: 'guest-1', status: 'active',
  priceAgreed: 500, feeArrearsMonths: 0, createdMonth: 1,
  guestNameAr: 'مملكة ضيفة', guestColor: '#123456',
};
const healed = reconcileEmbassyPlots(
  [], [agreement], 'me', fresh.cubes, fresh.camp.cubeId
);
ok(healed.length === 1, 'active hosted agreement allocates one marker');

// 1. Unknown (null) preserves the marker on the same cube.
const kept = reconcileEmbassyPlots(
  healed, null, 'me', fresh.cubes, fresh.camp.cubeId
);
ok(
  kept.length === 1 &&
    kept[0].agreementId === 'ag-1' &&
    kept[0].cubeId === healed[0].cubeId,
  'unknown fetch preserves the hosted plot marker',
  JSON.stringify(kept)
);

// 2. A PROVEN empty list still removes it (dissolved / never existed).
const removed = reconcileEmbassyPlots(
  healed, [], 'me', fresh.cubes, fresh.camp.cubeId
);
ok(removed.length === 0, 'proven empty list removes the marker');

// 3. Unknown never invents a marker where none was recorded.
const invented = reconcileEmbassyPlots(
  [], null, 'me', fresh.cubes, fresh.camp.cubeId
);
ok(invented.length === 0, 'unknown fetch invents no marker');

// 4. Unknown drops a marker whose cube no longer qualifies
//    (built on / no longer owned empty land) instead of freezing it.
const builtCubes = fresh.cubes.map((c) =>
  c.id === healed[0].cubeId ? { ...c, themeId: 'farm' as any } : c
);
const disqualified = reconcileEmbassyPlots(
  healed, null, 'me', builtCubes, fresh.camp.cubeId
);
ok(disqualified.length === 0, 'unknown keeps only still-qualifying markers');

// 5. The fetch itself reports UNKNOWN (null), never a fake empty
//    list, when the online world is unavailable in this harness.
const fetched = await fetchMyEmbassyAgreements('me');
ok(fetched === null, 'unavailable fetch returns null, not []', JSON.stringify(fetched));

// 6. Privilege source unchanged: ACTIVE agreement only — pending,
//    suspended and dissolved grant nothing, marker or not.
const mk = (status: string): any => ({ ...agreement, status });
ok(getActiveAlliedUids([mk('active')], 'me').has('guest-1'),
  'active agreement grants allied privilege');
for (const st of ['pending', 'suspended', 'dissolved']) {
  ok(getActiveAlliedUids([mk(st)], 'me').size === 0,
    `${st} agreement grants no privilege`);
}

// 7. Wiring: App never clears the agreements list on unknown, and
//    propose/approve refuse by name when verification fails.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(!/^\s*setEmbassyAgreements\(agreements\);/m.test(app),
  'App does not install a possibly-unknown agreements list verbatim');
ok(app.includes('if (agreements !== null) setEmbassyAgreements(agreements);'),
  'App keeps last-known agreements on unknown fetch');
ok(app.includes('if (round.agreements !== null) setEmbassyAgreements(round.agreements);'),
  'notification round keeps last-known agreements on unknown');
const emb = readFileSync(
  new URL('../src/net/worldEmbassies.ts', import.meta.url), 'utf8'
);
ok(
  (emb.match(/تعذر التحقق من سفاراتك الحالية/g) ?? []).length >= 2,
  'propose and approve refuse by name when agreements are unverifiable'
);

console.log(`v3360 embassy fetch-unknown marker: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
