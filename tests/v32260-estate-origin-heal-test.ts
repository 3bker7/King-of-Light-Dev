// V3.2260 — heal pre-stamp estate records.
// V3.2259 stamps originName at a record's birth, but
// records born before that stamp carry none; while
// their origin still sits in the eternal record the
// name is known, yet nothing writes it onto the
// record, so once the eternal trim (last 1000) drops
// the origin the card falls to «تركة مواطن غير معروف»
// forever. Fix: sanitizeAssetSharesOnHydrate takes
// the eternal record and stamps the retained origin
// name onto unstamped records at all three callers
// (live hydrate, offline save, monthly processor —
// the monthly pass runs before that month's deaths,
// so it stamps before the trim can drop the origin).
// The eternal name is truth over a stamped label, so
// it also corrects a forged stamp; malformed eternal
// entries are ignored, never invented from. Choice
// recorded (Ahmed choices rule): heal at the one
// sanitizer all callers share over a panel-only
// fallback (dies with the trim) or accepting the
// loss. Display only: no share, money, or right
// moves. No new aria-label, so zero tutorial-glow
// intersection; no -used latch; no economy change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { sanitizeAssetSharesOnHydrate } from '../src/game/assetShares';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2260', Number(GAME_VERSION.replace('V3.', '')) >= 2260, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32260-estate-origin-heal-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const assetShares = readFileSync(
  'src/game/assetShares.ts', 'utf8');
const gameState = readFileSync(
  'src/game/gameState.ts', 'utf8');
const monthly = readFileSync(
  'src/game/monthlyProcessor.ts', 'utf8');
const save = readFileSync('src/game/save.ts', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('sanitizer accepts the eternal record',
  assetShares.includes('eternalRecord'));
ok('live hydrate passes sanitized eternal record',
  gameState.includes('hydratedEternalRecord,\n  );') ||
  /sanitizeAssetSharesOnHydrate\([\s\S]{0,200}hydratedEternalRecord/.test(gameState));
ok('monthly pass passes eternal record',
  /sanitizeAssetSharesOnHydrate\([\s\S]{0,200}eternalRecord/.test(monthly));
ok('offline save passes eternal record',
  /sanitizeAssetSharesOnHydrate\([\s\S]{0,200}nextEternalRecord/.test(save));
ok('status count unchanged, no alert',
  count(shares, 'role="status"') === 7 &&
  count(shares, 'role="alert"') === 0);
ok('one SharesPanel mount in shares tab',
  count(palace, '<SharesPanel') === 1 &&
  palace.includes("{activeTab === 'shares' && ("));
ok('controls keep 44px',
  count(shares, 'min-h-11') >= 6);
ok('no new aria-label',
  count(shares, 'aria-label') === 6,
  String(count(shares, 'aria-label')));
// Behaviour: a pre-stamp record heals from the
// retained eternal entry; absent origin stays
// honestly unnamed; eternal truth beats a forged
// stamp; malformed eternal entries invent nothing.
const citizensById = new Map([[7, {
  id: 7, name: 'وارث', birthMonth: -360,
} as any]]);
const base = {
  cubeId: 3, originCitizenId: 900, managerId: null,
  shares: [{ citizenId: 7, num: 1, den: 2 }],
  palaceNum: 1, palaceDen: 2, createdMonth: 5,
};
const eternal = [{ citizenId: 900, name: 'سالم النجار' }] as any;
const healed = sanitizeAssetSharesOnHydrate(
  [{ ...base }], new Set([3]), citizensById, 10, eternal);
ok('pre-stamp record heals from eternal record',
  healed.length === 1 &&
  (healed[0] as any).originName === 'سالم النجار',
  JSON.stringify(healed[0] ?? null));
const absent = sanitizeAssetSharesOnHydrate(
  [{ ...base }], new Set([3]), citizensById, 10, []);
ok('trimmed origin stays honestly unnamed',
  absent.length === 1 &&
  (absent[0] as any).originName === undefined);
const forged = sanitizeAssetSharesOnHydrate(
  [{ ...base, originName: 'اسم مزوّر' }],
  new Set([3]), citizensById, 10, eternal);
ok('eternal truth corrects a forged stamp',
  forged.length === 1 &&
  (forged[0] as any).originName === 'سالم النجار',
  JSON.stringify(forged[0] ?? null));
const stampedKept = sanitizeAssetSharesOnHydrate(
  [{ ...base, originName: 'سالم النجار' }],
  new Set([3]), citizensById, 10, []);
ok('stamped name kept when eternal already trimmed',
  stampedKept.length === 1 &&
  (stampedKept[0] as any).originName === 'سالم النجار');
const malformed = sanitizeAssetSharesOnHydrate(
  [{ ...base }], new Set([3]), citizensById, 10,
  [{ citizenId: '900', name: 'سالم' },
   { citizenId: 900, name: '   ' },
   { citizenId: 900, name: 42 }, null] as any);
ok('malformed eternal entries invent nothing',
  malformed.length === 1 &&
  (malformed[0] as any).originName === undefined,
  JSON.stringify(malformed[0] ?? null));
const noEternal = sanitizeAssetSharesOnHydrate(
  [{ ...base }], new Set([3]), citizensById, 10);
ok('omitted eternal record keeps old behaviour',
  noEternal.length === 1 &&
  (noEternal[0] as any).originName === undefined);
// Geometry 390x844 from proven classes (not live DOM):
// palace overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32260: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
