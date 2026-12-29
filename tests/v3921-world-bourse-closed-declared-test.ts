// V3.921 — world bourse closed-price declaration on the face.
// Shared price updates are closed to clients and player trades do
// not move the world price; the face already declares it
// (subtitleWorld, SHARED_BOURSE_CLOSED_AR, bourse view lines).
// Real defect: SHARED_BOURSE_CLOSED_AR and the bourse subtitle
// carry explicit line breaks but were rendered without
// whitespace-pre-line, so the breaks collapsed into one assembled
// line over the under-12-words law. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { SHARED_BOURSE_CLOSED_AR, SHARED_BOURSE_CLIENT_WRITES_CLOSED } from '../src/net/auditSecurity';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok(Number(GAME_VERSION.replace('V3.', '')) >= 921, `version at least V3.921 (${GAME_VERSION})`);

// Execution: shared writes really are closed.
ok(SHARED_BOURSE_CLIENT_WRITES_CLOSED === true, 'shared bourse client writes closed');

// Face declaration: last saved price, no volume, no world move.
ok(SHARED_BOURSE_CLOSED_AR.includes('آخر سعر عالم محفوظ'), 'face: last saved world price');
ok(SHARED_BOURSE_CLOSED_AR.includes('مش بتسجل حجمها'), 'face: trades record no world volume');
ok(SHARED_BOURSE_CLOSED_AR.includes('مش بتحرك سعر العالم'), 'face: trades do not move world price');
ok(STRINGS.bourse.subtitleWorld.includes('آخر سعر عالم محفوظ'), 'subtitle: last saved world price');
ok(!STRINGS.bourse.subtitleWorld.includes('تتغير كل يوم'), 'subtitle: no daily-movement promise');

// Every declared segment stays under 12 words.
for (const seg of SHARED_BOURSE_CLOSED_AR.split('\n')) {
  ok(words(seg) < 12, `closed segment under 12 words (${words(seg)})`, seg);
}
for (const seg of STRINGS.bourse.subtitle.split('\n')) {
  ok(words(seg) < 12, `subtitle segment under 12 words (${words(seg)})`, seg);
}

// Face wiring: breaks must survive rendering (pre-line), otherwise
// the segments assemble into one long line on the player's face.
const panel = readFileSync(new URL('../src/components/BoursePanel.tsx', import.meta.url), 'utf8');
ok(/whitespace-pre-line[^>]*>\s*\n?\s*\{SHARED_BOURSE_CLOSED_AR\}/.test(panel) ||
   /<p className="[^"]*whitespace-pre-line[^"]*">\s*\{SHARED_BOURSE_CLOSED_AR\}/.test(panel),
  'face: closed declaration renders with line breaks preserved');
ok(/<p className="[^"]*whitespace-pre-line[^"]*">\s*\{isWorldBourse \? STRINGS\.bourse\.subtitleWorld/.test(panel),
  'face: bourse subtitle renders with line breaks preserved');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3921 world bourse closed declared: all ok');
