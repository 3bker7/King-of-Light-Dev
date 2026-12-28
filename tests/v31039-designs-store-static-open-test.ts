// V3.1039 — Instinct defect (2026-12-19, phone 390x844): «فتح متجر
// الماس» still does not open at all after the V3.1034 error boundary.
// Root proven by execution: the store itself renders fine (65,688
// chars of dialog HTML from a fresh state), so the failure is the
// React.lazy chunk fetch — deploys land every few minutes, the update
// guard deliberately defers reload mid-play, and the running tab's
// hashed DesignsStoreOverlay chunk no longer exists on the server,
// so the dynamic import fails and only the boundary card shows.
// Fix: static import — the store (13.9 KB chunk) rides in the already
// loaded App bundle, so opening it needs no network fetch at all.
// Boundary kept for render throws. No economy numbers changed.
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { DesignsStoreOverlay } from '../src/components/DesignsStoreOverlay';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

check('boot stamp is V3.1039', Number(GAME_VERSION.replace('V3.','')) >= 1039, GAME_VERSION);

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('store is a static import in App (no chunk fetch to open)',
  app.includes("import { DesignsStoreOverlay } from './components/DesignsStoreOverlay';"));
check('store is no longer React.lazy',
  !/const DesignsStoreOverlay = lazy/.test(app) &&
  !app.includes("import('./components/DesignsStoreOverlay')"));
const storeAt = app.indexOf('<DesignsStoreOverlay');
const boundaryAt = app.lastIndexOf('<PanelErrorBoundary', storeAt);
check('store still renders inside PanelErrorBoundary',
  boundaryAt > -1 && boundaryAt < storeAt);
check('opening the store sets it open from the inspector door',
  app.includes('setDesignsStoreOpen(true)'));

// Execution: the store dialog itself renders with title and content.
const state = createFreshGameState();
const html = renderToString(
  React.createElement(DesignsStoreOverlay, { state, onClose: () => {} })
);
check('store dialog renders (role=dialog)', html.includes('role="dialog"'));
check('store title on the face', html.includes('صندوق الماس'));
check('store content present, not an empty screen', html.length > 10000, String(html.length));
check('store fits a phone width (full width, capped height, scroll body)',
  html.includes('w-full max-w-[560px] max-h-[86dvh]') &&
  html.includes('flex-1 min-h-0 overflow-y-auto'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
