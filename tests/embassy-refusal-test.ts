// Noor Al-Shaab — Embassy refusal reasons + shadow kingdom distinct names
// Owner items 2026-12-05 23:28 (embassy panel screenshot):
//  1. «تعذر قبول اقتراح السفارة» with NO reason — every refusal must name
//     its REAL reason (S7 reason vocabulary, extended to world actions).
//  2. A shadow kingdom carried the player's own kingdom name
//     («مملكة نور الشعب») — shadow names must be DISTINCT: never the
//     player's own name, never a duplicate among shadows, never a
//     retired kingdom's reused name.
// Run: bun tests/embassy-refusal-test.ts
import {
  checkEmbassyAcceptance,
  checkEmbassyRejection,
} from '../repo/src/net/worldEmbassies';
import {
  MAX_EMBASSY_AGREEMENTS_PER_KINGDOM,
  type EmbassyAgreement,
} from '../repo/src/net/worldTypes';
import {
  pickKingdomName,
  addGenesisShadows,
  createEmptyShadowWorld,
  createShadowWorld,
} from '../repo/src/game/shadow/shadowGenesis';
import { createWorldWithPlayer } from '../repo/src/game/shadow/shadowWorld';
import { SHADOW_KINGDOM_NAMES_AR } from '../repo/src/game/shadow/shadowConfig';
import { createSeededRng, hashSeedString } from '../repo/src/game/rng';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const GENERIC = 'تعذر قبول اقتراح السفارة';

function agreement(partial: Partial<EmbassyAgreement>): EmbassyAgreement {
  return {
    id: 'ag-test',
    hostUid: 'host-1',
    guestUid: 'guest-1',
    status: 'pending',
    priceAgreed: 300,
    feeArrearsMonths: 0,
    createdMonth: 0,
    priceSettled: false,
    dissolveEffectiveMonth: null,
    rejectedMonth: null,
    hostNameAr: 'المملكة المضيفة',
    guestNameAr: 'المملكة الضيفة',
    ...partial,
  };
}

// ── A. Embassy acceptance: EACH precondition names its REAL reason ──

// A1: agreement no longer exists (stale panel / withdrawn doc)
{
  const r = checkEmbassyAcceptance(null, 'host-1', 0);
  check('A1 missing agreement is refused', !r.ok);
  check('A1 reason names the missing request', !r.ok && /لم يعد موجود/.test(r.reasonAr), !r.ok ? r.reasonAr : '');
  check('A1 reason is not the bare generic', !r.ok && r.reasonAr !== GENERIC);
}

// A2: the caller is not the host of this agreement
{
  const r = checkEmbassyAcceptance(agreement({ hostUid: 'someone-else' }), 'host-1', 0);
  check('A2 wrong-host is refused', !r.ok);
  check('A2 reason names the wrong host', !r.ok && /مملكة أخرى|لست.*المضيف|ليس موجّهًا إليك/.test(r.reasonAr), !r.ok ? r.reasonAr : '');
  check('A2 reason is not the bare generic', !r.ok && r.reasonAr !== GENERIC);
}

// A3: already accepted (status active) — e.g. double tap / stale panel
{
  const r = checkEmbassyAcceptance(agreement({ status: 'active' }), 'host-1', 0);
  check('A3 already-active is refused', !r.ok);
  check('A3 reason names that the embassy already exists', !r.ok && /قائمة بالفعل/.test(r.reasonAr), !r.ok ? r.reasonAr : '');
}

// A4: suspended — also already accepted, with its own named state
{
  const r = checkEmbassyAcceptance(agreement({ status: 'suspended' }), 'host-1', 0);
  check('A4 suspended is refused', !r.ok);
  check('A4 reason names the suspension', !r.ok && /معلّقة/.test(r.reasonAr), !r.ok ? r.reasonAr : '');
}

// A5: dissolved (rejected or dissolved) — the request is over
{
  const r = checkEmbassyAcceptance(agreement({ status: 'dissolved' }), 'host-1', 0);
  check('A5 dissolved is refused', !r.ok);
  check('A5 reason names that the request has ended', !r.ok && /منته|رُفض|حُلّت/.test(r.reasonAr), !r.ok ? r.reasonAr : '');
}

// A6: the 1/4 slots — host already holds the maximum other embassies
{
  const r = checkEmbassyAcceptance(
    agreement({}),
    'host-1',
    MAX_EMBASSY_AGREEMENTS_PER_KINGDOM
  );
  check('A6 full slots are refused', !r.ok);
  check('A6 reason names the maximum', !r.ok && /الحد الأقصى/.test(r.reasonAr), !r.ok ? r.reasonAr : '');
}

// A7: happy path — pending, correct host, a free slot remains
{
  const r = checkEmbassyAcceptance(
    agreement({}),
    'host-1',
    MAX_EMBASSY_AGREEMENTS_PER_KINGDOM - 1
  );
  check('A7 a lawful acceptance passes the check', r.ok);
}

