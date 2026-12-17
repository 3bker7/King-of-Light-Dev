import * as THREE from 'three';

/**
 * V3.607: the illness/status jewel as a camera-facing sprite.
 * The octahedron mesh was scene-graph-proven yet never read live
 * in daylight close-ups (Instinct V3.567/V3.594/V3.606, 13 sick,
 * only house «!» visible). Alert «!» sprites DO read live, so the
 * jewel rides that path: badge-sized, dark-outlined diamond,
 * depthTest off. One shared white-diamond texture, tinted per kind.
 */
let jewelTexture: THREE.CanvasTexture | null = null;

function getJewelTexture(): THREE.CanvasTexture | null {
  if (jewelTexture) return jewelTexture;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // White outline diamond, filled white (tinted by material colour).
  ctx.beginPath();
  ctx.moveTo(64, 4);
  ctx.lineTo(116, 64);
  ctx.lineTo(64, 124);
  ctx.lineTo(12, 64);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a1a1a';
  ctx.stroke();
  // Inner facet lines so it reads as a jewel, not a plain lozenge.
  ctx.beginPath();
  ctx.moveTo(12, 64);
  ctx.lineTo(116, 64);
  ctx.moveTo(64, 4);
  ctx.lineTo(64, 124);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.stroke();
  jewelTexture = new THREE.CanvasTexture(canvas);
  return jewelTexture;
}

export function makeJewelSprite(color: number, scale = 1.6): THREE.Sprite {
  const tex = getJewelTexture();
  const mat = new THREE.SpriteMaterial({
    ...(tex ? { map: tex } : {}),
    color,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  sprite.renderOrder = 25;
  sprite.frustumCulled = false;
  return sprite;
}
