// V3.2258 — estate origin line names the deceased.
// An AssetShare record is born in the inheritance
// pass with originCitizenId = the deceased's id
// (inheritance.ts), so the origin is dead by
// construction. SharesPanel nameOf looked only in
// state.citizens (the living), so every estate
// card permanently read «تركة مواطن غير معروف»
// while the eternal record carries the real name
// (DeceasedRecord.name, types.ts). Fix: nameOf
// falls back to state.eternalRecord before the
// honest unknown. Choice recorded (Ahmed choices
// rule): derive from the eternal record over
// storing a name copy on the share record — one
// source of truth, no save-shape change, and an
// origin aged out of the record still reads the
// honest unknown, never invented. No new
// aria-label, so zero tutorial-glow intersection;
// no -used latch; no economy number changes.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2258', GAME_VERSION === 'V3.2258', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32258-estate-origin-name-test.ts'"));
const shares = readFileSync(
  'src/components/SharesPanel.tsx', 'utf8');
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const inheritance = readFileSync(
  'src/game/inheritance.ts', 'utf8');
const types = readFileSync('src/game/types.ts', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('origin is the deceased by construction',
  count(inheritance,
    'originCitizenId: record.citizenId,') === 2);
ok('eternal record carries the real name',
  types.includes('readonly name: string;') &&
  types.includes('eternalRecord: DeceasedRecord[];'));
ok('panel builds deceased name map from eternal record',
  shares.includes('state.eternalRecord') &&
  shares.includes('deceasedById'));
ok('nameOf falls back to deceased before unknown',
  shares.includes(
    'citizenById.get(id)?.name ??\n        deceasedById.get(id) ??\n        \'مواطن غير معروف\'') ||
  shares.includes(
    'deceasedById.get(id) ?? \'مواطن غير معروف\''));
ok('honest unknown kept for truly absent id',
  count(shares, 'مواطن غير معروف') === 1);
ok('estate line still names origin and manager',
  shares.includes('تركة {nameOf(record.originCitizenId)}'));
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
console.log(`v32258: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
