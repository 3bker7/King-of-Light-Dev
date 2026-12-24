// V3.1259 — Instinct live V3.1245 + V3.1253 (390x844): the camera
// cluster (recenter + zoom, 141x46, bottom-right z-20) floats over
// the open goals panel's cards; it only returns to the right edge
// cleanly after the panel closes. Geometry: goals panel is 340px
// wide at left 12 (right edge 352) and runs to near the bottom, so
// the 141px cluster at right 12 (left edge ~237) overlaps it.
// Fix per Gemini guidance: hide the cluster while any long panel is
// open and re-dock it on close; buttons stay >=44px, zoom on the
// bare scene unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const wc = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

// WorldCanvas accepts the hide signal and gates the cluster on it.
ok('prop declared', /cameraControlsHidden\?: boolean/.test(wc));
ok('prop destructured with default', /cameraControlsHidden = false/.test(wc));
ok('cluster gated on hide signal',
  /\{!webglError && !cameraControlsHidden && \(/.test(wc));
ok('cluster marked for measurement', wc.includes('data-ui="camera-controls"'));

// App raises the signal for the long scene panels (goals/provinces)
// and the other long panels, so nothing floats over their cards.
const passIdx = app.indexOf('cameraControlsHidden={');
ok('app passes hide signal', passIdx >= 0);
// V3.2585: hide list grew (build sheet + Inspector card).
const passExpr = passIdx >= 0 ? app.slice(passIdx, passIdx + 900) : '';
ok('goals panel hides cluster', passExpr.includes('objectivesOpen'));
ok('provinces panel hides cluster', passExpr.includes('provincesOpen'));
ok('other long panels hide cluster',
  ['advisorOverlayOpen', 'bankOverlayOpen', 'settingsModalOpen',
   'marketOverlayOpen', 'searchPanelOpen'].every((v) => passExpr.includes(v)),
  passExpr.slice(0, 300));

// Scene zoom untouched: same factors, >=44px targets, same dock.
ok('zoom in factor kept', wc.includes('zoomBy(0.84)'));
ok('zoom out factor kept', wc.includes('zoomBy(1.18)'));
ok('zoom buttons 44px', (wc.match(/className="w-11 h-11 flex items-center justify-center text-\[#14524A\]/g) ?? []).length === 2);
ok('recenter 44px kept', /min-h-11 min-w-11 px-2\.5 rounded-xl/.test(wc));
ok('cluster dock kept bottom-right',
  wc.includes('absolute bottom-3 right-3 z-20 flex items-center gap-1.5'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1259, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31259 ok ${pass}/${pass}`);
if (fail) process.exit(1);
