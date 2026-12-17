// V3.723 (Instinct live V3.719): the entry build stamp
// «إصدار v3.719» printed over the story footer sentence
// «مملكتك تستعد لاستقبالك كما يليق بملكها.» mid-screen, both
// unreadable. The stamp was absolutely centered (inset-x-0
// text-center) at the same bottom band as the centered footer,
// and rendered during the story queue too. Fix: stamp pinned to
// the bottom corner (like the in-game stamp) and hidden while
// the story is showing.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.723', parseFloat(GAME_VERSION.slice(1)) >= 3.723, GAME_VERSION);

const src = readFileSync(new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
const stampAt = src.indexOf('entry-build-stamp');
ok('stamp exists', stampAt >= 0);
const stampBlock = src.slice(Math.max(0, stampAt - 400), stampAt + 400);
// not centered over the footer band
ok('stamp not inset-x centered', !/entry-build-stamp[^"]*inset-x-0/.test(src));
ok('stamp corner pinned', /entry-build-stamp[^"]*(left-2|right-2)/.test(src));
// hidden while story showing
ok('stamp hidden during story', /!storyQueue\s*&&\s*\(?\s*<div[^>]*entry-build-stamp/.test(src) ||
  stampBlock.includes('storyQueue'), stampBlock.slice(0, 200));
// footer sentence still present (not deleted to hide the clash)
ok('footer sentence kept', src.includes('مملكتك تستعد لاستقبالك كما يليق بملكها.'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3723 entry stamp story overlap OK');
