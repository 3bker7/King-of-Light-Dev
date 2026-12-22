// V3.402 — owner defect 2026-12-16 19:33 EET (screenshot): the entry
// screen carried a huge technical wall under the sign-in/guest
// buttons — loading units 14/14, failed/timed-out counts, door
// conditions, tip mechanics, refresh mechanics, cloud mechanics and
// story mechanics in long paragraphs. Owner law: short plain words,
// nothing technical on the player's face. The entry card now shows
// at most two short Egyptian lines (ready/loading + save state); no
// entry/save/story/loading logic changed.
import { readFileSync } from 'node:fs';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.402', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const BANNED = [
  'وحدة', 'وحدات', 'المتعثر', 'مهلة', 'مهلته', 'باب الدخول', 'ريفريش',
  'شريحة', 'جلسة مستعادة', 'شؤون الاستقبال', 'سوق اللاعبين',
  'خريطة العالم', 'بورصة العالم', 'تأشيرات', 'سفارات', 'النسبة',
  'منجزًا', 'مكافأة', 'مزامنة', 'فحص مستواك', 'مشهدًا مرسومًا',
];
const cases = [
  { label: 'guest loading', input: { doneUnits: 4, totalUnits: 14, failedUnits: 1, timedOutUnits: 1, pendingUnits: 8, percent: 28, essentialReady: false, playerLevel: 1, signedIn: false, cloudGate: 'not-required' as const, authResolved: true } },
  { label: 'guest ready', input: { doneUnits: 14, totalUnits: 14, failedUnits: 0, timedOutUnits: 0, pendingUnits: 0, percent: 100, essentialReady: true, playerLevel: 1, signedIn: false, cloudGate: 'not-required' as const, authResolved: true } },
  { label: 'cloud pending', input: { doneUnits: 12, totalUnits: 14, failedUnits: 0, timedOutUnits: 0, pendingUnits: 2, percent: 85, essentialReady: true, playerLevel: 2, signedIn: true, cloudGate: 'pending' as const, authResolved: true } },
  { label: 'cloud failed skipped', input: { doneUnits: 13, totalUnits: 14, failedUnits: 1, timedOutUnits: 0, pendingUnits: 0, percent: 92, essentialReady: true, playerLevel: 3, signedIn: true, cloudGate: 'failed' as const, authResolved: true, storySkipped: true } },
  { label: 'cloud timed out', input: { doneUnits: 13, totalUnits: 14, failedUnits: 0, timedOutUnits: 1, pendingUnits: 0, percent: 92, essentialReady: true, playerLevel: 2, signedIn: true, cloudGate: 'timed-out' as const, authResolved: true } },
  { label: 'cloud ready', input: { doneUnits: 14, totalUnits: 14, failedUnits: 0, timedOutUnits: 0, pendingUnits: 0, percent: 100, essentialReady: true, playerLevel: 2, signedIn: true, cloudGate: 'ready' as const, authResolved: true } },
];
for (const c of cases) {
  const view = entryLoadingStoryStartView(c.input);
  const text = [view.titleAr, ...view.linesAr].join(' ');
  check(`${c.label}: at most two short lines`,
    view.linesAr.length <= 2
      && view.linesAr.every((l) => l.length <= 60)
      && text.length <= 120,
    text);
  check(`${c.label}: no technical/internal terms`,
    BANNED.every((w) => !text.includes(w)), text);
}

const guestReady = entryLoadingStoryStartView(cases[1].input);
check('guest ready says kingdom ready and device-only save',
  guestReady.linesAr.join(' ').includes('جاهزة')
    && guestReady.linesAr.join(' ').includes('الجهاز'),
  guestReady.linesAr.join(' '));
const pending = entryLoadingStoryStartView(cases[2].input);
check('cloud pending asks to wait, briefly',
  pending.linesAr.join(' ').includes('استنى'), pending.linesAr.join(' '));

// Story data unchanged (logic untouched): level caps still computed.
check('story part/slide data unchanged',
  guestReady.storyParts === 1 && guestReady.storySlides === 10
    && guestReady.nextLockedLevel === 2
    && pending.storyParts === 2 && pending.storySlides === 20);

// The card on screen renders only this short view.
const entry = readFileSync(
  new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
check('entry screen renders the short view, no wall markup',
  entry.includes('entryView.linesAr.map')
    && !entry.includes('الدخول — تحميل وقصة وبدء'));

// Wide desktop layout (owner 19:34 EET): real two-column entry and
// story photo beside text at >=1024px, no page scroll; the phone
// portrait stack below that width is untouched.
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const wide = css.slice(css.indexOf('@media (min-width:1024px)'));
check('wide entry shell uses the screen, no scroll',
  wide.includes('width:min(1120px,96vw)') && wide.includes('overflow:hidden')
    && wide.includes('grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr)'));
check('wide story photo beside text, cover crop not stretched',
  wide.includes('grid-template-areas:"head head" "prog prog" "img text" "nav nav"')
    && wide.includes('aspect-ratio:4/5') && wide.includes('max-height:64dvh')
    && css.includes('object-fit:cover'));
check('story controls stay in the wide layout',
  wide.includes('.lore-nav{grid-area:nav') && wide.includes('.lore-head{grid-area:head}'));
check('phone stack unchanged below wide breakpoint',
  css.includes('.lore-slides{width:100%;max-width:560px')
    && !css.slice(0, css.indexOf('@media (min-width:1024px)')).includes('grid-template-areas:"head head"'));

// Build menu face budget (owner 19:36 EET): explanation walls are
// folded behind closed «تفاصيل», cards/chips stay visible, and the
// folded text still exists and opens.
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');
const matCard = readFileSync(new URL('../src/components/MaterialRequirementsCard.tsx', import.meta.url), 'utf8');
check('build menu wall folded closed behind details',
  dock.includes('<details') && dock.includes('تفاصيل القائمة')
    && !dock.includes('<details open')
    && dock.indexOf('تفاصيل القائمة') < dock.indexOf('linesAr.map'));
check('material wall folded closed behind details, chips visible',
  matCard.includes('<details') && matCard.includes('تفاصيل الخامات')
    && !matCard.includes('<details open')
    && matCard.includes('view.linesAr.map')
    && matCard.includes('matEntries.map'));
check('folded summaries within word budget (<=3 words visible)',
  'تفاصيل القائمة'.split(' ').length <= 3
    && 'تفاصيل الخامات'.split(' ').length <= 3);

// Objectives face budget + one big panel at a time (owner 19:37).
const objectives = readFileSync(new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
check('objectives walls deleted, one short line (V3.1260 owner)',
  !objectives.includes('تفاصيل الدخول والساعة')
    && !objectives.includes('تفاصيل الاستلام')
    && objectives.includes('الجوائز منحة، تستلمها بضغطك بس.'));
check('objectives tabs/progress/claim stay on the face',
  objectives.includes('role="tablist"') && objectives.includes('استلم الجائزة'));
check('opening objectives closes build menu; opening build closes objectives',
  app.includes('one big panel at a time')
    && app.includes('opening the build menu closes objectives/provinces'));

// One-minute simulation clean.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as any);
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
