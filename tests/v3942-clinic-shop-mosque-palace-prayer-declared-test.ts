// V3.942 — clinic/shop + mosque/prayer claims verified by execution:
// medicine is imported clinic stock (no named pharmacy) and a full
// shelf without a seller is not selling, both declared since V3.922;
// prayer times are a fixed monthly table, declared approximate in the
// mosque card since V3.923. Face defect: the palace inspector also
// shows a «مواقيت الصلاة اليوم» grid with exact clock times but no
// approximate declaration beside it, implying precise religious times.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { createFreshGameState } from '../src/game/gameState';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { getPrayerTimesForDay } from '../src/game/prayer';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const mosqueCube = fresh.cubes.find((c) => c.themeId === 'mosque')!;

// Clinic/shop: no pharmacy / no instant-buy promise on the face.
const shopUnstaffed = clinicShopMedicineDoctorShelfView(fresh, shopCube.id, 0, false)
  .linesAr.join('\n');
check('shop face declares no named pharmacy',
  shopUnstaffed.includes('مفيش صيدلية مسماة'));
check('shop face declares medicine not a shelf good',
  shopUnstaffed.includes('مش سلعة على رف المحل'));
check('unstaffed shop declares full shelf is not selling',
  shopUnstaffed.includes('رف مليان من غير بائع') &&
  shopUnstaffed.includes('مش معناه إن المواطنين بيشتروا دلوقتي'));

// Mosque: fixed table execution + approximate declaration in card.
const day1 = getPrayerTimesForDay(1).map((t) => t.minute).join(',');
const day30 = getPrayerTimesForDay(30).map((t) => t.minute).join(',');
check('same month same prayer times (fixed table)', day1 === day30);
const mosqueText = mosquePrayerSatisfactionExistenceView(fresh, mosqueCube.id, 0)
  .linesAr.join('\n');
check('mosque card declares approximate kingdom times',
  mosqueText.includes('مواقيت مملكة تقريبية، مش شرعية دقيقة'));

// Face defect: every prayer-times grid carries the declaration.
// Two grids exist in Inspector (mosque + palace); the declaration
// must appear in Inspector itself for the palace grid, since the
// mosque card lines do not render there.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const grids = inspector.split('مواقيت الصلاة اليوم').length - 1;
check('two prayer-times grids in inspector', grids === 2, String(grids));
check('palace grid declares approximate kingdom times',
  inspector.includes('مواقيت مملكة تقريبية، مش شرعية دقيقة'));
check('declaration segment under 12 words',
  words('مواقيت مملكة تقريبية، مش شرعية دقيقة') < 12);
check('no face promises precise religious times',
  !inspector.includes('مواقيت شرعية دقيقة للاستخدام') &&
  !mosqueText.includes('مواقيت شرعية دقيقة للاستخدام'));
check('no face promises manual worshipper choice',
  !inspector.includes('اختيار المصلين') && !mosqueText.includes('اختيار المصلين'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 942, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3942 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
