// V3.1053 — visitor publish retry honesty. Defect (ChatGPT audit
// on V3.1048): App committed the shape signature BEFORE the
// verified publish succeeded, failure was console-only, and the
// shape published twice (direct + via registry update). Law now:
// one unified path, signature committed only after write+read-back
// verification, bounded retry, owner-visible short failure line,
// a changed shape during an attempt is published next, and a
// registry failure is never reported as publish success.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

const app = src('src/App.tsx');
const auth = src('src/net/worldAuth.ts');
check('signature not committed before publish in App',
  !app.includes('shapeSignatureRef.current = sig'));
check('App uses the one unified visitor publish path',
  app.includes('requestVisitorPublish') && !app.includes('publishKingdomShape(worldUser.uid'));
check('registry update does not publish shape a second time',
  !/updateWorldKingdomRegistry[\s\S]{0,900}void publishKingdomShape/.test(auth));
check('failure line is owner-visible in App',
  app.includes('SHAPE_PUBLISH_FAILED_AR'));

const mod = await import('../src/net/shapePublish').catch(() => null);
check('shapePublish gate module exists', mod !== null);
if (mod) {
  const { createShapePublishGate, runUnifiedPublish, SHAPE_PUBLISH_FAILED_AR } = mod;
  check('failure line under 12 words', words(SHAPE_PUBLISH_FAILED_AR) < 12,
    SHAPE_PUBLISH_FAILED_AR);

  // Success: committed once, same signature skipped (no duplicate).
  let calls = 0, failures = 0;
  const gate = createShapePublishGate({
    maxAttempts: 2, retryDelayMs: 0,
    onFailure: () => { failures++; },
  });
  const okTask = async () => { calls++; return true; };
  const r1 = await gate.request('sig-a', okTask);
  const r2 = await gate.request('sig-a', okTask);
  check('success commits signature', r1.status === 'published' && gate.committed() === 'sig-a');
  check('same signature not republished', r2.status === 'skipped' && calls === 1);
  check('no failure notice on success', failures === 0);

  // Failure twice: bounded, notice once, signature NOT committed.
  let tries = 0; failures = 0;
  const gate2 = createShapePublishGate({
    maxAttempts: 2, retryDelayMs: 0,
    onFailure: () => { failures++; },
  });
  const badTask = async () => { tries++; return false; };
  const rf = await gate2.request('sig-b', badTask);
  check('two bounded attempts then failure', rf.status === 'failed' && tries === 2);
  check('owner failure notice fired once', failures === 1);
  check('failed signature stays uncommitted', gate2.committed() === '');

  // Reconnect: same signature retries after failure and commits.
  const rr = await gate2.request('sig-b', okTask);
  check('retry after reconnect publishes', rr.status === 'published' && gate2.committed() === 'sig-b');

  // Throwing task counts as failure, never as success.
  const gate3 = createShapePublishGate({ maxAttempts: 2, retryDelayMs: 0 });
  const rt = await gate3.request('sig-c', async () => { throw new Error('offline'); });
  check('thrown publish is failure', rt.status === 'failed' && gate3.committed() === '');

  // Shape changes during an attempt: newest pending publishes next.
  let release!: (v: boolean) => void;
  const seen: string[] = [];
  const gate4 = createShapePublishGate({ maxAttempts: 2, retryDelayMs: 0 });
  const p1 = gate4.request('sig-old', () => new Promise<boolean>((res) => {
    seen.push('old'); release = res;
  }));
  const p2 = gate4.request('sig-new', async () => { seen.push('new'); return true; });
  release(true);
  const [ro, rn] = await Promise.all([p1, p2]);
  check('change during attempt publishes newest next',
    seen.join(',') === 'old,new' && rn.status === 'published' &&
    gate4.committed() === 'sig-new', `${seen} ${ro.status} ${rn.status}`);

  // Registry failure is never publish success; shape step not run.
  let shapeRan = false;
  const regFail = await runUnifiedPublish([
    async () => false,
    async () => { shapeRan = true; return true; },
  ]);
  check('registry failure not reported as success', regFail === false && !shapeRan);
  const shapeFail = await runUnifiedPublish([async () => true, async () => false]);
  check('shape verify failure not reported as success', shapeFail === false);
  const bothOk = await runUnifiedPublish([async () => true, async () => true]);
  check('both steps verified is success', bothOk === true);
}

console.log(`\nv31053 visitor-publish-retry: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
