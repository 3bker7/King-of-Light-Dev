// V3.916 — lore photo assets counted literally + story replay
// declared on the face:
// (1) 30 slides (10+10+10); exactly 21 realistic WebP photos in
//     public/lore, 9 named slides still fall back to the drawn
//     SVG scene — a missing-asset defect recorded, never claimed
//     complete and no fake substitute shipped.
// (2) The film replays on every «دخول المملكة» press; when every
//     due part was already seen the face declares the replay and
//     that skip is always available («تخطي» button always shown).
import { existsSync, readFileSync, statSync } from 'node:fs';
import {
  LORE_PART_ORDER, LORE_PART_SLIDES, SKIP_STORY_TEXT,
} from '../src/game/loreChapter1';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(Number(GAME_VERSION.split('.')[1]) >= 916, `version at least V3.916 (${GAME_VERSION})`);

// (1) Count photos per slide id, literally.
const slides = LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p]);
ok(slides.length === 30, '30 lore slides total', String(slides.length));
for (const part of LORE_PART_ORDER) {
  ok(LORE_PART_SLIDES[part].length === 10, `${part} has 10 slides`);
}
const present = slides.filter((s) => existsSync(`public/lore/${s.id}.webp`));
const missing = slides.filter((s) => !existsSync(`public/lore/${s.id}.webp`));
ok(present.length === 21, 'exactly 21 realistic lore photos present',
  present.map((s) => s.id).join(','));
const EXPECTED_MISSING = [
  'people-choose', 'palace-whisper', 'empty-seat', 'family-duty',
  'decision-night', 'legacy-at-stake', 'closed-door', 'king-weakens',
  'people-suffer',
];
ok(JSON.stringify(missing.map((s) => s.id)) === JSON.stringify(EXPECTED_MISSING),
  'missing photos are exactly the 9 named slides',
  missing.map((s) => s.id).join(','));
for (const s of present) {
  const buf = readFileSync(`public/lore/${s.id}.webp`);
  ok(statSync(`public/lore/${s.id}.webp`).size > 0
    && buf.subarray(0, 4).toString('ascii') === 'RIFF'
    && buf.subarray(8, 12).toString('ascii') === 'WEBP',
  `${s.id}.webp is a real WebP file`);
}
// Part 1 is fully photographed; the gaps are part 2 (6) + ch3 (3).
ok(LORE_PART_SLIDES.ch1p1.every((s) => existsSync(`public/lore/${s.id}.webp`)),
  'chapter 1 part 1 fully photographed');
ok(LORE_PART_SLIDES.ch1p2.filter((s) => !existsSync(`public/lore/${s.id}.webp`)).length === 6,
  'part 2 missing 6 photos');
ok(LORE_PART_SLIDES.ch3.filter((s) => !existsSync(`public/lore/${s.id}.webp`)).length === 3,
  'chapter 3 missing 3 photos');
// Missing photo falls back to the drawn scene, never a broken image.
const slidesSrc = readFileSync('src/components/LoreSlides.tsx', 'utf8');
ok(slidesSrc.includes('src={`/lore/${slide.id}.webp`}'),
  'photo slot loads /lore/<slide-id>.webp');
ok(slidesSrc.includes('if (failed) return <Scene kind={slide.scene} />'),
  'missing photo falls back to drawn scene');
// Release manifest scope is src+index only; it must not claim lore.
const manifest = JSON.parse(readFileSync('release-manifest.json', 'utf8'));
ok(!manifest.files.some((f: { path: string }) => f.path.startsWith('public/lore/')),
  'manifest does not claim lore photos (src+index scope)');

// (2) Replay declared; skip always on the face.
ok(SKIP_STORY_TEXT === 'تخطي', 'skip label is «تخطي»');
ok(slidesSrc.includes('className="lore-skip"')
  && slidesSrc.includes('{SKIP_STORY_TEXT}'),
  'skip button always rendered in story header');
const loreSrc = readFileSync('src/game/loreChapter1.ts', 'utf8');
ok(loreSrc.includes("REPLAY_STORY_TEXT = 'إعادة القصة — تخطي متاح دائمًا'"),
  'replay declaration text exists');
ok(slidesSrc.includes('REPLAY_STORY_TEXT') && slidesSrc.includes('replay'),
  'LoreSlides renders replay declaration when replay');
const entrySrc = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok(entrySrc.includes('setStoryReplay(') && entrySrc.includes('replay={storyReplay}'),
  'entry computes replay from seen parts and passes it');
ok(entrySrc.includes('due.every((part) => seenLoreParts(uid).includes(part))'),
  'replay only when every due part already seen');

console.log(`v3916: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
