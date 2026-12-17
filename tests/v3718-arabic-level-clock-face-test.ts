// V3.718: Instinct live V3.716 — status bar showed English
// «Level 3» and «6:38 am» on the Arabic player face. Level badge
// and the shared clock marker must read Arabic (مستوى / صباحًا /
// مساءً); 12-hour shape itself is unchanged.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { formatClock } from '../src/game/clock';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.718', parseFloat(GAME_VERSION.slice(1)) >= 3.718, GAME_VERSION);

// Clock marker Arabic, hour/minute shape unchanged.
ok('morning marker', formatClock(6 * 60 + 38) === '6:38 صباحًا', formatClock(398));
ok('midnight marker', formatClock(0) === '12:00 صباحًا', formatClock(0));
ok('noon marker', formatClock(720) === '12:00 مساءً', formatClock(720));
ok('evening marker', formatClock(1380) === '11:00 مساءً', formatClock(1380));
let latin = 0;
for (let m = 0; m < 1440; m++) if (/\b(am|pm)\b/.test(formatClock(m))) latin++;
ok('no am/pm any minute', latin === 0, `${latin}`);

// TopBar badge + aria read مستوى, no English Level on the face.
const topBar = readFileSync(fileURLToPath(new URL('../src/components/TopBar.tsx', import.meta.url)), 'utf8');
ok('badge Arabic', /مستوى\s*<span/.test(topBar));
ok('aria Arabic', topBar.includes('aria-label={`مستوى ${playerLevel}'));
ok('no Level face text', !/>\s*Level\s|aria-label=\{`Level/.test(topBar));

console.log(fails === 0 ? 'v3718 OK' : `v3718 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