// A8: every precondition's reason is DISTINCT (no two failures share a text)
{
  const reasons = [
    checkEmbassyAcceptance(null, 'host-1', 0),
    checkEmbassyAcceptance(agreement({ hostUid: 'x' }), 'host-1', 0),
    checkEmbassyAcceptance(agreement({ status: 'active' }), 'host-1', 0),
    checkEmbassyAcceptance(agreement({ status: 'suspended' }), 'host-1', 0),
    checkEmbassyAcceptance(agreement({ status: 'dissolved' }), 'host-1', 0),
    checkEmbassyAcceptance(agreement({}), 'host-1', MAX_EMBASSY_AGREEMENTS_PER_KINGDOM),
  ].map((r) => (r.ok ? '' : r.reasonAr));
  check('A8 all six refusal reasons are distinct', new Set(reasons).size === reasons.length, reasons.join(' | '));
  check('A8 none of them is the bare generic', reasons.every((t) => t !== GENERIC && t.length > 0));
}

// A9: rejection path names its reasons too (same panel, same law)
{
  const missing = checkEmbassyRejection(null, 'host-1');
  const decided = checkEmbassyRejection(agreement({ status: 'active' }), 'host-1');
  const fine = checkEmbassyRejection(agreement({}), 'host-1');
  check('A9 rejection of a missing request names it', !missing.ok && /لم يعد موجود/.test(missing.reasonAr));
  check('A9 rejection of a decided request names it', !decided.ok && /لم يعد معلّقًا|حُسم/.test(decided.reasonAr));
  check('A9 a lawful rejection passes the check', fine.ok);
}

// ── B. Shadow kingdom names: distinct by construction ──

// B1: with one free pool name left, the picker always returns exactly it
{
  const freeName = SHADOW_KINGDOM_NAMES_AR[3];
  const used = new Set(SHADOW_KINGDOM_NAMES_AR.filter((n) => n !== freeName));
  let ok = true;
  for (let seed = 1; seed <= 40; seed++) {
    const rng = createSeededRng(hashSeedString(`b1:${seed}`));
    if (pickKingdomName(rng, used) !== freeName) ok = false;
  }
  check('B1 the last free name is always the pick', ok);
}

// B2: the player's own name, when it sits in the pool, is NEVER picked
{
  const playerName = SHADOW_KINGDOM_NAMES_AR[1]; // as if the player named his kingdom so
  let ok = true;
  for (let seed = 1; seed <= 60; seed++) {
    const rng = createSeededRng(hashSeedString(`b2:${seed}`));
    if (pickKingdomName(rng, new Set(), [playerName]) === playerName) ok = false;
  }
  check('B2 the player\'s own name is never generated for a shadow', ok);
}

// B3: pool exhausted — generation still never repeats a used name
{
  const used = new Set<string>(SHADOW_KINGDOM_NAMES_AR);
  let ok = true;
  const seen = new Set<string>();
  for (let seed = 1; seed <= 24; seed++) {
    const rng = createSeededRng(hashSeedString(`b3:${seed}`));
    const name = pickKingdomName(rng, used);
    if (used.has(name) || seen.has(name)) ok = false;
    seen.add(name);
    used.add(name);
  }
  check('B3 an exhausted pool still yields distinct derived names', ok, [...seen].join(' | '));
}

// B4: a full genesis world carries distinct shadow names (regression)
{
  let ok = true;
  for (let seed = 1; seed <= 30; seed++) {
    const world = createShadowWorld(seed * 7919);
    const names = world.kingdoms.map((k) => k.nameAr);
    if (new Set(names).size !== names.length) ok = false;
  }
  check('B4 genesis ring names are pairwise distinct', ok);
}

// B5: a retired kingdom's name is NEVER reissued at genesis (§1.6.5)
{
  const retiredName = SHADOW_KINGDOM_NAMES_AR[0];
  let reissued = false;
  for (let seed = 1; seed <= 200 && !reissued; seed++) {
    const world = createEmptyShadowWorld(seed * 104729);
    world.retiredNames.push(retiredName);
    addGenesisShadows(world);
    if (world.kingdoms.some((k) => k.nameAr === retiredName)) reissued = true;
  }
  check('B5 a retired name is never reissued at genesis', !reissued);
}

// B6: end-to-end — a player whose kingdom carries a pool name gets no
// shadow twin of that name
{
  const playerName = SHADOW_KINGDOM_NAMES_AR[2];
  let ok = true;
  for (let seed = 1; seed <= 30; seed++) {
    const world = createWorldWithPlayer(seed * 31, 'steward', playerName);
    const shadows = world.kingdoms.filter((k) => k.kind === 'shadow');
    if (shadows.some((k) => k.nameAr === playerName)) ok = false;
    const names = world.kingdoms.map((k) => k.nameAr);
    if (new Set(names).size !== names.length) ok = false;
  }
  check('B6 no shadow twins the player\'s kingdom name', ok);
}

console.log(`\nembassy-refusal: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
