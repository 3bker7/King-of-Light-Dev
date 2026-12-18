// V3.862 — demolish-with-remaining toast joined the demolished
// name, plot, remaining name and no-charge note into one visual
// line. With real three-word theme names (مرعى أغنام الصوف /
// منجم أحجار كريمة) it reached 13 words, past احمد's under-12
// law (2026-12-17). Each fact is now its own short visual line;
// toasts already preserve line breaks (whitespace-pre-line).
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const joined =
  'اتهد مرعى أغنام الصوف في أرض (8،9) وبقي منجم أحجار كريمة — مفيش خصم';
check(words(joined) >= 12, 'joined demolish toast reached 12 words',
  `${words(joined)} words`);

const T = Date.UTC(2026, 11, 18, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const plot = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId);
check('owned plot present', !!plot);
const cubes = fresh.cubes.map((c: any) =>
  c.id === plot.id
    ? { ...c, themeId: 'sheep_pasture', secondThemeId: 'gem_mine' }
    : c);
let st: any = { ...fresh, cubes, toasts: [] };
const goldBefore = st.gold;
st = act(st, { type: 'DEMOLISH_THEME', cubeId: plot.id, slot: 0 });
check('pasture demolished, gem mine promoted',
  st.cubes[plot.id].themeId === 'gem_mine');
check('demolish charges nothing', st.gold === goldBefore);
const toast = st.toasts.find((t: any) => t.kind === 'action-success');
check('demolish success toast present', !!toast,
  JSON.stringify(st.toasts.map((t: any) => t.message)));
const lines: string[] = (toast?.message ?? '').split('\n');
for (const fact of ['اتهد مرعى أغنام الصوف', 'وبقي منجم أحجار كريمة', 'مفيش خصم']) {
  check(lines.some((l) => l.includes(fact)), `fact named: ${fact}`,
    toast?.message);
}
check(lines.some((l) => l.includes(`(${plot.row + 1}،${plot.col + 1})`)),
  'plot named', toast?.message);
for (const line of lines) {
  check(words(line) < 12, `short line: ${line}`, `${words(line)} words`);
}
check(lines.length >= 3, 'facts split across lines', `${lines.length} lines`);
check(GAME_VERSION === 'V3.862', 'version is V3.862', GAME_VERSION);

console.log(`\n==== V3.862 DEMOLISH TOAST SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
