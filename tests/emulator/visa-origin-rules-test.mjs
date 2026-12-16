// V3.351 visa-origin candidate rules — Firestore emulator proof.
// Local only, demo project, nothing published. Run like the market
// proof (firebase-tools + Java on PATH):
//   npx firebase emulators:exec --only firestore \
//     --project demo-noor-visa-origin \
//     "node tests/emulator/visa-origin-rules-test.mjs"
// Proves against the REAL candidate firestore.rules: a visa with a
// bounded documented origin is accepted (with its exact palace
// fee), an old visa without origin is accepted, and long names /
// out-of-bound coordinates / unknown kind / extra keys are refused
// as a whole. This proves the CANDIDATE only; the published rules
// still reject a stored origin until Ahmed publishes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

async function loadPkg(name) {
  try { return await import(name); } catch { /* fall through */ }
  const tools = process.env.MARKET_EMULATOR_TOOLS;
  if (!tools) throw new Error(`missing ${name}: install it or set MARKET_EMULATOR_TOOLS`);
  const { createRequire } = await import('node:module');
  return createRequire(join(tools, 'package.json'))(name);
}

const { initializeTestEnvironment, assertSucceeds, assertFails } =
  await loadPkg('@firebase/rules-unit-testing');

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
const hostPortRaw = process.env.MARKET_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const hostPort = hostPortRaw.startsWith('[')
  ? [hostPortRaw.slice(1, hostPortRaw.indexOf(']')), hostPortRaw.slice(hostPortRaw.indexOf(']:') + 2)]
  : hostPortRaw.split(':');
const testEnv = await initializeTestEnvironment({
  projectId: 'demo-noor-visa-origin',
  firestore: {
    ...(process.env.MARKET_EMULATOR_SKIP_RULES_LOAD ? {} : { rules }),
    host: hostPort[0], port: Number(hostPort[1]),
  },
});
if (!process.env.MARKET_EMULATOR_SKIP_CLEAR) await testEnv.clearFirestore();

let pass = 0, fail = 0;
const check = (n, c, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

const sender = testEnv.authenticatedContext('sender-uid').firestore();
let palaceSilver = 0;
let seq = 0;

const baseSnapshot = {
  name: 'مسافر', gender: 'm', ageMonths: 30,
  attributes: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  wealth: 100,
};
const goodOrigin = {
  kind: 'documented', countryNameAr: 'مملكة الفجر', kingNameAr: 'الملك سالم',
  wx: 12, wy: -7, kingdomUid: 'uid-mother', enteredDay: null, entryMethod: 'visa',
};

async function grant(snapshot) {
  seq += 1;
  const visaId = `sender-uid_1_${seq}`;
  const batch = sender.batch();
  palaceSilver += 2000;
  batch.set(sender.collection('worldPalace').doc('current'), {
    currencyVersion: 2, silver: palaceSilver,
    gold: Math.floor(palaceSilver / 100), lastVisaId: visaId,
  });
  batch.set(sender.collection('visaApplications').doc(visaId), {
    id: visaId, fromUid: 'sender-uid', toUid: 'receiver-uid',
    citizenSnapshot: snapshot, status: 'granted', month: 1,
    fromKingdomNameAr: 'مملكة المرسل', updatedAt: 1700000000000,
  });
  return batch.commit();
}

async function expectOk(name, snapshot) {
  try { await assertSucceeds(grant(snapshot)); check(name, true); }
  catch (e) { palaceSilver -= 2000; check(name, false, String(e).slice(0, 200)); }
}
async function expectFail(name, snapshot) {
  try { await assertFails(grant(snapshot)); palaceSilver -= 2000; check(name, true); }
  catch (e) { check(name, false, String(e).slice(0, 200)); }
}

await expectOk('visa with bounded documented origin accepted',
  { ...baseSnapshot, origin: goodOrigin });
await expectOk('old visa without origin accepted', { ...baseSnapshot });
await expectFail('long country name refused',
  { ...baseSnapshot, origin: { ...goodOrigin, countryNameAr: 'x'.repeat(61) } });
await expectFail('long king name refused',
  { ...baseSnapshot, origin: { ...goodOrigin, kingNameAr: 'x'.repeat(61) } });
await expectFail('coordinates out of bound refused',
  { ...baseSnapshot, origin: { ...goodOrigin, wx: 1001 } });
await expectFail('non-integer coordinates refused',
  { ...baseSnapshot, origin: { ...goodOrigin, wy: 1.5 } });
await expectFail('unknown origin kind refused',
  { ...baseSnapshot, origin: { ...goodOrigin, kind: 'royal' } });
await expectFail('extra origin key refused',
  { ...baseSnapshot, origin: { ...goodOrigin, bonus: 1 } });
await expectFail('extra snapshot key refused',
  { ...baseSnapshot, origin: goodOrigin, bonus: 1 });
await expectFail('long kingdom uid refused',
  { ...baseSnapshot, origin: { ...goodOrigin, kingdomUid: 'u'.repeat(129) } });
await expectFail('bad entry method refused',
  { ...baseSnapshot, origin: { ...goodOrigin, entryMethod: 'smuggled' } });
await expectFail('entered day out of bound refused',
  { ...baseSnapshot, origin: { ...goodOrigin, enteredDay: 100001 } });

await testEnv.cleanup();
console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
