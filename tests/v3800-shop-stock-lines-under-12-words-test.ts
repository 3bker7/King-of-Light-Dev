// V3.800 — shop stock obeys under-12-words law.
// The shop panel joined every stocked good into ONE visual line
// («الموجود: عيش: 10 · سمك: 8 · ...»), so six goods already
// reached 13+ words, violating احمد law (2026-12-17): details in
// full must not reach 12 words. The warehouse panel already renders
// each batch on its own line; the shop now does the same. Every
// real good and quantity stays; only the visual line breaks change.
import { readFileSync } from 'node:fs';
import { shopHouseView } from '../src/game/houses';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const cube = ({
  id: 5, owner: 'player', themeId: 'shop', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: 7,
} as unknown) as Cube;
const view = shopHouseView({
  cube,
  stock: { bread: 10, fish: 8, wheat: 6, flour: 4, dates: 3, honey: 2 },
  ownerNameAr: 'سارة',
});
check('six real stocked goods come from the shop view',
  view.stockLinesAr.length === 6 &&
  view.stockLinesAr.includes('عيش: 10 وحدات') &&
  view.stockLinesAr.includes('عسل: 2 وحدتان'),
  JSON.stringify(view.stockLinesAr));
check('every stock line alone is under 12 words',
  view.stockLinesAr.every((line) => words(line) < 12),
  view.stockLinesAr.join(' | '));
check('joined stock line would break the law (defect shape)',
  words(`الموجود: ${view.stockLinesAr.join(' · ')}`) >= 12,
  `${words(`الموجود: ${view.stockLinesAr.join(' · ')}`)}`);
check('stock meaning kept (all goods and quantities)',
  ['عيش: 10 وحدات', 'سمك: 8 وحدات', 'قمح: 6 وحدات', 'دقيق: 4 وحدات', 'تمر: 3 وحدات', 'عسل: 2 وحدتان']
    .every((line) => view.stockLinesAr.includes(line)));

const panel = readFileSync(
  new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8');
check('shop panel renders each stocked good on its own visual line',
  panel.includes('view.stockLinesAr.map(') &&
  panel.includes('<div>الموجود:</div>'));
check('old joined stock line is gone',
  !panel.includes("stockLinesAr.join(' · ')"));

check('version is V3.800', GAME_VERSION === 'V3.800', GAME_VERSION);
console.log(`\n==== V3.800 SHOP STOCK LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
