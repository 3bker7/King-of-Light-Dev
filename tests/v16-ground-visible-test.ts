// V1.6 dev-only (live check 2026-12-10 11:55): V1.5 ground still
// uniform light beige, flat, no texture/contrast in the live scene.
// Root cause: repeat 28x over 340-unit terrain shrank every detail
// below screen resolution (ripple spacing 340/28/64 = 0.19 units),
// so mipmaps averaged it to flat beige. Detail must be COARSER.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

ok(/^V[1-9]\d*\.\d+$/.test(GAME_VERSION), `plain version is V1.6 (got ${GAME_VERSION})`);

const tex = readFileSync('src/world3d/textures.ts', 'utf8');
const sandRepeat = /tex\.repeat\.set\((\d+), \1\)/.exec(tex);
const repeat = Number(sandRepeat?.[1]);
ok(repeat >= 6 && repeat <= 12,
  `sand repeat coarse enough to see (got ${repeat}, tile ${(340 / repeat).toFixed(1)}u)`);
const rippleSpacing = 340 / repeat / 64; // ripples every 16/1024 of tile
ok(rippleSpacing >= 0.4,
  `ripple spacing visible at camera distance (got ${rippleSpacing.toFixed(2)}u)`);
const bumpSection = tex.slice(tex.indexOf('createSandBumpTexture'));
const bumpRepeat = /tex\.repeat\.set\((\d+), \1\)/.exec(bumpSection);
ok(Number(bumpRepeat?.[1]) === repeat, 'bump repeat matches colour repeat');
// Large patches must carry real contrast at tile scale:
ok(/rgba\(150, 132, 104, 0\.4[0-9]\)/.test(tex), 'dark patches strong contrast (V1.9 neutral)');
ok(/rgba\(255, 250, 238, 0\.3[0-9]\)/.test(tex), 'light patches strong contrast (V1.9 neutral)');

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
// Vertex mottling amplitude must be visible, not +/-8% wash:
const mottle = /groundMottle =\s*([\d.]+) \+\s*([\d.]+) \* Math\.sin/.exec(engine);
ok(!!mottle && Number(mottle[2]) >= 0.06,
  `mottling amplitude visible (got ${mottle?.[2]})`);
// Owned tint must not multiply map back to near-white beige:
const owned = /ownedTint = new THREE\.Color\(pharaonic \? 0x[0-9a-f]+ : 0x([0-9a-f]+)\)/.exec(engine);
const hex = owned ? parseInt(owned[1], 16) : 0xffffff;
const lum = (0.299 * (hex >> 16) + 0.587 * ((hex >> 8) & 255) + 0.114 * (hex & 255)) / 255;
ok(lum <= 0.72, `owned tint deep enough for contrast (lum ${lum.toFixed(2)})`);

console.log(`v16-ground-visible ${checks}/${checks}`);
