// V3.822 — bulk-buy skipped-lands refusal toast. Three named lands
// with reasons were joined with '؛ ' into one visible line far past
// احمد's 2026-12-17 under-12-words law.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Four far, non-adjacent neutral lands: all skipped, three named.
const s = createFreshGameState(42);
const owned = s.cubes.filter((c) => c.owner === 'player');
const far = s.cubes
  .filter((c) => c.owner === 'neutral' && !c.isVillage &&
    owned.every((o) => Math.abs(o.row - c.row) + Math.abs(o.col - c.col) > 1))
  .slice(0, 4)
  .map((c) => c.id);
check('four far lands exist', far.length === 4, `far=${far.length}`);

const next = gameReducer(s, { type: 'BUY_CUBES_MULTI', cubeIds: far });
const toast = next.toasts.find((t) => t.message.includes('تعذّر شراء'));
check('refusal toast exists', !!toast, next.toasts.map((t) => t.message).join('|'));
const lines = (toast?.message ?? '').split('\n');
check('header own line', lines[0] === 'تعذّر شراء 4 أراضٍ من الأراضي المحددة:', lines.join('|'));
check('each named land own line', lines.length === 5, lines.join('|'));
check('three reasons preserved',
  lines.slice(1, 4).every((l) => l.includes('غير متاحة أو لم تعد مجاورة لأرضك')), lines.join('|'));
check('rest own line', lines[4] === 'و1 أرض أخرى', lines.join('|'));
check('every line under 12 words', lines.every((l) => words(l) < 12), lines.join('|'));
check('no joined refusal line', lines.every((l) => !l.includes('؛')), lines.join('|'));
check('nothing bought', next.cubes.filter((c) => c.owner === 'player').length === owned.length);

check('version at least V3.822', Number(GAME_VERSION.replace('V3.','')) >= 822, GAME_VERSION); // healed stale pin V3.3365
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
