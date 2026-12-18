// V3.789 — trapped farm/sea placement guidance obeys under-12-words law.
import { createFreshGameState } from '../src/game/gameState';
import { evaluatePlacement } from '../src/game/placementValidity';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const fresh = createFreshGameState(20261209);
const owned = fresh.cubes.filter((c) => c.owner === 'player');
// Every owned plot occupied except the target: no lawful farm/sea place.
function verdictFor(targetId: number, themeId: 'farm' | 'sea') {
  const cubes = fresh.cubes.map((c) =>
    c.owner === 'player' && c.id !== targetId
      ? { ...c, themeId: 'house' as const, secondThemeId: 'house' as const }
      : c.id === targetId
        ? { ...c, themeId: null, secondThemeId: null }
        : c
  );
  const ctx = {
    cubes,
    level: fresh.level,
    embassyPlotCubeIds: [] as number[],
    farmObjectiveDone: false,
    seaObjectiveDone: false,
  };
  return evaluatePlacement(ctx, cubes.find((c) => c.id === targetId)!, themeId);
}

const farm = verdictFor(owned[0].id, 'farm');
check('farm refused', farm.valid === false);
check('farm guidance exact short text',
  farm.messageAr === 'لا مكان صالح للمزرعة هنا؛ اهدم العائق أو اشترِ أرضًا', farm.messageAr);
check('farm guidance under 12 words', !!farm.messageAr && words(farm.messageAr) < 12,
  `${farm.messageAr && words(farm.messageAr)}`);

const sea = verdictFor(owned[0].id, 'sea');
check('sea refused', sea.valid === false);
check('sea guidance under 12 words', !!sea.messageAr && words(sea.messageAr) < 12,
  `${sea.messageAr} (${sea.messageAr && words(sea.messageAr)})`);
check('sea guidance names trapped farm and remedy',
  !!sea.messageAr?.includes('للمزرعة') && !!sea.messageAr?.includes('اشترِ أرضًا'), sea.messageAr);

check('version is V3.789', GAME_VERSION === 'V3.789', GAME_VERSION);
console.log(`\n==== V3.789 TRAPPED PAIR GUIDANCE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
