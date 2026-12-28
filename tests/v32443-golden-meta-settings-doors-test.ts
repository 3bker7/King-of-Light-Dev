// V3.2443 — settings search/return doors refresh golden meta.
// goldenMeta starts null and is only read by refreshGoldenMeta();
// the TopBar door refreshed before opening, but search «الإعدادات»
// and the «ارجع» pill opened raw setSettingsModalOpen(true): first
// open claimed «لا يوجد حفظ ذهبي بعد.» and hid the restore button
// and tamper warning even when a rollback point existed (manual pin
// from an earlier session, or the month-boundary auto snapshot,
// which writes storage without touching React state), and return
// reopened stale meta. Fix: refreshGoldenMeta() before opening at
// both doors, mirroring TopBar. Choice: refresh at the two doors
// over a settingsModalOpen effect (false-none flash on first paint)
// or reading storage inside the pure modal. No economy/aria-label/
// -used/face-text change. Pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const modal = readFileSync('src/components/Modals.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2443', Number(GAME_VERSION.replace('V3.', '')) >= 2443, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32443-golden-meta-settings-doors-test.ts'));
ok('return pill refreshes golden meta before opening',
  app.includes("else if (target.kind === 'settings') { refreshGoldenMeta(); setSettingsModalOpen(true); }"));
ok('search result refreshes golden meta before opening',
  app.includes("else if (menuId === 'settings') { refreshGoldenMeta(); setSettingsModalOpen(true); }"));
ok('topbar door already refreshes before opening',
  app.includes('refreshGoldenMeta();\n          setSettingsModalOpen(true);'));
ok('exactly three settings open doors',
  (app.match(/setSettingsModalOpen\(true\)/g) ?? []).length === 3,
  String((app.match(/setSettingsModalOpen\(true\)/g) ?? []).length));
ok('golden meta starts unread (null/false)',
  app.includes('useState<GoldenSaveMeta | null>(null)') &&
  app.includes('const [goldenTampered, setGoldenTampered] = useState(false);'));
ok('refresh reads verified slot and tamper state',
  app.includes('const res = readGoldenSave();') &&
  app.includes("setGoldenTampered(res.status === 'tampered');"));
ok('auto snapshot writes storage without React state',
  app.includes('maybeAutoGoldenSave(state, Date.now())'));
ok('false-none line is the null-meta face',
  modal.includes('STRINGS.modals.goldenNone'));
ok('restore button hidden while meta null/tampered',
  modal.includes('{goldenMeta && !goldenTampered && !confirmingGoldenRestore && ('));
ok('tamper warning gated on refreshed flag',
  modal.includes('{goldenTampered ? ('));
ok('settings summary reads same meta',
  modal.includes('goldenMeta,\n    goldenTampered,'));

// Geometry model (pinned classes, not live DOM): SettingsModal
// fixed inset-0 p-4, card w-full max-w-sm (384),
// max-h-[92dvh] max-lg:max-h-[calc(100dvh-152px)], body
// flex-1 overflow-y-auto. 390x844: width 390-32=358, cap
// 844-152=692. 844x390: width 384, cap 390-152=238; golden card
// scrolls inside the body instead of clipping.
const portraitW = Math.min(384, 390 - 32);
const portraitCap = 844 - 152;
const landscapeW = Math.min(384, 844 - 32);
const landscapeCap = 390 - 152;
ok('portrait card 358 wide cap 692',
  portraitW === 358 && portraitCap === 692 &&
  modal.includes('max-w-sm') &&
  modal.includes('max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape card 384 wide cap 238 body scrolls',
  landscapeW === 384 && landscapeCap === 238 &&
  modal.includes('flex-1 overflow-y-auto parchment-scroll'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
