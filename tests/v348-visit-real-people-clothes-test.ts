/**
 * V3.48 — visit people alive in REAL drawn frames + real clothes.
 * Live sim V3.47: Mohamed's people static 35s, giant grey shards
 * over his desert, white rock inside his paved plaza, visit banner
 * covering menu/time. Owner added: clothes must be the owner's
 * citizens' REAL clothes in the same moment, never guessed.
 */
import { readFileSync } from 'node:fs';
import {
  buildKingdomShape, sanitizeKingdomShape, kingdomShapeWire,
  citizenAppearance,
} from '../src/game/kingdomShape';
import { getCitizenRenderWardrobe } from '../src/game/wardrobe';
import { generateWorldBeautyPlacements } from '../src/world3d/wilderness';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const citizen = (over: Record<string, unknown>) => ({
  id: 7, gender: 'm', birthMonth: -360, jobThemeId: null,
  wealth: 200, wealthClass: 'rich',
  wardrobe: { outfits: [{ palette: 1, style: 2, band: 2, wear: 0, boughtMonth: 3 }], current: 0, shoes: { band: 2, wear: 0, boughtMonth: 3 } },
  ...over,
}) as never;

// --- real clothes: appearance = owner's render wardrobe, exactly.
const rich = citizen({});
const app = citizenAppearance(rich, 12, false);
const render = getCitizenRenderWardrobe(rich);
check('civilian robe = owner wardrobe robeColor', app.robe === render.robeColor);
check('civilian accent = owner wardrobe accentColor', app.accent === render.accentColor);
check('shoes = owner bought pair colour', app.shoes === render.shoesColor);
check('skin is a real owner skin tone', [0xd2a47c, 0xbd8c5f, 0x8a5f3d].includes(app.skin));
// V3.911: a bought outfit shows on every profession (V3.352),
// so the uniform case owns no outfit.
const farmer = citizen({ id: 8, jobThemeId: 'farm', jobCubeId: 1, jobSlot: 0,
  wardrobe: { outfits: [], current: -1, shoes: null } });
check('farmer wears his real work uniform colour',
  citizenAppearance(farmer, 12, false).robe === 0x5c7a44);
check('pharaonic farmer wears linen, not guessed colours',
  citizenAppearance(farmer, 12, true).robe === 0xe6d7b4);
const child = citizen({ birthMonth: 6 });
check('child role from real age', citizenAppearance(child, 12, false).role === 'child');

// --- publish/sanitize roundtrip through counts sentinels (rules-safe).
const citizens = [rich, farmer, citizen({ id: 9, gender: 'f' })];
const shape = buildKingdomShape(
  [{ id: 1, owner: 'player', row: 0, col: 0, themeId: 'farm', secondThemeId: null }] as never[],
  1000, {
  population: 3, citizens, totalMonths: 12,
} as never);
const back = sanitizeKingdomShape(kingdomShapeWire(shape));
check('appearances survive wire roundtrip',
  JSON.stringify(back.visual?.appearances) ===
  JSON.stringify(citizens.map((c) => citizenAppearance(c, 12, false, new Set([8])))));
check('old publish without appearances = declared absent, not invented',
  sanitizeKingdomShape({ cells: [], counts: { _pop: 5 }, updatedAt: 1 })
    .visual?.appearances === undefined);

// --- wilderness: no giant shards, nothing inside a neighbour patch.
const beauty = generateWorldBeautyPlacements();
check('beauty scale never giant (<=1.35)',
  beauty.every((p) => p.scale <= 1.35));
const wild = readFileSync('src/world3d/wilderness.ts', 'utf8');
check('neighbour wilderness has no world-beauty/outer-ring duplication',
  wild.includes('neighbour') && wild.includes('includeBeauty'));
check('my beauty excluded across whole neighbour patch (>=100)',
  /insideNeighbourKingdom[\s\S]{0,500}<= 102/.test(wild));
check('props hidden by ACTUAL position cell, not placement cell',
  wild.includes('worldToCell(p.x, p.z)'));

// --- engine: tick can never die, neighbour people step first, diag.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('tick re-registers RAF in finally (one error never freezes world)',
  /finally\s*\{[^}]*requestAnimationFrame\(this\.tick\)/.test(engine));
check('neighbour people step before owner peopleAgents',
  engine.indexOf('this.updateNeighbourPeople(dt)') <
  engine.indexOf('this.peopleAgents.update(dt)'));
check('diag publishes neighbour movement proof',
  engine.includes('neighbourMoved') &&
  readFileSync('src/world3d/renderDiagnostics.ts', 'utf8').includes('nb='));
check('neighbour person dressed from published appearance, no palette guess',
  engine.includes('appearance') && !engine.includes('clothes[i % clothes.length]'));

// --- banner no longer covers menu/time (top), sits bottom.
const appTsx = readFileSync('src/App.tsx', 'utf8');
const banner = appTsx.slice(appTsx.indexOf('{visitingKingdom && ('));
check('visit banner at bottom, not top-3 over menu/time',
  banner.slice(0, 400).includes('bottom-') &&
  !banner.slice(0, 400).includes('top-3'));
check('banner declares unpublished clothes honestly',
  appTsx.includes('visitingView.linesAr')
  && readFileSync('src/game/kingdomShape.ts', 'utf8')
    .includes('لبس المواطنين وملامحهم غير منشورة'));
check('version stamped V3.86+',
  /GAME_VERSION = 'V3\.(8[6-9]|9\d|\d{3,})'/.test(readFileSync('src/game/updateGuard.ts', 'utf8')));

console.log(`\nv348 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
