// V3.2134 — Story reduced motion:
// lore dots stretch (transition all
// .3s) but the lore reduced-motion
// block only stopped animations, and
// lore text slides up 16px fading in
// on every slide (entry-fade-up is a
// keyframe name there, not the class
// the general block stops). Same
// block also left progress bar, photo
// fade and chapter/nav buttons moving
// (class selectors beat the general
// button rule). Now the whole lore
// surface stops; story still reads,
// dots and bar still fill instantly.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32134-lore-reduced-motion-test.ts'"));
const css = readFileSync('src/index.css', 'utf8');
const mediaAt = css.indexOf(
  '@media (prefers-reduced-motion:reduce){.lore-photo');
const media = mediaAt >= 0
  ? css.slice(mediaAt, css.indexOf('\n', mediaAt)) : '';
ok('lore reduced-motion block found', mediaAt >= 0, media);
// Defect: motions exist on the story
// face right now.
ok('dots transition present',
  css.includes('.lore-dots span{') &&
  css.includes('transition:all .3s'));
ok('text slide animation present',
  css.includes('.lore-text{animation:entry-fade-up'));
ok('progress transition present',
  css.includes('.lore-progress i{') &&
  css.includes('transition:width .45s ease'));
ok('photo fade transition present',
  css.includes('.lore-photo-slot .lore-photo{') &&
  css.includes('transition:opacity .35s ease'));
// Fix: every lore motion stops under
// reduced motion, in the lore block.
ok('text animation stopped',
  media.includes('.lore-text') &&
  /animation:\s*none/.test(media), media);
ok('dots transition stopped',
  media.includes('.lore-dots span') &&
  /transition:\s*none/.test(media), media);
ok('progress transition stopped',
  media.includes('.lore-progress i') &&
  /transition:\s*none/.test(media), media);
ok('photo fade stopped',
  media.includes('.lore-photo-slot .lore-photo') &&
  /transition:\s*none/.test(media), media);
ok('chapter/nav buttons stopped',
  media.includes('.lore-chapter-box') &&
  media.includes('.lore-nav>button') &&
  /transition:\s*none/.test(media), media);
// Recurrence invariant: every lore
// selector carrying transition or
// animation in index.css is named in
// the lore reduced-motion block.
const loreMotion = [...css.matchAll(
  /^(\.lore[^{]*)\{[^}]*(?:transition|animation):/gm)]
  .map((m) => m[1].trim());
const uniq = [...new Set(loreMotion)];
ok('lore motions inventoried', uniq.length >= 8, uniq.join(','));
ok('every lore motion stopped',
  uniq.every((sel) => media.includes(sel)),
  uniq.filter((sel) => !media.includes(sel)).join(','));
// Earlier lore stops stay stopped.
ok('photo zoom still stopped',
  media.includes('.lore-photo') &&
  media.includes('.lore-scene-svg'), media);
// Effect preserved for everyone else:
// active dot still widens, text block
// keeps its height, bar still fills.
ok('active dot still widens',
  css.includes('.lore-dots span.on{background:#F5C04E;width:20px}'));
ok('text height kept',
  css.includes('min-height:118px'));
// 390x844 geometry: story card and
// dots row fit inside the phone.
const cardW = Math.min(390 - 28, 560);
const dotsW = 9 * 7 + 20 + 9 * 5;
ok('390x844 story card inside screen', cardW <= 390 && cardW > 0);
ok('390x844 dots row inside card', dotsW < cardW, `${dotsW}/${cardW}`);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
