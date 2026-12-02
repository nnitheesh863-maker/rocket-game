import { getBody } from './gravity.js';

/**
 * Computes Keplerian orbital elements from planet-centered state (rVec, vVec) in SI units.
 */
export function computeOrbitalElements(rVec, vVec, bodyId = 'earth') {
  const body = getBody(bodyId);
  const mu = body.mu;
  const R = body.radius;

  const r = Math.hypot(rVec.x, rVec.y, rVec.z);
  const vSq = vVec.x * vVec.x + vVec.y * vVec.y + vVec.z * vVec.z;
  const v = Math.sqrt(vSq);

  if (r < 1) {
    return {
      altitude: 0,
      orbitalSpeed: v,
      circularVelocity: Math.sqrt(mu / R),
      escapeVelocity: Math.sqrt((2 * mu) / R),
      apoapsisAlt: 0,
      periapsisAlt: 0,
      eccentricity: 1,
      specificEnergy: -mu / R,
      isStableOrbit: false,
      isEscapeTrajectory: false
    };
  }

  // Specific angular momentum h = r x v
  const hx = rVec.y * vVec.z - rVec.z * vVec.y;
  const hy = rVec.z * vVec.x - rVec.x * vVec.z;
  const hz = rVec.x * vVec.y - rVec.y * vVec.x;
  const hSq = hx * hx + hy * hy + hz * hz;

  // Specific orbital energy epsilon = v^2 / 2 - mu / r
  const energy = 0.5 * vSq - mu / r;
  const isEscape = energy >= 0;

  let eccentricity = 1;
  let apoapsisAlt = Infinity;
  let periapsisAlt = 0;

  if (!isEscape && Math.abs(energy) > 1e-6) {
    const a = -mu / (2 * energy);
    const term = Math.max(0, 1 + (2 * energy * hSq) / (mu * mu));
    eccentricity = Math.sqrt(term);
    const rp = a * (1 - eccentricity);
    const ra = a * (1 + eccentricity);
    periapsisAlt = rp - R;
    apoapsisAlt = ra - R;
  } else {
    // Hyperbolic/parabolic periapsis estimate
    const p = hSq / mu;
    const eSq = Math.max(1, 1 + (2 * energy * hSq) / (mu * mu));
    eccentricity = Math.sqrt(eSq);
    periapsisAlt = p / (1 + eccentricity) - R;
  }

  const circularVelocity = Math.sqrt(mu / r);
  const escapeVelocity = Math.sqrt((2 * mu) / r);
  const minSafeAlt = bodyId === 'earth' ? 120000 : bodyId === 'mars' ? 75000 : 18000;
  const isStableOrbit = !isEscape && periapsisAlt >= minSafeAlt && eccentricity < 0.35;

  return {
    altitude: r - R,
    orbitalSpeed: v,
    circularVelocity,
    escapeVelocity,
    apoapsisAlt,
    periapsisAlt,
    eccentricity,
    specificEnergy: energy,
    isStableOrbit,
    isEscapeTrajectory: isEscape
  };
}
