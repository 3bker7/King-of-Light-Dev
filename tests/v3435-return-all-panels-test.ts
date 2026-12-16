// V3.435 Instinct: return button zero after population/investment/
// search. Hud details, market, embassy, shared, world map, designs
// and search now tracked; App wiring asserted in source.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { panelJustClosed, lastPanelLabelAr, sideReturnVisible } from '../src/game/lastPanel';
import { STREET_LAMP_LABEL_AR } from '../src/world3d/streetLamps';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const base = { objectivesOpen: false, provincesOpen: false, openBuildCategory: null };
ok(panelJustClosed({ ...base, hudDetail: 'population' }, { ...base, hudDetail: null })?.kind === 'hud',
  'population closing remembered');
ok(lastPanelLabelAr({ kind: 'hud', detail: 'population' }) === 'السكان', 'population label');
ok(panelJustClosed({ ...base, searchOpen: true }, { ...base, searchOpen: false })?.kind === 'search',
  'search closing remembered');
ok(panelJustClosed({ ...base, marketOpen: true }, { ...base, marketOpen: false })?.kind === 'market',
  'market closing remembered');
ok(panelJustClosed({ ...base, advisorOpen: true }, { ...base, advisorOpen: false })?.kind === 'advisor',
  'advisor/investment closing remembered');
ok(sideReturnVisible({ kind: 'hud', detail: 'population' }, { ...base, hudDetail: null }),
  'return visible after population closes');
ok(!sideReturnVisible({ kind: 'search' }, { ...base, searchOpen: true }),
  'return hidden while search open');
ok(STREET_LAMP_LABEL_AR === 'عمود نور', 'street lamp named عمود نور in code');

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('hudDetail, marketOpen: marketOverlayOpen'), 'App tracks hud/market closings');
ok(app.includes('onSearchOpenChange={setSearchPanelOpen}'), 'App tracks search closing');
ok(app.includes("lastPanel.kind === 'search'"), 'return reopens search');

console.log(`v3435-return-all-panels: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
