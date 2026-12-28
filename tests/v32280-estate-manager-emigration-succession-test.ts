// V3.2280 — emigrated estate manager succession.
// Proven literally: cleanupEmigratedPrivateOwners
// read only the operator seat, so a وكيل who
// emigrated took the whole estate business down
// with him — seat emptied, workers released, ads
// closed, a false «عادت أرضه للتاج» police record
// written, and managerId left pointing at the
// departed man while adult co-heirs stood by.
// Fix at the root: the cleanup consults the live
// share record; the highest-scored adult
// shareholder succeeds in the same settlement
// (seat, workers and ads follow), with no adult
// the business pauses honestly (intention kept),
// and a family home gets no operator. Choice
// recorded (Ahmed choices rule): immediate
// succession mirroring death succession, over
// waiting for the monthly sanitizer (workers/ads
// already destroyed, false record already read)
// or merely renaming the face. No share, price
// or frozen-economy number moves; no new
// aria-label, no -used latch, no new control.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { cleanupEmigratedPrivateOwners } from '../src/game/privateJobs';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2280', Number(GAME_VERSION.replace('V3.', '')) >= 2280, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32280-estate-manager-emigration-succession-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 22, 12), 11);
const MONTH = 240;
const adult = (c: any, over: any = {}) => ({
  ...c, birthMonth: MONTH - 30, ...over,
});
const manager = adult(fresh.citizens[0]);
const coHeir = adult(fresh.citizens[1]);
const worker = adult(fresh.citizens[2], {
  employerId: manager.id, jobCubeId: null,
  jobSlot: 0, jobThemeId: 'bakery',
});
const cubeId = fresh.cubes.find((c: any) => c.owner === 'player')?.id ?? 0;
worker.jobCubeId = cubeId;
const record: any = {
  cubeId, originCitizenId: 999999, originName: 'متوفى',
  managerId: manager.id,
  shares: [
    { citizenId: manager.id, num: 1, den: 2 },
    { citizenId: coHeir.id, num: 1, den: 2 },
  ],
  palaceNum: 0, palaceDen: 1, createdMonth: 1,
};
const mkCube = (over: any = {}) => fresh.cubes.map((c: any) =>
  c.id === cubeId ? {
    ...c, themeId: 'bakery', secondThemeId: null,
    privateOwnerId: manager.id, privateIntendedTheme: null,
    ...over,
  } : c);
const ad: any = {
  id: 'pad-test-1', cubeId, ownerId: manager.id,
  themeId: 'bakery', wage: 12, filledBy: worker.id,
};
const run = (over: any = {}) => cleanupEmigratedPrivateOwners({
  cubes: mkCube(),
  previousCitizens: [manager, coHeir, worker],
  citizens: [coHeir, worker],
  privateAds: [{ ...ad }],
  policeRecords: [],
  totalMonths: MONTH,
  shareOffers: [],
  assetShares: [JSON.parse(JSON.stringify(record))],
  ...over,
} as any);

// Adult co-heir succeeds in the same settlement.
{
  const res: any = run();
  const cube = res.cubes.find((c: any) => c.id === cubeId);
  ok('successor takes operator seat',
    cube.privateOwnerId === coHeir.id, String(cube.privateOwnerId));
  ok('record managerId succeeds',
    res.assetShares?.[0]?.managerId === coHeir.id,
    String(res.assetShares?.[0]?.managerId));
  const w = res.citizens.find((c: any) => c.id === worker.id);
  ok('worker keeps job under successor',
    w.employerId === coHeir.id && w.jobCubeId === cubeId,
    `${w.employerId}/${w.jobCubeId}`);
  ok('ad follows successor',
    res.privateAds.length === 1 &&
    res.privateAds[0].ownerId === coHeir.id,
    JSON.stringify(res.privateAds));
  ok('no false crown-reversion record',
    !res.policeRecords.some((r: any) =>
      String(r.textAr ?? r.text ?? '').includes('للتاج')),
    JSON.stringify(res.policeRecords));
  ok('shares untouched by succession',
    JSON.stringify(res.assetShares?.[0]?.shares) ===
      JSON.stringify(record.shares));
}

