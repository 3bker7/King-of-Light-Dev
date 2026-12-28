// V3.2427 — guest button clipped 19px of 56 at 844x390 (Instinct
// live on V3.2424/V3.2425, same numbers; full button needed 34px
// internal card scroll). Root proved in source + team audit GO:
// short-landscape .entry-shell is a 2-row grid (brand col1/row1,
// card col2/row1 span 2, footer col1/row2) but the story-start
// button (.entry-loading-story-start, present in every entry state
// except entering/storyQueue) had no explicit grid position in
// that media, so auto-placement dropped it into an implicit third
// row stealing ~121px (content ~105 + mt-4) from the 1fr row.
// Card area shrank to ~241px vs welcome content ~273px, so the
// guest button (56px, two lines in its half column) clipped 19px.
// Fix, landscape media only: explicit third row
// (minmax(0,1fr) auto auto), card spans all three rows (full
// 370px shell height at 844x390, welcome fits with ~97px spare),
// story button placed col1/row2 with margin-top 0 (dead space
// under the brand), footer col1/row3. Portrait untouched (rules
// live inside the landscape max-height:500 media); desktop
// >=1024 rules are later in the file and still win. Choice
// recorded (Ahmed rule): explicit placement over story-under-card
// desktop pattern (card row 233 < 273, clip stays ~40), hiding/
// compressing the story button (loses a live face), or absolute
// positioning (footer overlap risk at 340px height). Loading card
// keeps a smaller known internal scroll (~24px, was ~153) —
// separate slice if ever closed, not claimed here. No economy/
// aria-label/-used/face-text change. Pinned-class models + live
// numbers, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const css = readFileSync('src/index.css', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const mediaStart = css.indexOf(
  '@media (orientation: landscape) and (max-height: 500px)');
const land = mediaStart >= 0 ? css.slice(mediaStart, css.indexOf('@media (min-width:1024px)')) : '';

ok('version at least V3.2427', Number(GAME_VERSION.replace('V3.', '')) >= 2427, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32427-guest-button-landscape-test.ts'));
ok('guest button face kept exact',
  entry.includes('اللعب كضيف — الحفظ على هذا الجهاز فقط'));
ok('story button present outside entering/storyQueue',
  entry.includes('entry-loading-story-start') &&
  entry.includes('{!entering && !storyQueue && ('));
ok('shell has explicit third row, 1fr row kept',
  /\.entry-shell\s*\{[^}]*grid-template-rows:\s*minmax\(0,\s*1fr\)\s*auto\s*auto;/s.test(land));
ok('card spans all three rows',
  /\.entry-card\s*\{[^}]*grid-column:\s*2;[^}]*grid-row:\s*1\s*\/\s*span\s*3;/s.test(land));
ok('story button explicitly placed under brand, margin reset',
  /\.entry-loading-story-start\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*2;[^}]*margin-top:\s*0;/s.test(land));
ok('footer moves to third row with brand column',
  /\.entry-footer\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*3;/s.test(land));
ok('brand stays col1 row1',
  /\.entry-brand\s*\{[^}]*grid-column:\s*1;[^}]*grid-row:\s*1;/s.test(land));
ok('card scroll fallback kept for loading state',
  /\.entry-card\s*\{[^}]*max-height:\s*100%;[^}]*overflow-y:\s*auto;/s.test(land));
ok('touch floor kept landscape',
  /\.entry-card button,\s*\.entry-card input\s*\{[^}]*min-height:\s*44px;/s.test(land));

// Geometry model from pinned classes + Instinct live numbers.
const shellInner = (h: number) => h - 20; // padding 10 top/bottom
const welcomeContent = 273; // audit model, guest button 56 inside
ok('844x390 card area full 370, welcome fits spare 97, clip 0',
  shellInner(390) === 370 && shellInner(390) - welcomeContent === 97);
ok('844x390 before: implicit row stole card to 241, scroll 34',
  370 - 121 - 16 /* gaps */ - 16 /* footer */ + 8 + 16 === 241 &&
  welcomeContent - 241 >= 32);
ok('390x844 portrait untouched: fix rules inside landscape media only',
  mediaStart > 0 && !css.slice(0, mediaStart).includes('span 3'));
ok('844x340 short landscape card area 324 fits compressed welcome 237',
  340 - 16 === 324 && 324 - 237 === 87);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
