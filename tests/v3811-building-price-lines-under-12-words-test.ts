// V3.811 — building-card live price explanation obeys under-12-words law.
import { readFileSync } from 'node:fs';
import { buildingPriceLinesAr } from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const moved = buildingPriceLinesAr(90, 100, 0.8, 1.2);
check('moved price has separate lines', moved.length === 3, moved.join(' | '));
check('every moved line under 12 words', moved.every((line) => words(line) < 12), moved.join(' | '));
check('current price preserved', moved[0].includes('90') && moved[0].includes('ذهب'));
check('material-price cause preserved', moved[1].includes('مواد البناء'));
check('band and base preserved', moved[2].includes('80%') && moved[2].includes('120%') && moved[2].includes('الأساس'));

const equal = buildingPriceLinesAr(100, 100, 0.8, 1.2);
check('equal price lines under 12 words', equal.length === 2 && equal.every((line) => words(line) < 12), equal.join(' | '));
check('equal-to-base meaning preserved', equal[1].includes('يساوي الأساس'));

const source = readFileSync(new URL('../src/components/BuildingInfoCard.tsx', import.meta.url), 'utf8');
check('card renders helper lines as blocks',
  source.includes('buildingPriceLinesAr(') && source.includes('priceLines.map') && source.includes('className="block"'));
check('old joined 16-word sentence gone',
  !source.includes('يتحرك مع أسعار مواد البناء بين'));
check('version is V3.811', GAME_VERSION === 'V3.811', GAME_VERSION);

console.log(`\n==== V3.811 BUILDING PRICE LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
