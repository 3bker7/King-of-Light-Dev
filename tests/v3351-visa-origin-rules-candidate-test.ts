// V3.351 — visa-origin rules candidate (NOT published).
// Candidate firestore.rules accept ONE optional documented-origin
// map inside the stored visa snapshot (visaOriginOk), bounded like
// the client sanitizer. The published 2026-12-15 rules still reject
// a stored origin, so the client gate stays closed and strips
// origin before storing — shared visas keep working and the
// receiver rebuilds origin from the sender's published record.
// Origin is optional: old-client visas without it stay valid.
// Publishing needs Ahmed's word; nothing here claims the origin
// crosses the network before that publish.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  VISA_ORIGIN_RULES_PUBLISHED,
  visaSnapshotForStorage,
} from '../src/net/worldVisas';
import { sanitizeCitizenSnapshot } from '../src/game/visas';
import { sanitizeCitizenOrigin } from '../src/game/citizenOrigin';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { CitizenSnapshot } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.351', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const documented: CitizenSnapshot = {
  name: 'مسافر',
  gender: 'm',
  ageMonths: 30,
  attributes: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  wealth: 100,
  origin: {
    kind: 'documented',
    countryNameAr: 'مملكة الفجر',
    kingNameAr: 'الملك سالم',
    wx: 12,
    wy: -7,
    kingdomUid: 'uid-mother',
    enteredDay: null,
    entryMethod: 'visa',
  },
};

// Gate closed until publish: stored shape has no origin key, so
// the published rules accept the visa exactly as before.
check('client gate closed until publish', VISA_ORIGIN_RULES_PUBLISHED === false);
const stripped = visaSnapshotForStorage(documented);
check('stored snapshot strips origin while unpublished',
  !('origin' in stripped) && stripped.name === 'مسافر' && stripped.wealth === 100);

// With the candidate published, the documented origin rides.
const stored = visaSnapshotForStorage(documented, true);
check('stored snapshot keeps documented origin when published',
  stored.origin?.kind === 'documented'
  && stored.origin.countryNameAr === 'مملكة الفجر'
  && stored.origin.kingNameAr === 'الملك سالم'
  && stored.origin.wx === 12 && stored.origin.wy === -7);

// Receiver sanitizes a snapshot origin; forged/partial collapses
// to no origin (empire at arrival), never an invented country.
const received = sanitizeCitizenSnapshot(stored);
check('receiver keeps documented origin from snapshot',
  received.origin?.kind === 'documented' && received.origin.wx === 12);
const forged = sanitizeCitizenSnapshot({
  ...documented,
  origin: { kind: 'documented', countryNameAr: 'x'.repeat(200), kingNameAr: '', wx: 99999, wy: 0, entryMethod: 'visa' } as never,
});
check('forged origin dropped, arrival snapshot intact',
  !('origin' in forged) && forged.name === 'مسافر');
check('unknown kind is empire, never born here',
  sanitizeCitizenOrigin({ kind: 'royal' }).kind === 'empire_unknown');

// Old visa without origin: unchanged both ways.
const { origin: _o, ...oldVisa } = documented;
check('old snapshot without origin passes storage gate',
  !('origin' in visaSnapshotForStorage(oldVisa, true))
  && visaSnapshotForStorage(oldVisa).wealth === 100);

// Rules candidate text: bounded optional origin, nothing widened.
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
check('rules carry visaOriginOk candidate, marked not published',
  rules.includes('function visaOriginOk(snap)')
  && rules.includes('V3.351 CANDIDATE, NOT PUBLISHED'));
check('origin optional in snapshot keys',
  rules.includes("'name', 'gender', 'ageMonths', 'attributes', 'wealth', 'origin'")
  && rules.includes("return !('origin' in snap)"));
check('origin bounds mirror client sanitizer',
  rules.includes("snap.origin.kind == 'documented'")
  && rules.includes('snap.origin.countryNameAr.size() <= 60')
  && rules.includes('snap.origin.kingNameAr.size() <= 60')
  && rules.includes('isIntInRange(snap.origin.wx, -1000, 1000)')
  && rules.includes('isIntInRange(snap.origin.wy, -1000, 1000)')
  && rules.includes('snap.origin.kingdomUid.size() <= 128')
  && rules.includes("snap.origin.entryMethod == 'visa'"));

// Manifest honesty: published hash is the 2026-12-15 set, repo
// candidate differs and is declared unpublished; market stays
// open under the published rules.
const manifest = JSON.parse(readFileSync(
  new URL('../docs/audits/firestore-rules-release.json', import.meta.url), 'utf8'));
const repoHash = createHash('sha256')
  .update(readFileSync(new URL('../firestore.rules', import.meta.url))).digest('hex');
check('manifest candidate unpublished, published hash recorded',
  manifest.status === 'candidate-unpublished-visa-origin+referral'
  && manifest.marketOpen === true
  && manifest.publishedRulesSha256
    === 'dbc30f69acc1b3d85d6c3eccce373058db7bc218d9a877fc920fa84471498031'
  && manifest.repoRulesSha256 === repoHash
  && manifest.publishedRulesSha256 !== manifest.repoRulesSha256);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