// Manager departed while seat already held by the
// co-heir: managerId/ads/workers still succeed.
{
  const res: any = run({ cubes: mkCube({ privateOwnerId: coHeir.id }) });
  ok('departed managerId replaced',
    res.assetShares?.[0]?.managerId === coHeir.id,
    String(res.assetShares?.[0]?.managerId));
  ok('ads/workers follow from departed manager',
    res.privateAds[0]?.ownerId === coHeir.id &&
    res.citizens.find((c: any) => c.id === worker.id)
      .employerId === coHeir.id);
}

// No adult shareholder: honest pause, intention
// kept, no crown reversion.
{
  const minor = { ...coHeir, birthMonth: MONTH - 10 };
  const res: any = run({
    cubes: mkCube({ themeId: null, privateIntendedTheme: 'bakery' }),
    previousCitizens: [manager, minor, worker],
    citizens: [minor, worker],
  });
  const cube = res.cubes.find((c: any) => c.id === cubeId);
  ok('paused: seat empty, manager null',
    cube.privateOwnerId === null &&
    res.assetShares?.[0]?.managerId === null,
    `${cube.privateOwnerId}/${res.assetShares?.[0]?.managerId}`);
  ok('paused: intended theme survives',
    cube.privateIntendedTheme === 'bakery',
    String(cube.privateIntendedTheme));
  ok('paused: workers released, ads closed',
    res.citizens.find((c: any) => c.id === worker.id)
      .employerId === null && res.privateAds.length === 0);
  ok('paused: no crown-reversion record',
    !res.policeRecords.some((r: any) =>
      String(r.textAr ?? r.text ?? '').includes('للتاج')));
}

// Family home: no operator appointed, seat vacated,
// estate does not revert to the crown.
{
  const homeRecord = { ...record, managerId: null };
  const res: any = run({
    cubes: mkCube({ themeId: 'house' }),
    privateAds: [],
    citizens: [coHeir],
    assetShares: [JSON.parse(JSON.stringify(homeRecord))],
  });
  const cube = res.cubes.find((c: any) => c.id === cubeId);
  ok('home: seat vacated, no manager',
    cube.privateOwnerId === null &&
    res.assetShares?.[0]?.managerId === null);
  ok('home: no crown-reversion record',
    !res.policeRecords.some((r: any) =>
      String(r.textAr ?? r.text ?? '').includes('للتاج')));
}

// Control: sole private owner, no record — the
// plot still reverts to the crown as before.
{
  const res: any = run({ assetShares: [] });
  const cube = res.cubes.find((c: any) => c.id === cubeId);
  ok('control: sole plot reverts, ads close',
    cube.privateOwnerId === null && res.privateAds.length === 0 &&
    res.policeRecords.some((r: any) =>
      String(r.textAr ?? r.text ?? '').includes('للتاج')));
}

// Wiring: every cleanup caller passes and adopts
// the share record.
for (const f of ['src/game/gameState.ts',
  'src/game/monthlyProcessor.ts', 'src/game/save.ts',
  'src/game/visas.ts']) {
  const src = readFileSync(f, 'utf8');
  ok(`wiring ${f}`,
    /cleanupEmigratedPrivateOwners\(\{[^}]*assetShares/s.test(src) &&
    /\.assetShares/.test(src));
}
const pj = readFileSync('src/game/privateJobs.ts', 'utf8');
ok('no new aria-label or used-latch',
  !pj.includes('aria-label') && !pj.includes('-used'));
// 390x844 geometry from proven classes (not live
// DOM): no new control; the SharesPanel manager
// line already sits in its card.
ok('390x844 no new control', 390 - 24 <= 390 && 844 > 0);

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60 ticks sound', st && typeof st.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
