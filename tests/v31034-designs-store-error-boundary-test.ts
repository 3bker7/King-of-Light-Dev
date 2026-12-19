// V3.1034 — Instinct defect (2026-12-19, phone 390x844, twice on
// V3.1029/V3.1030): «فتح صندوق الماس» opened a completely empty green
// screen — body colour only, no visible element. Root: the store is
// a React.lazy panel with Suspense but NO error boundary anywhere
// (App or main), so a failed chunk import or a render throw unmounts
// the whole app and leaves the green body background. Fix: a
// PanelErrorBoundary around the store (Suspense kept) whose fallback
// is a short plain-Arabic card with a clear «رجوع» return path, and
// the store scroll body gets min-h-0 so it can shrink/scroll inside
// the capped panel on a phone. No economy numbers changed.
import { existsSync, readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

check('boot stamp at least V3.1034', Number(GAME_VERSION.split('.')[1]) >= 1034, GAME_VERSION);

const boundaryPath = new URL('../src/components/PanelErrorBoundary.tsx', import.meta.url);
check('PanelErrorBoundary component exists', existsSync(boundaryPath));
const boundary = existsSync(boundaryPath) ? readFileSync(boundaryPath, 'utf8') : '';

check('boundary catches render/import errors',
  boundary.includes('getDerivedStateFromError'));
check('fallback says the store is closed for now, plain and short',
  boundary.includes('صندوق الماس قافل دلوقتي، ارجع تاني'));
check('fallback line stays under 12 words',
  'صندوق الماس قافل دلوقتي، ارجع تاني'.split(/\s+/).length < 12);
check('fallback has a clear return button wired to onClose',
  boundary.includes('رجوع') && boundary.includes('onClose'));
check('fallback is a visible card, not the green body',
  boundary.includes('fixed inset-0') && boundary.includes('bg-[#FBF3DF]'));

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const storeAt = app.indexOf('<DesignsStoreOverlay');
const boundaryAt = app.lastIndexOf('<PanelErrorBoundary', storeAt);
const suspenseAt = app.lastIndexOf('<Suspense', storeAt);
check('store renders inside PanelErrorBoundary', boundaryAt > -1 && boundaryAt < storeAt);
// V3.1039: store became a static import (lazy chunk vanished after
// deploys); no Suspense wrapper remains around it.
check('no Suspense chunk fetch around the store (static since V3.1039)',
  !(suspenseAt > boundaryAt && suspenseAt < storeAt));
check('boundary close returns to the kingdom (closes the store)',
  /<PanelErrorBoundary[\s\S]{0,300}setDesignsStoreOpen\(false\)/.test(app));

const store = readFileSync(
  new URL('../src/components/DesignsStoreOverlay.tsx', import.meta.url), 'utf8');
check('store scroll body can shrink on a phone (min-h-0)',
  store.includes('flex-1 min-h-0 overflow-y-auto'));
check('store keeps its own close button and title',
  store.includes('صندوق الماس') && store.includes('onClick={onClose}'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
