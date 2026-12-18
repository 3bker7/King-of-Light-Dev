// V3.999 — Instinct live defects on V3.995: «المياة» spelling
// in the stock panel, and the «بينما كنت غائباً» modal taller
// than the screen with its last lines clipped. Execution: the
// water label in code is «المياه» and no «مياة» exists in src,
// so the spelling is pinned. The modal defect is real: the
// dialog is max-h capped with overflow-hidden while its scroll
// body is a flex-1 item without min-h-0, so the body never
// shrinks below content height and the cap clips instead of
// scrolling. Fix: min-h-0 on the scroll body, header pinned.
// No economy numbers changed.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

// Water spelling: label correct, misspelling absent from src.
check('water resource label is «المياه»',
  (STRINGS.resources as any).water === 'المياه',
  String((STRINGS.resources as any).water));
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? walk(join(dir, e.name))
    : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : []);
const offenders = walk('src').filter((f) =>
  readFileSync(f, 'utf8').includes('مياة'));
check('no «مياة» misspelling anywhere in src',
  offenders.length === 0, offenders.join(' | '));
const stock = readFileSync('src/components/StockOverlay.tsx', 'utf8');
check('stock panel renders resource labels from STRINGS',
  stock.includes('STRINGS.resources[key]'));

// Away modal: capped dialog, scrollable body that can shrink.
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
check('away dialog height capped to viewport',
  /max-h-\[55dvh\]/.test(away) && away.includes('overflow-hidden'));
check('away scroll body can shrink below content (min-h-0)',
  away.includes('flex-1 min-h-0 overflow-y-auto'));
check('away header pinned above scroll body',
  away.includes('panel-pinned-header'));
check('away continue button inside scroll body, not clipped footer',
  away.indexOf('overflow-y-auto') < away.indexOf('STRINGS.modals.continuePlay'));

const [maj, min] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.999',
  maj > 3 || (maj === 3 && min >= 999), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3999 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
