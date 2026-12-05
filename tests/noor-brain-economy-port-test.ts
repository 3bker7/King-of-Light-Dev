// The game-side mirror of the economy layer's contract reads what the layer wrote, and refuses what it should.
// Run: npx tsx tests/noor-brain-economy-port-test.ts
import { readFileSync } from 'node:fs';
import { readSnapshot, readCitizen, ECONOMY_CLASSES } from '../src/ai/noor-brain/EconomyPort';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = JSON.parse(readFileSync(new URL('./fixtures/kingdom-economy-seed7-year12.json', import.meta.url), 'utf8'));
const s = readSnapshot(fx.snapshot);
check('a real snapshot from the layer (seed 7, year 12) is read', s.year === 12 && s.population === 42, `year ${s.year}, ${s.population} people`);
check('class shares sum to one', Math.abs(ECONOMY_CLASSES.reduce((a, c) => a + s.classes[c], 0) - 1) < 1e-9);
check('its citizens are read', fx.citizens.map(readCitizen).length === 3);
const bad = (f: (x: any) => void) => { const x = JSON.parse(JSON.stringify(fx.snapshot)); f(x); try { readSnapshot(x); return false; } catch { return true; } };
check('a missing field is refused', bad((x) => delete x.treasury));
check('a NaN is refused', bad((x) => (x.gini_income = null)));
check('class shares that do not sum to one are refused', bad((x) => (x.classes.rich += 0.3)));
check('a missing price is refused', bad((x) => delete x.prices.land));
check('an unknown citizen class is refused', (() => { try { readCitizen({ ...fx.citizens[0], class_name: 'noble' }); return false; } catch { return true; } })());
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
