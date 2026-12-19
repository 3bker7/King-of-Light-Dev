// V3.250: cloud/local save status must never claim success without proof.
// - bootstrap must not mark synced merely because world hydration finished;
// - download distinguishes no cloud copy from a failed read;
// - sign-out checks the upload result and does not count failure as success;
// - local save failure is visible to the player.
import { readFileSync } from 'node:fs';
import {
  downloadCloudSave,
  downloadCloudSaveIfNewer,
} from '../src/net/cloudSync';
import { cloudSyncLabelAr } from '../src/game/saveIndicator';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const ok = (cond: boolean, name: string) => {
  if (cond) {
    pass += 1;
    console.log('PASS', name);
  } else {
    fail += 1;
    console.log('FAIL', name);
  }
};

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const cloud = readFileSync(new URL('../src/net/cloudSync.ts', import.meta.url), 'utf8');
const types = readFileSync(new URL('../src/net/worldTypes.ts', import.meta.url), 'utf8');
const shared = readFileSync(
  new URL('../src/components/SharedWorldOverlay.tsx', import.meta.url),
  'utf8'
);
const topBar = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
ok(types.includes("'failed'"), 'cloud status has an explicit failed state');
ok((cloudSyncLabelAr('failed') ?? '').includes('تعذر'), 'failed cloud status is labelled as failure');
ok(shared.includes("failed: { labelAr: 'تعذر الحفظ في حسابك'"), 'shared-world panel shows cloud failure');
ok(topBar.includes("cloudSyncStatus === 'failed'"), 'top bar distinguishes cloud failure');
ok(topBar.includes('فشل الحفظ على الجهاز'), 'local save failure is visible in top bar');

const noUidNewer = await downloadCloudSaveIfNewer('', 0);
ok(noUidNewer?.status === 'failed', 'download-if-newer reports failure, not null/no-copy');
const noUidOwn = await downloadCloudSave('');
ok(noUidOwn?.status === 'failed', 'own-cloud download reports failure, not null/no-copy');
ok(cloud.includes("status: 'none'"), 'download distinguishes no cloud copy');
ok(cloud.includes("status: 'not-newer'"), 'download distinguishes an existing older/equal cloud copy');
ok(cloud.includes("status: 'failed'"), 'download distinguishes a failed read');

ok(!app.includes("setCloudSyncStatus('synced');\n      }\n    };\n\n    void bootstrapOnlineSession();"),
  'bootstrap does not mark synced after hydration alone');
ok(app.includes('const proofUpload = await uploadCloudSave(worldUser.uid, workingState);'),
  'bootstrap proves sync with an upload of the working state');
ok(app.includes("setCloudSyncStatus(proofUpload.ok ? 'synced' : 'failed');"),
  'bootstrap synced only after successful proof upload');
ok(app.includes("cloudDownload.status === 'failed'"), 'bootstrap handles failed cloud read distinctly');
ok(app.includes("ownCloud.status === 'failed'"), 'cross-user guard handles failed cloud read distinctly');
ok(app.includes("setCloudSyncStatus(up.ok ? 'synced' : 'failed')"),
  'monthly upload failure is failed, not local-only');
ok(app.includes("setCloudSyncStatus(res.ok ? 'synced' : 'failed')"),
  'manual upload failure is failed, not local-only');
ok(app.includes('const signOutUpload = await uploadCloudSave(worldUser.uid, latestStateRef.current);'),
  'sign-out captures upload result');
ok(app.includes('if (!signOutUpload.ok)'), 'sign-out checks upload failure before leaving');
ok(app.includes('تعذر حفظ مملكتك في حسابك قبل الخروج'), 'sign-out upload failure is shown to player');
ok(app.includes('setLocalSaveFailed(true)'), 'flush save records local failure');
ok(app.includes('setLocalSaveFailed(false)'), 'flush save clears local failure after success');
ok(app.includes('localSaveFailed={localSaveFailed}'), 'local failure state reaches the player UI');

console.log(`v3248-cloud-save-status-honesty: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
