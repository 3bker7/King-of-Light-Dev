// V3.1045 — Instinct: after closing the designs store the side
// return pill read «ارجع إلى متجر التصاميم» — a wrong name; the
// panel's own title is «صندوق الماس». The return pill must name
// the last closed large panel by its literal player-facing title,
// stay a small fixed pill that never squeezes the screen, and
// reopen exactly that panel. Same wrong-name class: embassy
// pill said «السفارة» while the panel title is «السفارات
// الثنائية». Wording only. No economy numbers changed.
import { readFileSync } from 'node:fs';
import {
  panelJustClosed, sideReturnVisible, lastPanelLabelAr,
} from '../src/game/lastPanel';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const closed = {
  objectivesOpen: false, provincesOpen: false, openBuildCategory: null,
};

// Closing the designs store registers it as the return target.
const designs = panelJustClosed(
  { ...closed, designsOpen: true }, { ...closed, designsOpen: false });
check('closing designs store registers return target',
  designs?.kind === 'designs');
check('return pill names it صندوق الماس (literal panel title)',
  designs !== null && lastPanelLabelAr(designs) === 'صندوق الماس',
  designs ? lastPanelLabelAr(designs) : 'null');
check('pill visible after store closes',
  sideReturnVisible(designs, { ...closed, designsOpen: false }));
check('pill hidden while store open again',
  !sideReturnVisible(designs, { ...closed, designsOpen: true }));

// Same class: embassy pill must carry the literal panel title.
const embassy = panelJustClosed(
  { ...closed, embassyOpen: true }, { ...closed, embassyOpen: false });
check('return pill names embassy السفارات الثنائية',
  embassy !== null && lastPanelLabelAr(embassy) === 'السفارات الثنائية',
  embassy ? lastPanelLabelAr(embassy) : 'null');

// No stale wrong name anywhere in the label source.
const lastPanelSrc = readFileSync('src/game/lastPanel.ts', 'utf8');
check('wrong name متجر التصاميم gone from labels',
  !lastPanelSrc.includes('متجر التصاميم'));

// Pill face: short, named return, fixed small pill (no squeeze).
const app = readFileSync('src/App.tsx', 'utf8');
check('pill face is ارجع + panel name',
  app.includes('↩ ارجع: {lastPanelLabelAr(lastPanel)}'));
check('pill aria names the panel',
  app.includes('aria-label={`ارجع إلى ${lastPanelLabelAr(lastPanel)}`}'));
check('pill is fixed-position small pill',
  /data-return-button="true"[\s\S]{0,200}fixed left-3/.test(app) &&
  app.includes('rounded-full'));
check('return press reopens the designs store',
  app.includes("else if (target.kind === 'designs') setDesignsStoreOpen(true);"));
check('return press consumes the target (no stuck pill)',
  app.includes('const target = lastPanel;') &&
  app.includes('setLastPanel(null);'));

// Every return label stays well under the 12-word law.
const labels = [
  'objectives', 'provinces', 'advisor', 'bank', 'bourse', 'settings',
  'notifications', 'stock', 'market', 'embassy', 'shared', 'worldmap',
  'designs', 'palace',
].map((kind) => lastPanelLabelAr({ kind } as any));
check('all return labels under 12 words',
  labels.every((l) => l.split(/\s+/).length < 12), labels.join(' | '));

check('boot stamp V3.1045', Number(GAME_VERSION.replace('V3.','')) >= 1045, GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
