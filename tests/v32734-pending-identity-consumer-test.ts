// V3.2734: pending-identity proof on the production consumer itself.
// The writer (EntryExperience) and consumer (App) share
// src/game/pendingIdentity.ts, so this test exercises the exact code
// that runs in the game: names chosen by account A must never apply to
// account B, a matching identity applies exactly once, no-uid writes
// nothing, legacy/corrupt keys are dropped without crashing, and the
// absence gate defers consumption until it closes.
import { readFileSync } from 'node:fs';
import {
  PENDING_IDENTITY_KEY,
  writePendingIdentity,
  consumePendingIdentity,
} from '../src/game/pendingIdentity';

let pass = 0;
const fails: string[] = [];
const ok = (c: boolean, m: string) => { if (c) pass++; else fails.push(m); };

type FakeStorage = {
  map: Map<string, string>;
  writes: number;
  removes: number;
  getItem: (k: string) => string | null;
  setItem: (k: string, v: string) => void;
  removeItem: (k: string) => void;
};
const fakeStorage = (): FakeStorage => {
  const s: FakeStorage = {
    map: new Map(),
    writes: 0,
    removes: 0,
    getItem: (k) => (s.map.has(k) ? s.map.get(k)! : null),
    setItem: (k, v) => { s.writes++; s.map.set(k, v); },
    removeItem: (k) => { s.removes++; s.map.delete(k); },
  };
  return s;
};
const FALLBACKS = { kingdomNameAr: 'مملكة افتراضية', rulerName: 'حاكم افتراضي' };

// A -> B: rejected 10/10, key dropped, nothing applied.
for (let i = 0; i < 10; i++) {
  const s = fakeStorage();
  ok(writePendingIdentity(s, 'uid-a', 'مملكة أ', 'حاكم أ') === true, `A write ${i}`);
  const r = consumePendingIdentity(s, 'uid-b', false, FALLBACKS);
  ok(r.status === 'rejected', `A->B rejected ${i}`);
  ok(s.map.has(PENDING_IDENTITY_KEY) === false, `A->B key dropped ${i}`);
}

// A -> A: applied exactly once 10/10; second consume finds nothing.
for (let i = 0; i < 10; i++) {
  const s = fakeStorage();
  writePendingIdentity(s, 'uid-a', 'مملكة أ', 'حاكم أ');
  const first = consumePendingIdentity(s, 'uid-a', false, FALLBACKS);
  ok(first.status === 'applied' && first.kingdomNameAr === 'مملكة أ' && first.rulerName === 'حاكم أ',
    `A->A applied ${i}`);
  const second = consumePendingIdentity(s, 'uid-a', false, FALLBACKS);
  ok(second.status === 'none', `A->A exactly once ${i}`);
}

// No uid: zero writes, zero removes, nothing stored.
for (const uid of [null, undefined, ''] as const) {
  const s = fakeStorage();
  ok(writePendingIdentity(s, uid, 'مملكة', 'حاكم') === false, `no-uid refused ${String(uid)}`);
  ok(s.writes === 0 && s.removes === 0 && s.map.size === 0, `no-uid zero storage ops ${String(uid)}`);
}

// Legacy unstamped + corrupt JSON: rejected, dropped, no crash.
for (const raw of [
  JSON.stringify({ kingdomNameAr: 'قديمة', rulerName: 'قديم' }),
  '{not json',
  'null',
  '42',
  JSON.stringify({ uid: 123, kingdomNameAr: 'x', rulerName: 'y' }),
]) {
  const s = fakeStorage();
  s.map.set(PENDING_IDENTITY_KEY, raw);
  let status = 'threw';
  try { status = consumePendingIdentity(s, 'uid-a', false, FALLBACKS).status; } catch { /* counted */ }
  ok(status === 'rejected', `legacy/corrupt rejected: ${raw.slice(0, 24)}`);
  ok(s.map.has(PENDING_IDENTITY_KEY) === false, `legacy/corrupt dropped: ${raw.slice(0, 24)}`);
}

// Absence gate: zero consumption while open, exactly one after close.
{
  const s = fakeStorage();
  writePendingIdentity(s, 'uid-a', 'مملكة أ', 'حاكم أ');
  const during = consumePendingIdentity(s, 'uid-a', true, FALLBACKS);
  ok(during.status === 'deferred', 'absence gate defers');
  ok(s.map.has(PENDING_IDENTITY_KEY) === true, 'absence gate keeps key');
  ok(s.removes === 0, 'absence gate zero removes');
  const after = consumePendingIdentity(s, 'uid-a', false, FALLBACKS);
  ok(after.status === 'applied', 'applied once after gate closes');
  ok(consumePendingIdentity(s, 'uid-a', false, FALLBACKS).status === 'none', 'no double after gate');
}

// Matching uid with missing names falls back, never invents blanks.
{
  const s = fakeStorage();
  s.map.set(PENDING_IDENTITY_KEY, JSON.stringify({ uid: 'uid-a' }));
  const r = consumePendingIdentity(s, 'uid-a', false, FALLBACKS);
  ok(r.status === 'applied' && r.kingdomNameAr === FALLBACKS.kingdomNameAr && r.rulerName === FALLBACKS.rulerName,
    'missing names use fallbacks');
}

// Fault injection: removeItem throws -> fail closed, never apply twice.
// The key stays for a later retry once storage works again.
{
  const s = fakeStorage();
  writePendingIdentity(s, 'uid-a', 'مملكة أ', 'حاكم أ');
  const realRemove = s.removeItem;
  s.removeItem = () => { throw new Error('storage stuck'); };
  const stuck = consumePendingIdentity(s, 'uid-a', false, FALLBACKS);
  ok(stuck.status === 'rejected', 'removeItem failure fails closed');
  ok(s.map.has(PENDING_IDENTITY_KEY) === true, 'removeItem failure keeps key for retry');
  s.removeItem = realRemove;
  const retry = consumePendingIdentity(s, 'uid-a', false, FALLBACKS);
  ok(retry.status === 'applied', 'retry after storage recovers applies once');
  ok(consumePendingIdentity(s, 'uid-a', false, FALLBACKS).status === 'none', 'no double after fault retry');
}

// Production wiring: App consumes and EntryExperience writes via the
// shared module; the key literal lives in one place only.
const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('consumePendingIdentity('), 'App uses production consumer');
ok(!app.includes("'noor:pending-identity'"), 'App has no duplicate key literal');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok(entry.includes('writePendingIdentity('), 'EntryExperience uses production writer');
ok(!entry.includes("'noor:pending-identity'"), 'EntryExperience has no duplicate key literal');

// CURATED registration so the guard runs in the default suite.
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
for (const f of [
  'tests/v32730-absence-gate-destructive-paths-test.ts',
  'tests/v32731-frame-context-diagnostic-test.ts',
  'tests/v32732-pending-identity-uid-test.ts',
  'tests/v32733-auth-face-step-timer-split-test.ts',
  'tests/v32734-pending-identity-consumer-test.ts',
]) {
  ok(runner.includes(`'${f}'`), `CURATED registers ${f}`);
}

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2735'"), 'version V3.2734');

console.log(`v32734 pending-identity-consumer: ${pass} pass, ${fails.length} FAIL`);
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exit(1);
