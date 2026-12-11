// V3.19 — brother/neighbours actually visible beside me, no search.
// Run: bun tests/v319-neighbour-visible-test.ts
import { readFileSync } from 'node:fs';
import { neighbourPlacements } from '../src/game/openWorld';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const me: any = { uid: 'me', nameAr: 'مملكتي', rulerName: 'احمد', wx: 5, wy: 5 };
const bro: any = { uid: 'bro', nameAr: 'مملكة الأخ', rulerName: 'الأخ', wx: 6, wy: 5 };
const far: any = { uid: 'far', nameAr: 'بعيدة', rulerName: 'x', wx: 9, wy: 5 };
const placed = neighbourPlacements({ wx: 5, wy: 5, uid: 'me' }, [me, bro, far]);
check('adjacent brother placed beside me', placed.length === 1 && placed[0].uid === 'bro' && placed[0].dx === 1);
const app = read('src/App.tsx');
check('kingdoms fetched around my REGISTERED position, not stale origin',
  app.includes('const myPosNow = registeredPos'));
const engine = read('src/world3d/WorldEngine.ts');
check('ground neighbour carries a readable name label', /makeNeighbourNameSprite|neighbour.*[Ll]abel|nameSprite/.test(engine));
check('ground neighbour not fogged out', /fog:\s*false/.test(engine.slice(engine.indexOf('syncNeighbourKingdoms'), engine.indexOf('syncNeighbourKingdoms') + 3000)));
const map = read('src/components/WorldMapOverlay.tsx');
check('map highlights adjacent neighbours without search', /isAdjacent|adjacentNeighbour/.test(map));
check('map lists adjacent neighbours with visit action', map.includes('جيرانك الملاصقون') && map.includes('onVisitKingdom'));
check('version V3.19', read('src/game/updateGuard.ts').includes("'V3.19'") && read('index.html').includes('V3.19'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
