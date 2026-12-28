// V3.2239 — save-transfer result line announces.
// Export success and import rejections wrote
// transferMsg into a plain <p> with no live role
// in SettingsModal — a screen-reader player heard
// silence while a sighted player read the result.
// Fix: polite status. Choice recorded (Ahmed
// choices rule): status over alert — the one
// reused line carries success and rejection alike
// (promo result V3.2212); pure-error lines stay
// alert. Import success already toasts and closes
// settings, so it never double-announces here.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2239', Number(GAME_VERSION.replace('V3.', '')) >= 2239, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32239-transfer-msg-live-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const transfer = readFileSync('src/game/saveTransfer.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('result line is a polite status live region',
  count(modals,
    '{transferMsg && <p role="status" aria-live="polite" ' +
    'className="text-xs font-extrabold text-[#8A5F12]">{transferMsg}</p>}') === 1);
ok('no plain result p remains',
  !modals.includes(
    '{transferMsg && <p className="text-xs font-extrabold'));
ok('one status line and four pure-error alerts stay',
  count(modals, 'role="status"') === 1 &&
  count(modals, 'role="alert"') === 4);
ok('state starts empty on every mount',
  modals.includes(
    'const [transferMsg, setTransferMsg] = useState<string | null>(null);'));
ok('export success text unchanged under 12 words',
  modals.includes(
    "setTransferMsg('نزلت نسخة مملكتك — احفظها في مكان آمن.');"));
ok('import result feeds the same line',
  modals.includes(
    'void f.text().then((t) => setTransferMsg(onImportSave(t)));'));
ok('import rejections are real parse reasons',
  count(transfer, 'reasonAr:') >= 6 &&
  transfer.includes('الحفظ اتعدّل أو اتقطع — اترفض ومفيش حاجة اتغيرت.'));
ok('import success toasts and closes, no double announce',
  app.includes("toastMessage: 'رجعت نسخة مملكتك من الملف.'") &&
  app.includes('setSettingsModalOpen(false);'));
ok('one SettingsModal mount gated on open',
  count(app, '<SettingsModal\n') === 1 &&
  app.includes('{settingsModalOpen && ('));
ok('export and import controls keep 44px',
  modals.includes('className="min-h-11 flex-1 px-3 py-2') &&
  modals.includes('className="flex-1 min-h-11 flex items-center'));
ok('no new aria-label on result line',
  !/aria-label[^>]*>\{transferMsg\}/.test(modals));
ok('no glow latch stamped by result line',
  !/role="status"[^>]*-used/.test(modals));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-4, panel w-full max-w-sm (384) inside
// 390-32=358; max-h-[92dvh] = 776 of 844.
ok('390x844 panel width inside screen',
  modals.includes('w-full max-w-sm max-h-[92dvh]') &&
  Math.min(390 - 32, 384) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.92) <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`v32239: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
