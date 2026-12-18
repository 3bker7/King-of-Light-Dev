// V3.247: player-facing promises must not exceed the implementation —
// guest limits are named, cloud save is tied to successful sync,
// embassy agreements carry no guaranteed-execution promise, land is
// called land (not a cube), level 3 is future, the level-2 unlock
// claim is checked against real unlock levels, bourse gauges are
// explained, and level 1 lore promises only the next part.
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { THEMES } from '../src/game/constants';
import { loreMotivationText } from '../src/game/loreChapter1';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
ok(!STRINGS.entry.guestFreeNote.includes('بلا حدود مخفية'), 'guest note drops hidden-limits absolute');
ok(STRINGS.entry.guestFreeNote.includes('حسابًا أو مستوى أعلى'), 'guest note names real limits');
ok(STRINGS.entry.locks.cloud_save.reason.includes('بعد نجاح المزامنة'), 'cloud save tied to sync success');
ok(!STRINGS.entry.locks.cloud_save.reason.includes('تتبعك على أي جهاز'), 'cloud save drops any-device guarantee');
ok(!STRINGS.entry.locks.embassies.reason.includes('ملزمة'), 'embassies drop binding promise');
ok(STRINGS.entry.locks.embassies.reason.includes('شروط ورسوم'), 'embassies name terms and fees');
ok(STRINGS.footprint.full === 'قطعة أرض كاملة', 'full footprint is a land plot');
ok(STRINGS.footprint.half === 'نصف قطعة أرض', 'half footprint is half a land plot');
ok(STRINGS.modals.level3Subtitle.includes('لا أهداف رئيسية فوق المستوى 2'), 'main objectives stop at level 2');
ok(STRINGS.modals.level3Body.includes('الفصل الثالث عند المستوى 3'), 'level 3 body names story chapter 3');
ok(!STRINGS.modals.level3Body.includes('لسه قادم'), 'level 3 body drops closed-level claim');
const maxUnlock = Math.max(...Object.values(THEMES).map((t) => t.unlockLevel));
ok(maxUnlock <= 2, `every building unlocks by level 2 (max ${maxUnlock})`);
ok(STRINGS.modals.level2Body.includes('جميع فئات البناء'), 'level 2 claim kept only while true');
const bourse = readFileSync(new URL('../src/components/BoursePanel.tsx', import.meta.url), 'utf8');
ok(bourse.includes('تكلفة المعيشة الطبيعية من 85 إلى 125'), 'basket range explained');
ok(bourse.includes('الأجر الحقيقي: الأجر ده يشتري إيه فعلًا'), 'real wage explained');
const entry = readFileSync(new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
ok(!entry.includes('تُفتح على أي جهاز'), 'entry drops any-device guarantee');
ok(entry.includes('بعد نجاح المزامنة'), 'entry ties opening to sync success');
const lore1 = loreMotivationText(1) ?? '';
ok(lore1.includes('الجزء التالي من القصة'), 'level 1 lore promises next part');
ok(!lore1.includes('كامل القصة'), 'level 1 lore drops whole-story promise');

console.log(`v3247-honest-player-text: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
