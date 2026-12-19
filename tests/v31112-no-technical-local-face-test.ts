// V3.1112 — technical «الوضع المحلي/محلي/إثبات» wording remained on
// the player's face in market/embassy/shared-world errors (owner law:
// no technical wording on the player's face, lines under 12 words).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const market = read('../src/net/worldMarket.ts');
ok('market publish reason plain', market.includes('سجّل الدخول أولًا للنشر في السوق العالمي.') && !market.includes('الوضع المحلي'));
ok('market buy reason plain', market.includes('سجّل الدخول أولًا للشراء من السوق العالمي'));

const embassies = read('../src/net/worldEmbassies.ts');
ok('embassy reason plain', embassies.includes('سجّل الدخول أولًا لاقتراح سفارة') && !embassies.includes('الوضع المحلي'));

const auth = read('../src/net/worldAuth.ts');
ok('world place reason plain', auth.includes('تعذر إيجاد موقع متاح قريب') && !auth.includes('تعذر إثبات موقع'));

const shared = read('../src/components/SharedWorldOverlay.tsx');
ok('shared location fallback plain', shared.includes("'غير منشور'") && !shared.includes("'محلي'"));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1112, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31112 ok ${pass}/${pass}`);
if (fail) process.exit(1);
