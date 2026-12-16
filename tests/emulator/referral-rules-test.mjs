// V3.364 referral candidate rules — Firestore emulator proof.
// Local only, demo project, nothing published. Run:
//   PATH=<jre>/bin:$PATH MARKET_EMULATOR_TOOLS=<tools> \
//   <tools>/node_modules/.bin/firebase emulators:exec --only firestore \
//     --project demo-noor-referral \
//     "node tests/emulator/referral-rules-test.mjs"
// Proves against the REAL candidate firestore.rules: one atomic
// registration (claim + both fixed grants + daily counter step +
// first cloud kingdom), and refusal of self-referral, a second
// claim, an altered reward, a grant without a fresh claim, an
// invitee who already has a cloud kingdom, an inviter with no
// kingdom record, a claim alone, a counter step alone, the
// 11th registration in a server day, unverified/non-Google auth,
// a double claimedAt, and a third account reading others' grants.
// This proves the CANDIDATE only; published rules still know no
// referral path until Ahmed publishes (client gate stays closed).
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
const firebase = await loadPkg('firebase/compat/app');
await loadPkg('firebase/compat/firestore');
const serverTimestamp = firebase.default.firestore.FieldValue.serverTimestamp;

const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
const hostPortRaw = process.env.MARKET_EMULATOR_HOST || process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const hostPort = hostPortRaw.startsWith('[')
  ? [hostPortRaw.slice(1, hostPortRaw.indexOf(']')), hostPortRaw.slice(hostPortRaw.indexOf(']:') + 2)]
  : hostPortRaw.split(':');
const testEnv = await initializeTestEnvironment({
  projectId: 'demo-noor-referral',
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
async function expectOk(name, promise) {
  try { await assertSucceeds(promise); check(name, true); }
  catch (e) { check(name, false, String(e).slice(0, 220)); }
}
async function expectFail(name, promise) {
  try { await assertFails(promise); check(name, true); }
  catch (e) { check(name, false, String(e).slice(0, 220)); }
}

const google = (uid) => testEnv.authenticatedContext(uid, {
  email: `${uid}@example.com`, email_verified: true,
  firebase: { sign_in_provider: 'google.com' },
}).firestore();

const INVITER = 'inviter-uid';
const today = Math.floor(Date.now() / 86400000);

await testEnv.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await db.collection('worldKingdoms').doc(INVITER).set({
    uid: INVITER, nameAr: 'مملكة الداعي', rulerName: 'الملك',
    wx: 1, wy: 2, reputation: 50, population: 10, provincesCount: 0,
    goldBand: 'poor', updatedAt: 1700000000000,
  });
  await db.collection('worldKingdoms').doc('inviter2-uid').set({
    uid: 'inviter2-uid', nameAr: 'مملكة ثانية', rulerName: 'الملك',
    wx: 3, wy: 4, reputation: 50, population: 10, provincesCount: 0,
    goldBand: 'poor', updatedAt: 1700000000000,
  });
  // An old player: cloud kingdom already exists.
  await db.collection('cloudKingdoms').doc('old-uid').set({
    saveJson: '{}', updatedAt: 1700000000000, totalMonths: 3,
  });
});

const INVITEE_REWARD = { diamonds: 20, goldFlat: 500, goldPerCitizen: 3, packageId: 'pharaonic' };
const INVITER_REWARD = { diamonds: 10, goldPerCitizen: 3 };

function registration(db, invitee, inviter, opts = {}) {
  return db.runTransaction(async (tx) => {
    const statsRef = db.collection('referralStats').doc(inviter);
    const stats = await tx.get(statsRef);
    const count = stats.exists && stats.data().day === today
      ? stats.data().count + 1 : 1;
    tx.set(db.collection('referralClaims').doc(invitee), {
      inviterUid: inviter, createdAt: serverTimestamp(),
    });
    tx.set(statsRef, { inviterUid: inviter, day: today, count });
    tx.set(db.collection('cloudKingdoms').doc(invitee), {
      saveJson: '{"version":2}', updatedAt: Date.now(), totalMonths: 0,
    });
    tx.set(db.collection('adminGrants').doc(`referral_${invitee}_invitee`), {
      targetUid: invitee, source: 'referral',
      reward: opts.inviteeReward ?? INVITEE_REWARD,
      labelAr: 'جائزة إحالة — انضممت بدعوة صديق',
      createdAt: Date.now(), createdByEmail: `${invitee}@example.com`,
      claimedAt: null,
    });
    tx.set(db.collection('adminGrants').doc(`referral_${invitee}_inviter`), {
      targetUid: inviter, source: 'referral',
      reward: opts.inviterReward ?? INVITER_REWARD,
      labelAr: 'جائزة إحالة — دعوت صديقًا',
      createdAt: Date.now(), createdByEmail: `${invitee}@example.com`,
      claimedAt: null,
    });
  });
}

