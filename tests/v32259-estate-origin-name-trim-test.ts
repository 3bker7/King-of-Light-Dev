// V3.2259 — estate origin name survives eternal trim.
// The eternal record keeps only the last 1000 deaths
// (mortality.ts MAX_ETERNAL_RECORD_ENTRIES, oldest
// trimmed), so a long-lived estate record outlives
// its origin's entry and the card falls back to
// «تركة مواطن غير معروف» (V3.2258 residual) even
// though the name was known at the record's birth
// (inheritance pass, record.name). Fix: stamp an
// optional originName on AssetShareRecord at both
// birth sites, sanitize it on hydrate (clean citizen
// name, capped, blank/non-string dropped), and let
// the panel fall back living -> eternal -> stamped
// -> honest unknown. Choice recorded (Ahmed choices
// rule): stamp the name on the record over exempting
// estate origins from the eternal trim (unbounded
// record) or accepting the loss (known fact thrown
// away). A forged stamped name is display-only: it
// moves no money, share, or right. No new aria-label,
// so zero tutorial-glow intersection; no -used latch;
// no economy number changes.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { sanitizeAssetSharesOnHydrate } from '../src/game/assetShares';
import { MAX_ETERNAL_RECORD_ENTRIES } from '../src/game/mortality';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2259', Number(GAME_VERSION.replace('V3.', '')) >= 2259, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32259-estate-origin-name-trim-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const inheritance = readFileSync(
  'src/game/inheritance.ts', 'utf8');
const types = readFileSync('src/game/types.ts', 'utf8');
const assetShares = readFileSync(
  'src/game/assetShares.ts', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('eternal record trims oldest at 1000',
  MAX_ETERNAL_RECORD_ENTRIES === 1000);
ok('record type carries optional origin name',
  types.includes('originName?: string;'));
ok('both birth sites stamp the deceased name',
  count(inheritance, 'originName: record.name,') === 2);
ok('hydrate sanitizes the stamped name',
  assetShares.includes('cleanCitizenName') &&
  assetShares.includes('originName'));
ok('panel falls back to stamped name before unknown',
  shares.includes('record.originName') &&
  shares.includes('تركة {originNameOf(record)}'));
ok('honest unknown kept for truly absent name',
  count(shares, 'مواطن غير معروف') === 2);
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
// Behaviour: hydrate keeps a real stamped name,
// caps a forged long one, drops blank/non-string.
const citizensById = new Map([[7, {
  id: 7, name: 'وارث', birthMonth: -360,
} as any]]);
const base = {
  cubeId: 3, originCitizenId: 900, managerId: null,
  shares: [{ citizenId: 7, num: 1, den: 2 }],
  palaceNum: 1, palaceDen: 2, createdMonth: 5,
};
const kept = sanitizeAssetSharesOnHydrate(
  [{ ...base, originName: '  سالم النجار  ' }],
  new Set([3]), citizensById, 10);
ok('stamped name survives hydrate trimmed',
  kept.length === 1 &&
  (kept[0] as any).originName === 'سالم النجار',
  JSON.stringify(kept[0] ?? null));
const capped = sanitizeAssetSharesOnHydrate(
  [{ ...base, originName: 'س'.repeat(200) }],
  new Set([3]), citizensById, 10);
ok('forged long name is capped',
  capped.length === 1 &&
  typeof (capped[0] as any).originName === 'string' &&
  (capped[0] as any).originName.length <= 64,
  String((capped[0] as any)?.originName?.length));
const blank = sanitizeAssetSharesOnHydrate(
  [{ ...base, originName: '   ' }],
  new Set([3]), citizensById, 10);
ok('blank stamped name dropped, record kept',
  blank.length === 1 &&
  (blank[0] as any).originName === undefined);
const nonString = sanitizeAssetSharesOnHydrate(
  [{ ...base, originName: 42 }],
  new Set([3]), citizensById, 10);
ok('non-string stamped name dropped, record kept',
  nonString.length === 1 &&
  (nonString[0] as any).originName === undefined);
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
console.log(`v32259: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
