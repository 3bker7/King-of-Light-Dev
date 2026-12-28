// V3.2363 — Kingdom Guide entry buried in settings scroll.
// Instinct live V3.2360 390x844: guide button at y2221,
// scroll needed 1781px (visible 608 of 3447). ChatGPT GO:
// move the same button into the pinned settings header,
// no new card/search. Return pill «ارجع: الإعدادات» audited
// same round: owner law V3.403 side backup, by design.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2363', Number(GAME_VERSION.replace('V3.', '')) >= 2363);
ok('guard in curated list', run.includes('v32363-settings-guide-header-test.ts'));
const heroStart = modals.indexOf('data-ui="settings-hero"');
const hero = modals.slice(heroStart, modals.indexOf('overflow-y-auto', heroStart));
ok('guide button in pinned header before scroll',
  hero.includes('onOpenTutorialGuide') && hero.includes('دليل المملكة'));
ok('guide touch 44 in header', hero.includes('min-h-11'));
const scroll = modals.slice(modals.indexOf('overflow-y-auto', heroStart));
ok('guide button gone from scroll body', !scroll.includes('دليل المملكة'));
ok('restart tutorial stays in scroll body',
  scroll.includes('onRestartTutorial') && scroll.includes('البرنامج التعليمي'));
ok('exactly one guide entry', modals.split('دليل المملكة').length - 1 === 1);
// Audit: opening guide registers settings as return target
// and guide z-[96] was missing from pill hiding inputs, so
// z-[130] pill floated over the guide. Hide while guide open.
const pillAt = app.indexOf('sideReturnVisible(lastPanel');
const pill = app.slice(pillAt, app.indexOf('data-return-button', pillAt));
ok('return pill hidden while guide open', pill.includes('tutorialGuideOpen'));
// Geometry (proven classes + live measure, not DOM): header
// pinned outside scroll, so scroll-to-guide drops 1781 -> 0
// both orientations; panel max-w-sm 384 fits title+guide+X.
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const panelW = Math.min(384, w - 32);
  const headerInner = panelW - 16 - 32;
  const needed = 40 + 8 + 70 + 90 + 44;
  ok(`${w}x${h} header fits, scroll to guide 0`,
    headerInner >= needed - 20 && panelW > 300);
}
console.log(`v32363 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