// 1. Happy path: one atomic registration.
await expectOk('atomic registration accepted',
  registration(google('new1-uid'), 'new1-uid', INVITER));
// 2. Self-referral refused.
await expectFail('self-referral refused',
  registration(google(INVITER), INVITER, INVITER));
// 3. Second claim for the same invitee refused forever.
await expectFail('second claim refused',
  registration(google('new1-uid'), 'new1-uid', 'inviter2-uid'));
// 4. Altered reward refused as a whole.
await expectFail('altered invitee reward refused',
  registration(google('new2-uid'), 'new2-uid', INVITER,
    { inviteeReward: { ...INVITEE_REWARD, diamonds: 200 } }));
await expectFail('altered inviter reward refused',
  registration(google('new2-uid'), 'new2-uid', INVITER,
    { inviterReward: { diamonds: 10, goldPerCitizen: 30 } }));
// 5. A grant without a fresh claim refused.
await expectFail('grant without fresh claim refused',
  google('new3-uid').collection('adminGrants').doc('referral_new3-uid_invitee').set({
    targetUid: 'new3-uid', source: 'referral', reward: INVITEE_REWARD,
    labelAr: 'جائزة إحالة', createdAt: Date.now(),
    createdByEmail: 'new3-uid@example.com', claimedAt: null,
  }));
// 6. Invitee who already has a cloud kingdom refused.
await expectFail('invitee with existing kingdom refused',
  registration(google('old-uid'), 'old-uid', INVITER));
// 7. Inviter with no kingdom record refused.
await expectFail('inviter without kingdom refused',
  registration(google('new4-uid'), 'new4-uid', 'ghost-uid'));
// 8. Claim alone (no grants/counter/first kingdom) refused.
await expectFail('claim alone refused',
  google('new5-uid').collection('referralClaims').doc('new5-uid').set({
    inviterUid: INVITER, createdAt: serverTimestamp(),
  }));
// 9. Counter step alone refused.
await expectFail('counter step alone refused',
  google('new6-uid').collection('referralStats').doc(INVITER).set({
    inviterUid: INVITER, day: today, count: 2,
  }));
// 10. Unverified email / non-Google provider refused.
await expectFail('unverified email refused', registration(
  testEnv.authenticatedContext('new7-uid', {
    email: 'new7-uid@example.com', email_verified: false,
    firebase: { sign_in_provider: 'google.com' },
  }).firestore(), 'new7-uid', INVITER));
await expectFail('non-google provider refused', registration(
  testEnv.authenticatedContext('new8-uid', {
    email: 'new8-uid@example.com', email_verified: true,
    firebase: { sign_in_provider: 'password' },
  }).firestore(), 'new8-uid', INVITER));
// 11. Daily cap: seed the counter at 9, one more succeeds (10),
//     the 11th in the same server day is refused.
await testEnv.withSecurityRulesDisabled(async (ctx) => {
  await ctx.firestore().collection('referralStats').doc('inviter2-uid')
    .set({ inviterUid: 'inviter2-uid', day: today, count: 9 });
});
await expectOk('10th registration of the day accepted',
  registration(google('new9-uid'), 'new9-uid', 'inviter2-uid'));
await expectFail('11th registration of the day refused',
  registration(google('new10-uid'), 'new10-uid', 'inviter2-uid'));
// 12. Manual claim: claimedAt flips once, never twice.
await expectOk('invitee claims own grant once',
  google('new1-uid').collection('adminGrants')
    .doc('referral_new1-uid_invitee').update({ claimedAt: Date.now() }));
await expectFail('double claimedAt refused',
  google('new1-uid').collection('adminGrants')
    .doc('referral_new1-uid_invitee').update({ claimedAt: Date.now() + 1 }));
// 13. Reads: each party reads only their own grant; a third
//     account reads neither grant nor the claim.
await expectOk('inviter reads own grant',
  google(INVITER).collection('adminGrants').doc('referral_new1-uid_inviter').get());
await expectFail('invitee cannot read inviter grant',
  google('new1-uid').collection('adminGrants').doc('referral_new1-uid_inviter').get());
await expectFail('third account cannot read grants',
  google('third-uid').collection('adminGrants').doc('referral_new9-uid_invitee').get());
await expectFail('third account cannot read claim',
  google('third-uid').collection('referralClaims').doc('new1-uid').get());
await expectOk('inviter lists own claims',
  google(INVITER).collection('referralClaims')
    .where('inviterUid', '==', INVITER).get());

await testEnv.cleanup();
console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
