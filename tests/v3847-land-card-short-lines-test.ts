// V3.847 — the inspector land card («تفاصيل الأرض») rendered each
// landView entry in a plain div, swallowing its embedded line
// breaks, so every fact block showed as one visual paragraph past
// 12 words; the funded-purchase funding line also joined treasury,
// valve, destination and the istisna limit into one ~17-word line,
// and the rocky-land limit line joined past 12 words too. Against
// احمد's 2026-12-17 law: details in full must not reach 12 words.
// Each fact is now its own short visual line and the card preserves
// the breaks. No land/funding numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { isPurchasableNeutralCube } from '../src/game/production';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const visual = (lines: string[]) => lines.flatMap((e) => e.split('\n'));
const allShort = (lines: string[]) => visual(lines).every((l) => words(l) < 12);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const purchasable = fresh.cubes.filter((c) => isPurchasableNeutralCube(fresh.cubes, c));
const plain = purchasable.find((c) => !c.naturalFeature && !c.isRocky)!;

// Funded purchasable plot: treasury + valve facts each own line.
const view = landOwnershipPricePurchaseView(fresh, plain.id);
check('plain land card lines each under 12 words', allShort(view.linesAr),
  visual(view.linesAr).filter((l) => words(l) >= 12).join(' | '));
check('funding heading and treasury fact preserved',
  visual(view.linesAr).some((l) => l.includes('التمويل دلوقتي') && l.includes('من خزنتك')),
  visual(view.linesAr).join(' | '));
check('destination fact is its own line',
  visual(view.linesAr).some((l) => l.trim() === 'والفلوس بتروح لقصر الشعب.'),
  visual(view.linesAr).join(' | '));
check('istisna limit is its own line',
  visual(view.linesAr).some((l) => l.trim() === 'الاستصناع ما بيمولش أرض أبدًا.'),
  visual(view.linesAr).join(' | '));
check('no joined funding sentence remains',
  !visual(view.linesAr).some((l) => l.includes('لقصر الشعب. الاستصناع')),
  visual(view.linesAr).join(' | '));

// Valve-funded plot: the valve fact is its own short line too.
const valveOnly: GameState = { ...fresh, gold: 0, treasurySilver: 0 };
const valveView = landOwnershipPricePurchaseView(valveOnly, plain.id);
check('valve land card lines each under 12 words', allShort(valveView.linesAr),
  visual(valveView.linesAr).filter((l) => words(l) >= 12).join(' | '));
check('valve fact preserved on its own line',
  visual(valveView.linesAr).some((l) => l.includes('صمام قصر الشعب بيكمل')),
  visual(valveView.linesAr).join(' | '));

// Rocky plot: the mine-only fact must not join past 12 words.
const rocky = fresh.cubes.find((c) => c.isRocky)!;
const rockyView = landOwnershipPricePurchaseView(fresh, rocky.id);
check('rocky land card lines each under 12 words', allShort(rockyView.linesAr),
  visual(rockyView.linesAr).filter((l) => words(l) >= 12).join(' | '));
check('rocky mine fact preserved',
  visual(rockyView.linesAr).some((l) => l.includes('صخرية') && l.includes('للمناجم')),
  visual(rockyView.linesAr).join(' | '));

// Far (non-purchasable) plot stays short too.
const far = fresh.cubes.find(
  (c) => c.owner === 'neutral' && !c.isVillage && !isPurchasableNeutralCube(fresh.cubes, c)
)!;
const farView = landOwnershipPricePurchaseView(fresh, far.id);
check('far land card lines each under 12 words', allShort(farView.linesAr),
  visual(farView.linesAr).filter((l) => words(l) >= 12).join(' | '));

// The inspector card preserves the breaks and keys rows by index.
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const cardAt = inspector.indexOf('landView.linesAr.map');
const card = cardAt >= 0 ? inspector.slice(cardAt, cardAt + 320) : '';
check('inspector land card preserves line breaks',
  card.includes('whitespace-pre-line'), card);
check('inspector land card keys rows by index',
  /landView\.linesAr\.map\(\(line, \w+\)/.test(card), card);

console.log(`\nv3847: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
