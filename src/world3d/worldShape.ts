// V3.2691 entry performance: the three Shape/
// Vector3 builders moved out of worldMath so the
// App entry closure (which imports cell math from
// worldMath) no longer drags three.core
// (282,683 B) into cold entry. Only WorldEngine,
// on the lazy WorldCanvas side, calls these.
import * as THREE from 'three';
import { getTerrainHeightAt } from './worldMath';

// Smooth closed shape through organic shore points (Shape.y = -z).
export function buildOrganicLoopShape(
  loop: Array<{ x: number; z: number }>
): THREE.Shape {
  const shape = new THREE.Shape();
  const v = loop.map((p) => new THREE.Vector2(p.x, -p.z));
  shape.moveTo(v[0].x, v[0].y);
  // V3.2: dense SDF contour — splineThru overshoots into spikes;
  // direct segments through Chaikin-smoothed points stay round.
  if (v.length > 40) {
    for (const p of v.slice(1)) shape.lineTo(p.x, p.y);
  } else {
    shape.splineThru([...v.slice(1), v[0]]);
  }
  shape.closePath();
  return shape;
}

// Creates a smooth rounded THREE.Shape (in XY where Shape.y = -World.z for rotateX(-PI/2))
export function buildRoundedLoopShape(
  loop: Array<{ x: number; z: number }>,
  cornerRadius = 3.2
): THREE.Shape {
  const shape = new THREE.Shape();
  const n = loop.length;

  const getCornerTrim = (i: number) => {
    const prev = loop[(i - 1 + n) % n];
    const curr = loop[i];
    const next = loop[(i + 1) % n];

    const v1x = prev.x - curr.x;
    const v1z = prev.z - curr.z;
    const len1 = Math.hypot(v1x, v1z) || 1;
    const v2x = next.x - curr.x;
    const v2z = next.z - curr.z;
    const len2 = Math.hypot(v2x, v2z) || 1;

    const r = Math.min(cornerRadius, len1 * 0.45, len2 * 0.45);
    return {
      before: { x: curr.x + (v1x / len1) * r, z: curr.z + (v1z / len1) * r },
      corner: curr,
      after: { x: curr.x + (v2x / len2) * r, z: curr.z + (v2z / len2) * r },
    };
  };

  const first = getCornerTrim(0);
  shape.moveTo(first.before.x, -first.before.z);
  shape.quadraticCurveTo(
    first.corner.x,
    -first.corner.z,
    first.after.x,
    -first.after.z
  );

  for (let i = 1; i < n; i++) {
    const t = getCornerTrim(i);
    shape.lineTo(t.before.x, -t.before.z);
    shape.quadraticCurveTo(t.corner.x, -t.corner.z, t.after.x, -t.after.z);
  }

  shape.closePath();
  return shape;
}

// Samples points along a rounded perimeter loop in 3D world space for smooth ground ribbons
export function sampleRoundedLoopPoints3D(
  loop: Array<{ x: number; z: number }>,
  seaCoords: Array<{ x: number; z: number }>,
  yOffset = 0.22,
  cornerRadius = 2.8
): THREE.Vector3[] {
  const shape = buildRoundedLoopShape(loop, cornerRadius);
  const pts2d = shape.getSpacedPoints(Math.max(48, loop.length * 14));
  // Drop duplicate last point because CatmullRomCurve3 is closed
  if (pts2d.length > 2) pts2d.pop();

  return pts2d.map((p) => {
    const wx = p.x;
    const wz = -p.y;
    const wy = getTerrainHeightAt(wx, wz, seaCoords) + yOffset;
    return new THREE.Vector3(wx, wy, wz);
  });
}
