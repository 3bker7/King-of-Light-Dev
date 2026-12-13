// Who moved and who stayed: class transitions, wealth fifths, and children against parents.
//
// Run: npx tsx tests/noor-brain-class-mobility-test.ts
import { classTransition, quintilePersistence, generationalMobility, describeMobility, CLASSES, Track, ClassLabel } from '../src/ai/noor-brain/economy/EconomyClassMobility';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' [' + detail + ']' : ''}`);
};

const T = (id: number, years: [number, ClassLabel, number][], parentId?: number): Track => ({
  id, years: years.map(([year, cls, wealth]) => ({ year, cls, wealth })), ...(parentId !== undefined ? { parentId } : {}),
});

// ── 1. The transition matrix is the window's, not the year's ────────────────────────────────────────────────
{
  const tracks = [
    T(1, [[1, 'poor', 1], [11, 'poor', 1]]),
    T(2, [[1, 'poor', 2], [11, 'ordinary', 5]]),
    T(3, [[1, 'ordinary', 5], [11, 'rich', 50]]),
    T(4, [[1, 'rich', 50], [11, 'ordinary', 5]]),
    T(5, [[1, 'middle', 20], [11, 'middle', 20]]),
  ];
  const t = classTransition(tracks, 1, 11);
  check('every household seen at both ends is counted', t.pairs === 5, `${t.pairs}`);
  check('the matrix counts where each class went', t.matrix.poor.ordinary === 1 && t.matrix.ordinary.rich === 1 && t.matrix.rich.ordinary === 1);
  check('staying is counted apart from moving', t.same === 2 && t.changed === 3, `${t.same}/${t.changed}`);
  check('rising and falling are told apart', t.upward === 2 && t.downward === 1, `${t.upward}/${t.downward}`);
  check('the share that changed is over the pairs', Math.abs(t.changedShare - 0.6) < 1e-12, `${t.changedShare}`);
  check('each class keeps its own stay rate', Math.abs(t.stayed.poor.stayShare - 0.5) < 1e-12 && Math.abs(t.stayed.rich.stayShare - 0) < 1e-12, `${t.stayed.poor.stayShare}/${t.stayed.rich.stayShare}`);
  check('a class nobody was in has no stay rate rather than a division by zero', t.stayed.middle.from === 1 && Number.isFinite(t.stayed.middle.stayShare));
}

// ── 2. A household not seen at both ends is not a pair ──────────────────────────────────────────────────────
{
  const tracks = [T(1, [[1, 'poor', 1], [11, 'rich', 9]]), T(2, [[11, 'rich', 9]]), T(3, [[1, 'poor', 1]])];
  const t = classTransition(tracks, 1, 11);
  check('only the household seen twice is a pair', t.pairs === 1, `${t.pairs}`);
  const empty = classTransition([], 1, 11);
  check('no tracks is no pairs, not a crash', empty.pairs === 0 && empty.changedShare === 0);
  check('and no class is invented', CLASSES.every((c) => empty.matrix[c].poor === 0));
}

// ── 3. Wealth fifths: the ordering, and how much of it survives ─────────────────────────────────────────────
{
  const tracks = [
    T(1, [[1, 'poor', 1], [11, 'poor', 1]]),
    T(2, [[1, 'poor', 2], [11, 'poor', 2]]),
    T(3, [[1, 'ordinary', 3], [11, 'ordinary', 3]]),
    T(4, [[1, 'ordinary', 4], [11, 'ordinary', 4]]),
    T(5, [[1, 'middle', 5], [11, 'middle', 5]]),
  ];
  const q = quintilePersistence(tracks, 1, 11);
  check('a frozen kingdom keeps everybody in their fifth', Math.abs(q.sameShare - 1) < 1e-12, `${q.sameShare}`);
  const churn = [
    T(1, [[1, 'poor', 1], [11, 'poor', 9]]),
    T(2, [[1, 'poor', 2], [11, 'poor', 8]]),
    T(3, [[1, 'ordinary', 3], [11, 'ordinary', 7]]),
    T(4, [[1, 'ordinary', 4], [11, 'ordinary', 6]]),
    T(5, [[1, 'middle', 5], [11, 'middle', 5]]),
  ];
  const q2 = quintilePersistence(churn, 1, 11);
  check('a kingdom that turns over does not', q2.sameShare < 1, `${q2.sameShare}`);
  check('the fifth matrix is square and adds to the pairs', q2.matrix.length === 5 && q2.matrix.flat().reduce((a, b) => a + b, 0) === 5);
  check('up and down are shares of the pairs', Math.abs(q2.upShare + q2.downShare + q2.sameShare - 1) < 1e-12);
  const none = quintilePersistence([], 1, 11);
  check('no pairs is no fifths, not NaN', none.pairs === 0 && none.sameShare === 0);
}

// ── 4. Children against parents, when a link exists ─────────────────────────────────────────────────────────
{
  const tracks = [
    T(10, [[1, 'poor', 1], [21, 'poor', 1], [31, 'poor', 2]]),
    T(11, [[1, 'rich', 100], [21, 'rich', 100], [31, 'rich', 100]]),
    T(20, [[21, 'rich', 50], [31, 'rich', 50]], 10),   // child of the poor household, now rich
    T(21, [[21, 'rich', 50], [31, 'rich', 50]], 11),   // child of the rich household, still rich
    T(22, [[21, 'poor', 1], [31, 'poor', 1]], 11),     // child of the rich household, now poor
    T(23, [[21, 'poor', 1], [31, 'poor', 1]], 99),     // a link to nobody on the list
  ];
  const g = generationalMobility(tracks);
  check('only children with a resolvable parent are pairs', g.pairs === 3, `${g.pairs}`);
  check('a child in a different class from its parent is counted', g.changed === 2, `${g.changed}`);
  check('upward and downward are told apart', g.upward === 1 && g.downward === 1, `${g.upward}/${g.downward}`);
  check('the parent class is read at the child first year', g.byParentClass.poor.children === 1 && g.byParentClass.poor.changed === 1, JSON.stringify(g.byParentClass.poor));
  check('the rich parent had two children, one of them changed', g.byParentClass.rich.children === 2 && g.byParentClass.rich.changed === 1, JSON.stringify(g.byParentClass.rich));
  const none = generationalMobility([T(1, [[1, 'poor', 1]]), T(2, [[1, 'rich', 5]])]);
  check('with no parent links the reading is empty, not guessed', none.pairs === 0 && none.changedShare === 0);
}

// ── 5. The plain reading ────────────────────────────────────────────────────────────────────────────────────
{
  const tracks = [T(1, [[1, 'poor', 1], [11, 'rich', 9]]), T(2, [[1, 'rich', 9], [11, 'poor', 1]])];
  const t = classTransition(tracks, 1, 11);
  const lines = describeMobility(t, quintilePersistence(tracks, 1, 11), generationalMobility(tracks));
  check('the first line is the count and the movement', lines[0].startsWith('2 households seen at both ends: 100.0% changed class, 1 up, 1 down'), lines[0]);
  check('the wealth line is there when a wealth reading is given', lines.some((l) => l.includes('wealth fifths')), JSON.stringify(lines));
  check('the generational line is there even when it is empty', lines.some((l) => l.includes('children against parents: 0 pairs')), JSON.stringify(lines));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
