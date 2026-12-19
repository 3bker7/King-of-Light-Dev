// V3.992 — Instinct on V3.988: the chapter photo is empty for the
// first seconds of a slide on cold load. Root proven in code:
// SlidePhoto rendered the <img> alone (alt=""), the drawn scene
// appeared only on error, there was no onLoad state and no
// preload of the next slide — so the frame stayed empty until the
// ~200KB WebP arrived. Fix: the drawn scene stays visible under
// the photo with an honest «جاري تحميل الصورة…» label until the
// real photo loads over it, and the next slide's photo preloads.
// No fake photo, no completeness claim: still 21/30 photos.
import { existsSync, readFileSync } from 'node:fs';
import { LORE_PART_ORDER, LORE_PART_SLIDES } from '../src/game/loreChapter1';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(Number(GAME_VERSION.split('.')[1]) >= 992, `version at least V3.992 (${GAME_VERSION})`);

const src = readFileSync('src/components/LoreSlides.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');

// Loading state tracked; photo revealed only when really loaded.
ok(src.includes('const [loaded, setLoaded] = useState(false)'),
  'SlidePhoto tracks loaded state');
ok(src.includes('onLoad={() => setLoaded(true)}'),
  'loaded set from the img onLoad event');
ok(src.includes("loaded ? 'lore-photo lore-photo-on' : 'lore-photo'"),
  'photo face class flips only when loaded');
ok(css.includes('.lore-photo{position:absolute;inset:0;opacity:0'),
  'photo invisible until loaded (no empty/broken flash)');
ok(css.includes('.lore-photo-on{opacity:1}'), 'loaded photo fully visible');

// Honest visible placeholder while loading: drawn scene + label,
// never an empty frame and never passed off as the photo.
ok(src.includes('className="lore-photo-slot"'), 'photo slot wrapper exists');
ok(src.includes('<Scene kind={slide.scene} />\n        {!loaded &&'),
  'drawn scene rendered under photo while loading');
ok(src.includes('جاري تحميل الصورة…'), 'honest loading label on the face');
ok(src.includes('className="lore-photo-loading"'), 'loading label styled');
ok(css.includes('.lore-photo-slot{position:relative}'),
  'slot is the positioning frame');
ok(css.includes('.lore-photo-slot .lore-photo{position:absolute;inset:0'),
  'photo overlays the placeholder scene');
ok(css.includes('.lore-photo-loading{position:absolute'),
  'loading label overlays the placeholder');

// Missing photo still falls back to the drawn scene alone.
ok(src.includes('if (failed) return <Scene kind={slide.scene} />'),
  'missing photo falls back to drawn scene');
ok(src.includes('onError={() => setFailed(true)}'),
  'error still routes to the drawn scene');

// Next slide photo preloads so flips are not cold either.
ok(src.includes('const nxt = slides[i + 1];'), 'next slide identified');
ok(src.includes('const im = new Image();'), 'next photo preloads via Image');
ok(src.includes('im.src = `/lore/${nxt.id}.webp`;'),
  'preload targets the next slide webp');

// No completeness claim invented: photos still exactly 21/30.
const slides = LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p]);
const present = slides.filter((s) => existsSync(`public/lore/${s.id}.webp`));
ok(slides.length === 30 && present.length === 21,
  'lore photos still 21/30, no completeness claim',
  `${present.length}/${slides.length}`);

console.log(`v3992: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
