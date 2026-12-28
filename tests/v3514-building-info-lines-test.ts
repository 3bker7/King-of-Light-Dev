// V3.514 — building info card rows under 12 words (owner law).
import { readFileSync } from 'fs';
import { BUILDABLE_THEME_IDS, getBuildingInfo } from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.514', Number(GAME_VERSION.replace('V3.', '')) >= 514, GAME_VERSION);

// Every rendered line of every card, split as the card splits.
let long = 0;
for (const id of BUILDABLE_THEME_IDS) {
  const info = getBuildingInfo(id)!;
  const lines = [
    ...(info.difference ? info.difference.split('\n') : []),
    ...(info.flowNote ? info.flowNote.split('\n') : []),
    ...(info.plainNote ? [info.plainNote] : []),
    ...(info.entertainmentNote ? [info.entertainmentNote] : []),
    ...info.kingdomEffects,
  ];
  for (const line of lines) {
    const words = line.split(/\s+/).filter(Boolean).length;
    if (words >= 12) { long++; console.log('LONG', id, words, line.slice(0, 90)); }
  }
}
ok('card long lines = 0', long === 0, String(long));

// Source literals too (templates counted whole).
const src = readFileSync('src/game/buildingInfo.ts', 'utf8');
let srcLong = 0;
for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'/g)) {
  const t = (m[1] || m[2] || '').replace(/\$\{[^}]*\}/g, 'X');
  if (!/[\u0600-\u06ff]/.test(t)) continue;
  const words = t.split(/\s+/).filter(Boolean).length;
  if (words >= 12) { srcLong++; console.log('SRCLONG', words, t.slice(0, 90)); }
}
ok('source long literals = 0', srcLong === 0, String(srcLong));
console.log(fails ? `${fails} FAIL` : 'v3514 ok');
process.exit(fails ? 1 : 0);
