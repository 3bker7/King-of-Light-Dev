import { existsSync, statSync, readFileSync } from 'fs';
import { LORE_CH1P1, LORE_CH1P2, LORE_CH3 } from '../src/game/loreChapter1';
let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
// Ahmed 2026-12-14: realistic Flow images in game, not 2D cartoon.
// 21 downloaded Flow photos converted to WebP in public/lore/;
// part 1 (level 1, first thing a player sees) must be fully photo.
const all = [...LORE_CH1P1, ...LORE_CH1P2, ...LORE_CH3];
const has = (id: string) => existsSync(`public/lore/${id}.webp`);
ok(LORE_CH1P1.every(s => has(s.id)), 'part1 all 10 slides have realistic photo');
ok(all.filter(s => has(s.id)).length === 21, 'exactly 21 lore photos uploaded');
for (const s of all.filter(s => has(s.id))) {
  const p = `public/lore/${s.id}.webp`;
  const head = readFileSync(p).subarray(0, 12).toString('latin1');
  ok(head.startsWith('RIFF') && head.includes('WEBP'), `${s.id} is real WebP`);
  ok(statSync(p).size < 400_000, `${s.id} phone-light (<400KB)`);
}
const slides = readFileSync('src/components/LoreSlides.tsx', 'utf8');
ok(slides.includes('/lore/${slide.id}.webp'), 'SlidePhoto loads /lore/<id>.webp');
ok(slides.includes('onError'), 'missing photo falls back, never broken image');
const css = readFileSync('src/index.css', 'utf8');
ok(css.includes('.entry-shell:has(.lore-slides)'), 'entry brand shrinks while story plays');
ok(css.includes('aspect-ratio:3/4;max-height:50dvh;object-fit:cover'), 'portrait photo frame, cover never stretches');
ok(css.includes('@media (orientation:landscape)'), 'landscape screens wide frame');
ok(css.includes('.lore-heading{order:-1;flex:1 1 100%'), 'heading own row, never wraps vertically');
ok(slides.includes('lore-progress'), 'story progress bar');
console.log(`v3222 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
