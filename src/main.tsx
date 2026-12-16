import { createRoot } from 'react-dom/client';
import { BootFirstScreen } from './components/BootFirstScreen';
import {
  pickSmartLoadingTip,
  readKingdomSnapshot,
  yieldToScreen,
} from './components/bootMilestone';
import './index.css';

/**
 * V3.86 screen-first boot. The kingdom's reception screen paints
 * before anything heavy: only then is the game itself fetched and
 * the save prepared in yielded phases, so the first screen (and its
 * refresh button) can never freeze behind initialization. Progress
 * units completed here are handed to the entry screen, which
 * continues the same honest count — it never restarts or jumps.
 */
declare global {
  interface Window {
    __noorBootUnits?: Record<string, boolean>;
    __noorBootTip?: { id: string; text: string } | null;
    __noorStateReady?: boolean;
  }
}

const root = createRoot(document.getElementById('root')!);
// V3.404: bundle mounted — clear the boot watchdog's one-retry flag
// so a future hang gets its own automatic retry.
try { sessionStorage.removeItem('noor:boot-retry'); } catch { /* best effort */ }
const units: Record<string, boolean> = {};

// One real tip for this opening, from the kingdom's actual saved
// state, never repeating the last ten — shared with the entry screen.
let recent: string[] = [];
try {
  recent = JSON.parse(localStorage.getItem('noor:recent-loading-tips') ?? '[]') as string[];
} catch { recent = []; }
const tip = pickSmartLoadingTip(
  readKingdomSnapshot(),
  Array.isArray(recent) ? recent : [],
  Math.random(),
);
if (tip) {
  try {
    localStorage.setItem(
      'noor:recent-loading-tips',
      JSON.stringify([...recent.slice(-9), tip.id]),
    );
  } catch { /* best effort */ }
}
window.__noorBootTip = tip ? { id: tip.id, text: tip.text } : null;

const paintBoot = (failed = false) =>
  root.render(
    <BootFirstScreen units={{ ...units }} tipText={tip?.text ?? null} failed={failed} />,
  );

async function boot() {
  paintBoot();
  await yieldToScreen();
  units.screen = true;
  paintBoot();

  const [{ default: App }, { initializeGamePhased }] = await Promise.all([
    import('./App.tsx'),
    import('./game/initializeGame'),
  ]);
  units.app = true;
  paintBoot();
  await yieldToScreen();

  const bootInit = await initializeGamePhased((phase) => {
    units[phase] = true;
    paintBoot();
  });
  window.__noorBootUnits = { ...units };
  window.__noorStateReady = true;
  root.render(<App bootInit={bootInit} />);
}

boot().catch(() => {
  // Honest failure: progress stays where it truly stopped and the
  // refresh button at the bottom is the way back in.
  window.__noorBootUnits = { ...units };
  paintBoot(true);
});
